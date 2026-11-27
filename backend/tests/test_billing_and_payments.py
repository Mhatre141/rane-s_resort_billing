from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.room import Room
from app.models.guest import Guest
from app.models.stay import Stay
from app.models.payment import Payment
from app.models.discount import Discount
from app.models.order import Order, OrderItem


def test_discounts_fixed_and_percentage(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test applying fixed and percentage discounts:
    - Mandatory reason required
    - Calculation accuracy
    - Validation preventing discount > subtotal
    - Running bill recalculates
    """
    room = Room(room_number="R701", default_package_price=Decimal("5000.00"))
    guest = Guest(full_name="Vikram Seth", mobile_number="9820011223")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("5000.00"),
        subtotal=Decimal("5000.00"),
        total_amount=Decimal("5000.00"),
        amount_paid=Decimal("0.00"),
        balance_due=Decimal("5000.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # 1. Reject discount with empty reason
    empty_reason_res = client.post(
        "/api/v1/billing/discounts",
        json={"stay_id": stay.id, "discount_type": "fixed", "discount_value": "500.00", "reason": " "},
        headers=auth_headers,
    )
    assert empty_reason_res.status_code in (400, 422)

    # 2. Apply fixed discount of 500
    fixed_res = client.post(
        "/api/v1/billing/discounts",
        json={"stay_id": stay.id, "discount_type": "fixed", "discount_value": "500.00", "reason": "Owner VIP Guest Courtesy"},
        headers=auth_headers,
    )
    assert fixed_res.status_code == 201
    fixed_data = fixed_res.json()
    assert Decimal(str(fixed_data["discount_amount"])) == Decimal("500.00")

    # Verify stay totals updated
    stay_res = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay_res["discount_amount"])) == Decimal("500.00")
    assert Decimal(str(stay_res["total_amount"])) == Decimal("4500.00")
    assert Decimal(str(stay_res["balance_due"])) == Decimal("4500.00")

    # 3. Apply percentage discount (10% of 5000 = 500)
    pct_res = client.post(
        "/api/v1/billing/discounts",
        json={"stay_id": stay.id, "discount_type": "percentage", "discount_value": "10.00", "reason": "Festival Promotional Off"},
        headers=auth_headers,
    )
    assert pct_res.status_code == 201
    pct_data = pct_res.json()
    assert Decimal(str(pct_data["discount_amount"])) == Decimal("500.00")

    # Total discount now = 500 + 500 = 1000
    stay_res2 = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay_res2["discount_amount"])) == Decimal("1000.00")
    assert Decimal(str(stay_res2["total_amount"])) == Decimal("4000.00")
    assert Decimal(str(stay_res2["balance_due"])) == Decimal("4000.00")

    # 4. Attempt discount exceeding remaining subtotal (subtotal is 5000, 1000 already applied)
    excess_res = client.post(
        "/api/v1/billing/discounts",
        json={"stay_id": stay.id, "discount_type": "fixed", "discount_value": "4500.00", "reason": "Excessive discount"},
        headers=auth_headers,
    )
    assert excess_res.status_code == 400
    assert "exceeds" in excess_res.json()["detail"].lower()


def test_payments_single_and_split(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test recording single and split payments across Cash, UPI, and Card.
    """
    room = Room(room_number="R702", default_package_price=Decimal("6000.00"))
    guest = Guest(full_name="Neha Gupta", mobile_number="9876543211")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("6000.00"),
        subtotal=Decimal("6000.00"),
        total_amount=Decimal("6000.00"),
        amount_paid=Decimal("0.00"),
        balance_due=Decimal("6000.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # 1. Record single advance payment of 2000 via UPI
    pay1_payload = {
        "stay_id": stay.id,
        "amount": "2000.00",
        "payment_method": "upi",
        "payment_type": "advance",
        "transaction_reference": "UPI/2026/091283",
        "notes": "Advance booking deposit",
    }
    pay1_res = client.post("/api/v1/payments", json=pay1_payload, headers=auth_headers)
    assert pay1_res.status_code == 201
    payments1 = pay1_res.json()
    assert len(payments1) == 1
    assert payments1[0]["payment_method"] == "upi"
    assert Decimal(str(payments1[0]["amount"])) == Decimal("2000.00")

    # Check stay balance: 6000 - 2000 = 4000
    stay1 = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay1["amount_paid"])) == Decimal("2000.00")
    assert Decimal(str(stay1["balance_due"])) == Decimal("4000.00")

    # 2. Record split payment: 1500 Cash + 2500 Card to settle remaining 4000
    split_payload = {
        "stay_id": stay.id,
        "payment_type": "regular",
        "splits": [
            {"amount": "1500.00", "payment_method": "cash", "notes": "Cash settlement"},
            {"amount": "2500.00", "payment_method": "card", "transaction_reference": "TXN_CARD_7890", "notes": "HDFC Card Swipe"},
        ],
    }
    split_res = client.post("/api/v1/payments", json=split_payload, headers=auth_headers)
    assert split_res.status_code == 201
    split_data = split_res.json()
    assert len(split_data) == 2

    # Check stay balance: now fully settled (0.00)
    stay2 = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay2["amount_paid"])) == Decimal("6000.00")
    assert Decimal(str(stay2["balance_due"])) == Decimal("0.00")


def test_refunds_and_audit_preservation(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test issuing refunds:
    - Refund against specific payment
    - Refund amount validation (cannot exceed refundable amount)
    - Original payment record remains untouched
    - Running balance due increases
    """
    room = Room(room_number="R703", default_package_price=Decimal("4000.00"))
    guest = Guest(full_name="Karan Malhotra", mobile_number="9876543222")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("4000.00"),
        subtotal=Decimal("4000.00"),
        total_amount=Decimal("4000.00"),
        amount_paid=Decimal("0.00"),
        balance_due=Decimal("4000.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # Record payment of 3000
    pay_res = client.post(
        "/api/v1/payments",
        json={"stay_id": stay.id, "amount": "3000.00", "payment_method": "card", "transaction_reference": "CARD_111"},
        headers=auth_headers,
    )
    payment_id = pay_res.json()[0]["id"]

    # 1. Attempt refund exceeding paid amount (e.g. 3500)
    fail_refund = client.post(
        "/api/v1/payments/refund",
        json={"stay_id": stay.id, "original_payment_id": payment_id, "amount": "3500.00", "reason": "Over-refund test"},
        headers=auth_headers,
    )
    assert fail_refund.status_code == 400

    # 2. Refund without reason fails
    no_reason = client.post(
        "/api/v1/payments/refund",
        json={"stay_id": stay.id, "original_payment_id": payment_id, "amount": "500.00", "reason": " "},
        headers=auth_headers,
    )
    assert no_reason.status_code in (400, 422)

    # 3. Issue valid partial refund of 1000
    refund_res = client.post(
        "/api/v1/payments/refund",
        json={
            "stay_id": stay.id,
            "original_payment_id": payment_id,
            "amount": "1000.00",
            "reason": "Cancelled extra boat excursion service",
        },
        headers=auth_headers,
    )
    assert refund_res.status_code == 201
    refund_data = refund_res.json()
    assert refund_data["payment_type"] == "refund"
    assert refund_data["original_payment_id"] == payment_id
    assert Decimal(str(refund_data["amount"])) == Decimal("1000.00")

    # 4. Verify original payment record is untouched
    orig_in_db = db_session.get(Payment, payment_id)
    assert orig_in_db is not None
    assert orig_in_db.amount == Decimal("3000.00")
    assert orig_in_db.payment_type == "regular"

    # 5. Verify stay ledger:
    # subtotal = 4000
    # net_paid = 3000 - 1000 = 2000
    # balance_due = 4000 - 2000 = 2000
    stay_res = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay_res["amount_paid"])) == Decimal("2000.00")
    assert Decimal(str(stay_res["total_refunded"])) == Decimal("1000.00")
    assert Decimal(str(stay_res["balance_due"])) == Decimal("2000.00")


def test_checkout_and_room_release_restrictions(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test checkout workflow:
    - Bill summary endpoint displays breakdown.
    - Cannot checkout with outstanding balance > 0.
    - Successful checkout when balance == 0.
    - Stay marked completed, room released for new stays.
    - Duplicate checkout prevented.
    """
    room = Room(room_number="R704", default_package_price=Decimal("3500.00"))
    guest = Guest(full_name="Deepak Joshi", mobile_number="9876543233")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("3500.00"),
        subtotal=Decimal("3500.00"),
        total_amount=Decimal("3500.00"),
        amount_paid=Decimal("2000.00"),
        balance_due=Decimal("1500.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()
    # Record payment of 2000
    pay = Payment(stay_id=stay.id, amount=Decimal("2000.00"), payment_method="cash", payment_type="advance")
    db_session.add(pay)
    db_session.commit()

    # 1. Bill summary check
    summary_res = client.get(f"/api/v1/billing/summary/{stay.id}", headers=auth_headers)
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["room_number"] == "R704"
    assert Decimal(str(summary["balance_due"])) == Decimal("1500.00")
    assert summary["can_checkout"] is False

    # 2. Attempt checkout with balance due (1500) -> Rejected
    checkout_fail = client.post(
        "/api/v1/billing/checkout",
        json={"stay_id": stay.id, "notes": "Premature checkout"},
        headers=auth_headers,
    )
    assert checkout_fail.status_code == 400
    assert "settle" in checkout_fail.json()["detail"].lower()

    # 3. Pay remaining 1500
    client.post(
        "/api/v1/payments",
        json={"stay_id": stay.id, "amount": "1500.00", "payment_method": "upi", "transaction_reference": "FINAL_SETTLEMENT"},
        headers=auth_headers,
    )

    # Recheck summary -> can_checkout is now True
    summary2 = client.get(f"/api/v1/billing/summary/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(summary2["balance_due"])) == Decimal("0.00")
    assert summary2["can_checkout"] is True

    # 4. Successful checkout
    checkout_ok = client.post(
        "/api/v1/billing/checkout",
        json={"stay_id": stay.id, "notes": "Guest checked out happily"},
        headers=auth_headers,
    )
    assert checkout_ok.status_code == 200
    completed_stay = checkout_ok.json()
    assert completed_stay["status"] == "completed"
    assert completed_stay["invoice_number"] is not None
    assert completed_stay["check_out_at"] is not None

    # 5. Verify room is released: room now has NO active stay
    room_res = client.get(f"/api/v1/rooms/{room.id}", headers=auth_headers).json()
    assert room_res["has_active_stay"] is False
    assert room_res["active_stay_id"] is None

    # 6. Attempt duplicate checkout -> Rejected
    dup_checkout = client.post(
        "/api/v1/billing/checkout",
        json={"stay_id": stay.id},
        headers=auth_headers,
    )
    assert dup_checkout.status_code == 400


def test_floor_wise_rooms_and_villa_301_booking(client, auth_headers):
    """
    Verify floor-wise room seeding (1st: 101-103, 2nd: 201-206, 3rd: 301 4 BHK Villa),
    idempotency on repeated listing, and check-in on Villa 301.
    """
    res1 = client.get("/api/v1/rooms", headers=auth_headers)
    assert res1.status_code == 200
    rooms1 = res1.json()

    # Repeated call must not duplicate rooms
    res2 = client.get("/api/v1/rooms", headers=auth_headers)
    assert res2.status_code == 200
    rooms2 = res2.json()
    assert len(rooms1) == len(rooms2) == 10

    by_floor = {}
    for r in rooms1:
        by_floor.setdefault(r["floor"], []).append(r["room_number"])

    assert by_floor[1] == ["101", "102", "103"]
    assert by_floor[2] == ["201", "202", "203", "204", "205", "206"]
    assert by_floor[3] == ["301"]

    villa = next(r for r in rooms1 if r["room_number"] == "301")
    assert villa["floor"] == 3
    assert villa["room_type"] == "Villa"
    assert villa["configuration"] == "4 BHK"

    # Verify check-in works on Villa 301
    stay_res = client.post(
        "/api/v1/stays",
        json={
            "room_id": villa["id"],
            "guest_name": "Vikram Joshi",
            "mobile_number": "+919800011223",
            "number_of_guests": 6,
            "package_description": "4 BHK Villa Weekend Package",
            "package_amount": "12000.00",
            "advance_payment": "5000.00",
        },
        headers=auth_headers,
    )
    assert stay_res.status_code == 201
    assert stay_res.json()["room_id"] == villa["id"]
