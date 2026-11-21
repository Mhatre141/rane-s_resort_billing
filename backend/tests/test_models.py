from decimal import Decimal
from datetime import datetime, timezone
import pytest
from sqlalchemy.exc import IntegrityError
from app.models.room import Room
from app.models.guest import Guest
from app.models.stay import Stay
from app.models.menu import MenuCategory, MenuItem
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.discount import Discount
from app.models.settings import ResortSettings


def test_room_and_guest_creation(db_session):
    """Verify Room and Guest models can be created with proper constraints."""
    room = Room(
        room_number="101",
        default_package_price=Decimal("3500.00"),
        is_active=True,
        notes="Sea Breeze Cottage",
    )
    db_session.add(room)

    guest = Guest(
        full_name="Sunil Kulkarni",
        mobile_number="+919822014589",
        email="sunil.kulkarni@example.com",
    )
    db_session.add(guest)
    db_session.commit()

    assert room.id is not None
    assert guest.id is not None
    assert room.room_number == "101"
    assert room.default_package_price == Decimal("3500.00")
    assert guest.full_name == "Sunil Kulkarni"


def test_stay_model_relationships_and_decimal_precision(db_session):
    """Verify Stay links properly to Room and Guest, and preserves exact Decimal money values."""
    room = Room(room_number="102", default_package_price=Decimal("2800.50"), is_active=True)
    guest = Guest(full_name="Ananya Deshmukh", mobile_number="+919765432109")
    db_session.add_all([room, guest])
    db_session.commit()

    # Create stay with specific decimal precision
    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        check_in_at=datetime.now(timezone.utc),
        number_of_guests=2,
        package_amount=Decimal("2800.50"),
        subtotal=Decimal("3500.75"),
        discount_amount=Decimal("150.25"),
        tax_amount=Decimal("0.00"),
        total_amount=Decimal("3350.50"),
        amount_paid=Decimal("1000.00"),
        balance_due=Decimal("2350.50"),
        status="active",
    )
    db_session.add(stay)
    db_session.commit()
    db_session.refresh(stay)

    # Verify bidirectional relationships
    assert stay.room.room_number == "102"
    assert stay.guest.full_name == "Ananya Deshmukh"
    assert len(room.stays) == 1
    assert len(guest.stays) == 1

    # Verify money is strictly Decimal, not binary float
    assert isinstance(stay.package_amount, Decimal)
    assert stay.package_amount == Decimal("2800.50")
    assert stay.subtotal == Decimal("3500.75")
    assert stay.balance_due == Decimal("2350.50")


def test_duplicate_active_stay_constraint(db_session):
    """
    Verify the partial unique index:
    A room MUST NOT have more than one stay with status = 'active' simultaneously.
    """
    room = Room(room_number="103", default_package_price=Decimal("4500.00"))
    guest1 = Guest(full_name="Guest One", mobile_number="1111111111")
    guest2 = Guest(full_name="Guest Two", mobile_number="2222222222")
    db_session.add_all([room, guest1, guest2])
    db_session.commit()

    # 1. First active stay on Room 103 -> Must succeed
    stay1 = Stay(
        room_id=room.id,
        guest_id=guest1.id,
        check_in_at=datetime.now(timezone.utc),
        status="active",
        package_amount=Decimal("4500.00"),
    )
    db_session.add(stay1)
    db_session.commit()

    # 2. Second active stay on Room 103 -> Must fail with IntegrityError
    stay2 = Stay(
        room_id=room.id,
        guest_id=guest2.id,
        check_in_at=datetime.now(timezone.utc),
        status="active",
        package_amount=Decimal("4500.00"),
    )
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(stay2)
            db_session.flush()

    # 3. Setting first stay to checked_out and adding a new active stay -> Must succeed
    stay1.status = "checked_out"
    db_session.commit()

    stay3 = Stay(
        room_id=room.id,
        guest_id=guest2.id,
        check_in_at=datetime.now(timezone.utc),
        status="active",
        package_amount=Decimal("4500.00"),
    )
    db_session.add(stay3)
    db_session.commit()
    assert stay3.id is not None
    assert stay1.status == "checked_out"
    assert stay3.status == "active"


def test_order_items_historical_snapshot_pricing(db_session):
    """
    Verify Order and OrderItem preserve historical snapshot prices when menu item price changes.
    """
    room = Room(room_number="104", default_package_price=Decimal("3500.00"))
    guest = Guest(full_name="Patil Family", mobile_number="9988776655")
    category = MenuCategory(name="Main Course", is_active=True)
    db_session.add_all([room, guest, category])
    db_session.commit()

    menu_item = MenuItem(
        category_id=category.id,
        name="Chicken Thali",
        current_price=Decimal("250.00"),
        is_available=True,
    )
    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        check_in_at=datetime.now(timezone.utc),
        status="active",
    )
    db_session.add_all([menu_item, stay])
    db_session.commit()

    # Place order recording current snapshot price
    order = Order(stay_id=stay.id, order_number="ORD-104-01", status="active")
    db_session.add(order)
    db_session.commit()

    order_item = OrderItem(
        order_id=order.id,
        menu_item_id=menu_item.id,
        item_name_snapshot=menu_item.name,
        unit_price_snapshot=menu_item.current_price,
        quantity=2,
        line_total=Decimal("500.00"),
        status="active",
    )
    db_session.add(order_item)
    db_session.commit()

    # Later: Menu item price is increased to ₹300
    menu_item.current_price = Decimal("300.00")
    db_session.commit()

    # Order item MUST retain its original ₹250.00 snapshot price
    db_session.refresh(order_item)
    assert order_item.unit_price_snapshot == Decimal("250.00")
    assert order_item.line_total == Decimal("500.00")


def test_payments_and_discounts_recorded(db_session):
    """Verify payments and discounts are recorded linked to stays."""
    room = Room(room_number="105", default_package_price=Decimal("3500.00"))
    guest = Guest(full_name="Dr. Sharma", mobile_number="9423187654")
    db_session.add_all([room, guest])
    db_session.commit()

    stay = Stay(room_id=room.id, guest_id=guest.id, check_in_at=datetime.now(timezone.utc))
    db_session.add(stay)
    db_session.commit()

    advance_payment = Payment(
        stay_id=stay.id,
        amount=Decimal("2000.00"),
        payment_method="upi",
        transaction_reference="UPI/2026/889900",
        payment_type="advance",
        notes="Online advance deposit",
    )
    discount = Discount(
        stay_id=stay.id,
        discount_type="fixed",
        discount_value=Decimal("200.00"),
        discount_amount=Decimal("200.00"),
        reason="Promotional off-season discount",
    )
    db_session.add_all([advance_payment, discount])
    db_session.commit()

    assert advance_payment.id is not None
    assert discount.id is not None
    assert len(stay.payments) == 1
    assert len(stay.discounts) == 1
    assert stay.payments[0].amount == Decimal("2000.00")
    assert stay.discounts[0].discount_amount == Decimal("200.00")
