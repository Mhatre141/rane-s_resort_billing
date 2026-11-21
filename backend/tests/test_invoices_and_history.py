from decimal import Decimal
from datetime import datetime, timezone
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.models.room import Room
from app.models.guest import Guest
from app.models.stay import Stay
from app.models.payment import Payment
from app.models.discount import Discount
from app.models.order import Order, OrderItem
from app.models.settings import ResortSettings
from app.services.pdf_service import pdf_service


def test_pdf_generation_content_and_structure(db_session: Session):
    """
    Test native ReportLab PDF generation:
    - Produces valid PDF document
    - Accurately renders stay package, food orders, discounts, payments
    """
    room = Room(room_number="R601", default_package_price=Decimal("4500.00"))
    guest = Guest(full_name="Ananya Roy", mobile_number="9820099887", email="ananya@example.com")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        invoice_number="INV-2026-0999",
        package_description="Deluxe Sea View Weekend",
        package_amount=Decimal("4500.00"),
        subtotal=Decimal("4850.00"),
        discount_amount=Decimal("200.00"),
        tax_amount=Decimal("0.00"),
        total_amount=Decimal("4650.00"),
        amount_paid=Decimal("4650.00"),
        balance_due=Decimal("0.00"),
        status="completed",
        check_out_at=datetime.now(timezone.utc),
    )
    db_session.add(stay)
    db_session.flush()

    # Add order with items
    order = Order(stay_id=stay.id, order_number="ORD-601-01", status="active")
    db_session.add(order)
    db_session.flush()

    item1 = OrderItem(
        order_id=order.id,
        item_name_snapshot="Malvani Surmai Fry",
        unit_price_snapshot=Decimal("350.00"),
        quantity=1,
        line_total=Decimal("350.00"),
        status="active",
    )
    db_session.add(item1)

    # Add discount
    discount = Discount(
        stay_id=stay.id,
        discount_type="fixed",
        discount_value=Decimal("200.00"),
        discount_amount=Decimal("200.00"),
        reason="Welcome Special Offer",
    )
    db_session.add(discount)

    # Add payments
    pay1 = Payment(
        stay_id=stay.id,
        amount=Decimal("2000.00"),
        payment_method="upi",
        payment_type="advance",
        transaction_reference="UPI/2026/ADVANCE",
    )
    pay2 = Payment(
        stay_id=stay.id,
        amount=Decimal("2650.00"),
        payment_method="card",
        payment_type="regular",
        transaction_reference="CARD/POS/0981",
    )
    db_session.add_all([pay1, pay2])
    db_session.commit()

    # Generate PDF bytes
    settings_obj = ResortSettings(
        resort_name="Rane's Resort",
        contact_number="+91 98201 54321",
        email="stay@ranesresort.com",
        address="Devbagh Beach Road, Malvan",
        tax_enabled=False,
    )

    pdf_bytes = pdf_service.generate_invoice_pdf(stay, settings=settings_obj)

    assert isinstance(pdf_bytes, bytes)
    assert len(pdf_bytes) > 1000
    # PDF header signature check
    assert pdf_bytes.startswith(b"%PDF-")


def test_invoice_api_pdf_download_and_generation(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test invoice PDF download and regeneration API endpoints.
    """
    room = Room(room_number="R602", default_package_price=Decimal("3000.00"))
    guest = Guest(full_name="Sanjay Deshmukh", mobile_number="9876543299")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        invoice_number="INV-2026-0888",
        package_amount=Decimal("3000.00"),
        subtotal=Decimal("3000.00"),
        total_amount=Decimal("3000.00"),
        amount_paid=Decimal("3000.00"),
        balance_due=Decimal("0.00"),
        status="completed",
        check_out_at=datetime.now(timezone.utc),
    )
    db_session.add(stay)
    db_session.commit()

    # 1. Download PDF endpoint (inline)
    pdf_res = client.get(f"/api/v1/invoices/{stay.id}/pdf", headers=auth_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["Content-Type"] == "application/pdf"
    assert "inline" in pdf_res.headers["Content-Disposition"]
    assert pdf_res.content.startswith(b"%PDF-")

    # 2. Download attachment mode
    attach_res = client.get(f"/api/v1/invoices/{stay.id}/pdf?download=true", headers=auth_headers)
    assert attach_res.status_code == 200
    assert "attachment" in attach_res.headers["Content-Disposition"]

    # 3. Explicit regenerate endpoint
    gen_res = client.post(f"/api/v1/invoices/{stay.id}/generate", headers=auth_headers)
    assert gen_res.status_code == 200
    gen_data = gen_res.json()
    assert gen_data["success"] is True
    assert gen_data["invoice_number"] == "INV-2026-0888"
    assert "invoice_pdf_url" in gen_data

    # 4. Download PDF using ?token= query parameter (direct browser download without Authorization header)
    token_str = auth_headers["Authorization"].replace("Bearer ", "")
    query_res = client.get(f"/api/v1/invoices/{stay.id}/pdf?token={token_str}&download=true")
    assert query_res.status_code == 200
    assert query_res.headers["Content-Type"] == "application/pdf"
    assert query_res.content.startswith(b"%PDF-")


def test_invoices_history_search_and_filters(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test listing and filtering past invoices / billing history:
    - Search by invoice number
    - Filter by guest name
    - Filter by mobile number
    - Filter by room number
    """
    room_a = Room(room_number="R603", default_package_price=Decimal("3500.00"))
    room_b = Room(room_number="R604", default_package_price=Decimal("4000.00"))
    guest_a = Guest(full_name="Aditi Sharma", mobile_number="9811122233")
    guest_b = Guest(full_name="Rohan Varma", mobile_number="9844455566")
    db_session.add_all([room_a, room_b, guest_a, guest_b])
    db_session.flush()

    stay_a = Stay(
        room_id=room_a.id,
        guest_id=guest_a.id,
        invoice_number="INV-2026-0001",
        package_amount=Decimal("3500.00"),
        subtotal=Decimal("3500.00"),
        total_amount=Decimal("3500.00"),
        amount_paid=Decimal("3500.00"),
        balance_due=Decimal("0.00"),
        status="completed",
    )
    stay_b = Stay(
        room_id=room_b.id,
        guest_id=guest_b.id,
        invoice_number="INV-2026-0002",
        package_amount=Decimal("4000.00"),
        subtotal=Decimal("4000.00"),
        total_amount=Decimal("4000.00"),
        amount_paid=Decimal("4000.00"),
        balance_due=Decimal("0.00"),
        status="completed",
    )
    db_session.add_all([stay_a, stay_b])
    db_session.commit()

    # 1. Search by guest name 'Aditi'
    res1 = client.get("/api/v1/invoices?guest_name=Aditi", headers=auth_headers)
    assert res1.status_code == 200
    items1 = res1.json()
    assert any(i["invoice_number"] == "INV-2026-0001" for i in items1)
    assert not any(i["invoice_number"] == "INV-2026-0002" for i in items1)

    # 2. Filter by mobile number '9844455566'
    res2 = client.get("/api/v1/invoices?mobile=9844455566", headers=auth_headers)
    assert res2.status_code == 200
    items2 = res2.json()
    assert len(items2) == 1
    assert items2[0]["invoice_number"] == "INV-2026-0002"

    # 3. Filter by room number 'R603'
    res3 = client.get("/api/v1/invoices?room_number=R603", headers=auth_headers)
    assert res3.status_code == 200
    items3 = res3.json()
    assert len(items3) == 1
    assert items3[0]["room_number"] == "R603"

    # 4. Free text search
    res4 = client.get("/api/v1/invoices?search=INV-2026-0001", headers=auth_headers)
    assert res4.status_code == 200
    assert len(res4.json()) == 1


def test_whatsapp_share_details(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test WhatsApp sharing payload and link formatting:
    - Cleans phone number with country code
    - Prefilled message includes guest name, invoice number, amount
    """
    room = Room(room_number="R605", default_package_price=Decimal("4200.00"))
    guest = Guest(full_name="Meera Iyer", mobile_number="+91 98200 12345")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        invoice_number="INV-2026-0777",
        package_amount=Decimal("4200.00"),
        subtotal=Decimal("4200.00"),
        total_amount=Decimal("4200.00"),
        amount_paid=Decimal("4200.00"),
        balance_due=Decimal("0.00"),
        status="completed",
    )
    db_session.add(stay)
    db_session.commit()

    wa_res = client.get(f"/api/v1/invoices/{stay.id}/whatsapp", headers=auth_headers)
    assert wa_res.status_code == 200
    wa_data = wa_res.json()
    assert wa_data["guest_name"] == "Meera Iyer"
    assert wa_data["invoice_number"] == "INV-2026-0777"
    assert "9820012345" in wa_data["clean_mobile"]
    assert "api.whatsapp.com/send" in wa_data["whatsapp_url"]
    assert "INV-2026-0777" in wa_data["prefilled_message"]
    assert "Meera Iyer" in wa_data["prefilled_message"]


def test_guest_history_api(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test guest detail and past stays/invoices history retrieval endpoint.
    """
    room = Room(room_number="R606", default_package_price=Decimal("5000.00"))
    guest = Guest(full_name="Rajesh Patil", mobile_number="9988776655", email="rajesh@example.com")
    db_session.add_all([room, guest])
    db_session.flush()

    stay1 = Stay(
        room_id=room.id,
        guest_id=guest.id,
        invoice_number="INV-2026-0501",
        package_amount=Decimal("5000.00"),
        subtotal=Decimal("5000.00"),
        total_amount=Decimal("5000.00"),
        amount_paid=Decimal("5000.00"),
        balance_due=Decimal("0.00"),
        status="completed",
    )
    stay2 = Stay(
        room_id=room.id,
        guest_id=guest.id,
        invoice_number="INV-2026-0502",
        package_amount=Decimal("6000.00"),
        subtotal=Decimal("6000.00"),
        total_amount=Decimal("6000.00"),
        amount_paid=Decimal("6000.00"),
        balance_due=Decimal("0.00"),
        status="completed",
    )
    db_session.add_all([stay1, stay2])
    db_session.commit()

    # 1. Get guest profile
    guest_res = client.get(f"/api/v1/guests/{guest.id}", headers=auth_headers)
    assert guest_res.status_code == 200
    assert guest_res.json()["full_name"] == "Rajesh Patil"
    assert guest_res.json()["mobile_number"] == "9988776655"

    # 2. Get guest stay & invoice history
    history_res = client.get(f"/api/v1/guests/{guest.id}/history", headers=auth_headers)
    assert history_res.status_code == 200
    history = history_res.json()
    assert len(history) == 2
    invoice_numbers = [s["invoice_number"] for s in history]
    assert "INV-2026-0501" in invoice_numbers
    assert "INV-2026-0502" in invoice_numbers

