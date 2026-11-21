from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.menu import MenuCategory, MenuItem
from app.models.room import Room
from app.models.guest import Guest
from app.models.stay import Stay
from app.models.order import Order, OrderItem
from app.services.menu_service import menu_service
from app.services.order_service import order_service


def test_menu_categories_and_items_auto_seed(client: TestClient, auth_headers: dict):
    """Verify categories and default menu items auto-seed when DB is empty."""
    response = client.get("/api/v1/menu/categories", headers=auth_headers)
    assert response.status_code == 200
    categories = response.json()
    assert len(categories) >= 4
    cat_names = [c["name"] for c in categories]
    assert "Breakfast" in cat_names
    assert "Main Course" in cat_names
    assert "Snacks" in cat_names
    assert "Beverages" in cat_names

    # Test menu items listing
    response = client.get("/api/v1/menu/items", headers=auth_headers)
    assert response.status_code == 200
    items = response.json()
    assert len(items) > 0
    first_item = items[0]
    assert "id" in first_item
    assert "name" in first_item
    assert "current_price" in first_item
    assert "is_available" in first_item
    assert "category_name" in first_item


def test_menu_item_create_and_update(client: TestClient, auth_headers: dict):
    """Test creating a new custom menu item and editing it."""
    # Get Breakfast category ID
    cats = client.get("/api/v1/menu/categories", headers=auth_headers).json()
    breakfast_cat = next(c for c in cats if c["name"] == "Breakfast")

    # Create new item
    create_payload = {
        "category_id": breakfast_cat["id"],
        "name": "Special Konkani Omelette",
        "current_price": "140.00",
        "description": "Local spices and fresh herbs",
        "is_available": True,
    }
    create_res = client.post("/api/v1/menu/items", json=create_payload, headers=auth_headers)
    assert create_res.status_code == 201
    created_item = create_res.json()
    assert created_item["name"] == "Special Konkani Omelette"
    assert created_item["current_price"] == "140.00"
    item_id = created_item["id"]

    # Update item
    update_payload = {
        "name": "Special Konkani Cheese Omelette",
        "current_price": "175.00",
        "description": "Double cheese and fresh herbs",
        "is_available": True,
    }
    update_res = client.put(f"/api/v1/menu/items/{item_id}", json=update_payload, headers=auth_headers)
    assert update_res.status_code == 200
    updated_item = update_res.json()
    assert updated_item["name"] == "Special Konkani Cheese Omelette"
    assert updated_item["current_price"] == "175.00"

    # Toggle availability
    toggle_res = client.patch(f"/api/v1/menu/items/{item_id}/toggle-availability", headers=auth_headers)
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_available"] is False


def test_menu_item_safe_deletion(client: TestClient, auth_headers: dict, db_session: Session):
    """
    Test safe deletion:
    - Item without order history is permanently deleted.
    - Item with order history is deactivated instead.
    """
    cats = client.get("/api/v1/menu/categories", headers=auth_headers).json()
    cat_id = cats[0]["id"]

    # 1. Unused item -> delete permanently
    res1 = client.post(
        "/api/v1/menu/items",
        json={"category_id": cat_id, "name": "Temporary Test Soup", "current_price": "90.00"},
        headers=auth_headers,
    )
    unused_id = res1.json()["id"]

    del_res1 = client.delete(f"/api/v1/menu/items/{unused_id}", headers=auth_headers)
    assert del_res1.status_code == 200
    assert del_res1.json()["action"] == "deleted"

    # Verify not in DB
    assert db_session.get(MenuItem, unused_id) is None

    # 2. Used item in orders -> deactivates rather than deleting
    res2 = client.post(
        "/api/v1/menu/items",
        json={"category_id": cat_id, "name": "Popular Fish Thali", "current_price": "350.00"},
        headers=auth_headers,
    )
    used_id = res2.json()["id"]

    # Setup room and active stay
    room = Room(room_number="R901", default_package_price=Decimal("3000.00"))
    guest = Guest(full_name="Amit Patel", mobile_number="9876543210")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("3000.00"),
        subtotal=Decimal("3000.00"),
        total_amount=Decimal("3000.00"),
        balance_due=Decimal("3000.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # Place order for this item
    order_payload = {
        "stay_id": stay.id,
        "items": [{"menu_item_id": used_id, "quantity": 2}],
    }
    order_res = client.post("/api/v1/orders", json=order_payload, headers=auth_headers)
    assert order_res.status_code == 201

    # Attempt to delete the used item
    del_res2 = client.delete(f"/api/v1/menu/items/{used_id}", headers=auth_headers)
    assert del_res2.status_code == 200
    assert del_res2.json()["action"] == "deactivated"

    # Verify item still exists in DB but is deactivated
    item_in_db = db_session.get(MenuItem, used_id)
    assert item_in_db is not None
    assert item_in_db.is_available is False


def test_food_ordering_and_custom_charges_and_snapshots(
    client: TestClient, auth_headers: dict, db_session: Session
):
    """
    Test placing food orders:
    - Multiple items from catalog
    - Custom charges / items with manual name & price
    - Unit price snapshot preserves price when catalog price changes
    - Running bill recalculates
    """
    # Setup room and stay
    room = Room(room_number="R902", default_package_price=Decimal("4000.00"))
    guest = Guest(full_name="Priya Sen", mobile_number="9123456780")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("4000.00"),
        subtotal=Decimal("4000.00"),
        total_amount=Decimal("4000.00"),
        amount_paid=Decimal("1000.00"),
        balance_due=Decimal("3000.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # Create catalog item
    cats = client.get("/api/v1/menu/categories", headers=auth_headers).json()
    cat_id = cats[0]["id"]
    item_res = client.post(
        "/api/v1/menu/items",
        json={"category_id": cat_id, "name": "Sol Kadhi", "current_price": "60.00"},
        headers=auth_headers,
    )
    sol_kadhi_id = item_res.json()["id"]

    # Order catalog item + custom item
    order_payload = {
        "stay_id": stay.id,
        "notes": "Extra chilled please",
        "items": [
            {"menu_item_id": sol_kadhi_id, "quantity": 3},
            {
                "menu_item_id": None,
                "item_name": "Special Beach Bonfire Setup",
                "unit_price": "500.00",
                "quantity": 1,
            },
        ],
    }
    res = client.post("/api/v1/orders", json=order_payload, headers=auth_headers)
    assert res.status_code == 201
    order_data = res.json()
    assert order_data["stay_id"] == stay.id
    assert len(order_data["items"]) == 2
    # 3 * 60 = 180, 1 * 500 = 500 -> total = 680
    assert Decimal(str(order_data["order_total"])) == Decimal("680.00")

    # Check stay running bill updated
    stay_res = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers)
    assert stay_res.status_code == 200
    stay_data = stay_res.json()
    assert Decimal(str(stay_data["food_total"])) == Decimal("680.00")
    assert Decimal(str(stay_data["subtotal"])) == Decimal("4680.00")
    # balance_due = 4680 - 1000 = 3680
    assert Decimal(str(stay_data["balance_due"])) == Decimal("3680.00")

    # Price change test: update Sol Kadhi price to 100 in catalog
    client.put(
        f"/api/v1/menu/items/{sol_kadhi_id}",
        json={"name": "Sol Kadhi", "current_price": "100.00"},
        headers=auth_headers,
    )
    # Check that previous order still has snapshot price 60.00 and 180 total
    order_check = client.get(f"/api/v1/orders/{order_data['id']}", headers=auth_headers).json()
    sol_kadhi_order_item = next(
        i for i in order_check["items"] if i["item_name_snapshot"] == "Sol Kadhi"
    )
    assert Decimal(str(sol_kadhi_order_item["unit_price_snapshot"])) == Decimal("60.00")
    assert Decimal(str(sol_kadhi_order_item["line_total"])) == Decimal("180.00")


def test_order_item_cancellation_with_audit_reason(
    client: TestClient, auth_headers: dict, db_session: Session
):
    """
    Test cancelling an order item:
    - Mandatory cancellation reason required.
    - Never permanently deletes ordered item.
    - Cancelled item is excluded from running bill.
    - Stay total recalculates.
    """
    room = Room(room_number="R903", default_package_price=Decimal("3500.00"))
    guest = Guest(full_name="Sunil Rao", mobile_number="9876500000")
    db_session.add_all([room, guest])
    db_session.flush()

    stay = Stay(
        room_id=room.id,
        guest_id=guest.id,
        package_amount=Decimal("3500.00"),
        subtotal=Decimal("3500.00"),
        total_amount=Decimal("3500.00"),
        balance_due=Decimal("3500.00"),
        status="active",
    )
    db_session.add(stay)
    db_session.flush()

    # Place order with two items
    order_payload = {
        "stay_id": stay.id,
        "items": [
            {"item_name": "Fish Curry", "unit_price": "300.00", "quantity": 1},
            {"item_name": "Steamed Rice", "unit_price": "100.00", "quantity": 2},
        ],
    }
    order_res = client.post("/api/v1/orders", json=order_payload, headers=auth_headers)
    order_data = order_res.json()
    fish_curry_item = next(i for i in order_data["items"] if i["item_name_snapshot"] == "Fish Curry")
    rice_item = next(i for i in order_data["items"] if i["item_name_snapshot"] == "Steamed Rice")

    # Initial food total: 300 + 200 = 500
    stay_res = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay_res["food_total"])) == Decimal("500.00")
    assert Decimal(str(stay_res["balance_due"])) == Decimal("4000.00")

    # 1. Attempt cancellation without reason -> validation failure
    fail_res = client.post(
        f"/api/v1/orders/items/{fish_curry_item['id']}/cancel",
        json={"cancellation_reason": " "},
        headers=auth_headers,
    )
    assert fail_res.status_code in (400, 422)

    # 2. Cancel with valid reason
    cancel_res = client.post(
        f"/api/v1/orders/items/{fish_curry_item['id']}/cancel",
        json={"cancellation_reason": "Guest changed mind, ordered vegetarian instead"},
        headers=auth_headers,
    )
    assert cancel_res.status_code == 200
    cancelled_item = cancel_res.json()
    assert cancelled_item["status"] == "cancelled"
    assert "Guest changed mind" in cancelled_item["cancellation_reason"]

    # 3. Item is still in database (never permanently deleted)
    item_in_db = db_session.get(OrderItem, fish_curry_item["id"])
    assert item_in_db is not None
    assert item_in_db.status == "cancelled"

    # 4. Stay totals have updated: food total now only includes rice (200.00)
    stay_after = client.get(f"/api/v1/stays/{stay.id}", headers=auth_headers).json()
    assert Decimal(str(stay_after["food_total"])) == Decimal("200.00")
    assert Decimal(str(stay_after["subtotal"])) == Decimal("3700.00")
    assert Decimal(str(stay_after["balance_due"])) == Decimal("3700.00")
