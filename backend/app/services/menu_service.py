from decimal import Decimal
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import select, func, or_
from app.models.menu import MenuCategory, MenuItem
from app.models.order import OrderItem
from app.schemas.menu import MenuCategoryCreate, MenuItemCreate, MenuItemUpdate

# Reasonable sample menu items with editable placeholder prices
INITIAL_CATEGORIES_DATA = [
    {
        "name": "Breakfast",
        "items": [
            ("Poha", "Fresh flattened rice tempered with mustard, curry leaves, and peanuts", Decimal("60.00")),
            ("Upma", "Savory semolina porridge cooked with seasonal vegetables and cashews", Decimal("70.00")),
            ("Masala Omelette", "Two farm eggs whisked with onions, green chillies, and coastal herbs", Decimal("100.00")),
            ("Bread Butter", "Toasted bakery bread served with creamy salted butter and jam", Decimal("60.00")),
        ],
    },
    {
        "name": "Main Course",
        "items": [
            ("Veg Thali", "Traditional coastal thali with 2 sabzis, dal, rice, chapatis, and pickle", Decimal("180.00")),
            ("Chicken Thali", "Coastal homestyle chicken curry, rassa, rice, bhakri/chapati, and solkadhi", Decimal("250.00")),
            ("Paneer Masala", "Soft paneer cubes simmered in spiced onion-tomato gravy", Decimal("190.00")),
            ("Dal Fry", "Yellow lentils tempered with cumin, garlic, and fresh ghee", Decimal("130.00")),
            ("Jeera Rice", "Fragrant basmati rice gently tossed with roasted cumin seeds", Decimal("110.00")),
        ],
    },
    {
        "name": "Snacks",
        "items": [
            ("French Fries", "Crispy salted potato batons served with dipping sauce", Decimal("120.00")),
            ("Veg Sandwich", "Cucumber, tomato, and mint chutney layered between toasted bread", Decimal("100.00")),
            ("Chicken Sandwich", "Shredded roasted chicken with creamy dressing in grilled bread", Decimal("150.00")),
            ("Paneer Pakoda", "Spiced cottage cheese slices dipped in chickpea batter and crisp-fried", Decimal("140.00")),
        ],
    },
    {
        "name": "Beverages",
        "items": [
            ("Tea", "Authentic brewed ginger-cardamom tea", Decimal("25.00")),
            ("Coffee", "Hot filtered South Indian style milk coffee", Decimal("40.00")),
            ("Cold Drink", "Chilled carbonated soft beverage (300ml)", Decimal("50.00")),
            ("Fresh Lime Soda", "Freshly squeezed lime juice with club soda (Sweet / Salt)", Decimal("60.00")),
            ("Mineral Water", "Packaged drinking water bottle (1 Litre)", Decimal("30.00")),
        ],
    },
]


class MenuService:
    @staticmethod
    def seed_initial_menu_if_empty(db: Session) -> None:
        """Seeds default categories and menu items if the database menu is empty."""
        count = db.execute(select(func.count(MenuCategory.id))).scalar() or 0
        if count > 0:
            return

        for cat_data in INITIAL_CATEGORIES_DATA:
            category = MenuCategory(name=cat_data["name"], is_active=True)
            db.add(category)
            db.flush()

            for item_name, desc, price in cat_data["items"]:
                item = MenuItem(
                    category_id=category.id,
                    name=item_name,
                    description=desc,
                    current_price=price,
                    is_available=True,
                )
                db.add(item)

        db.commit()

    @staticmethod
    def list_categories(db: Session, active_only: bool = False) -> List[MenuCategory]:
        """Lists categories, auto-seeding sample categories if database is empty."""
        MenuService.seed_initial_menu_if_empty(db)
        stmt = select(MenuCategory)
        if active_only:
            stmt = stmt.where(MenuCategory.is_active == True)
        stmt = stmt.order_by(MenuCategory.name.asc())
        return db.execute(stmt).scalars().all()

    @staticmethod
    def create_category(db: Session, data: MenuCategoryCreate) -> MenuCategory:
        category = MenuCategory(name=data.name.strip(), is_active=data.is_active)
        db.add(category)
        db.commit()
        db.refresh(category)
        return category

    @staticmethod
    def list_items(
        db: Session,
        category_id: Optional[int] = None,
        available_only: Optional[bool] = None,
        search: Optional[str] = None,
    ) -> List[Tuple[MenuItem, str, bool]]:
        """
        Lists menu items, returning (item, category_name, has_orders).
        Auto-seeds if database is empty.
        """
        MenuService.seed_initial_menu_if_empty(db)

        # Check order history count per menu item to determine has_orders flag
        order_counts = (
            select(OrderItem.menu_item_id, func.count(OrderItem.id).label("cnt"))
            .group_by(OrderItem.menu_item_id)
            .subquery()
        )

        stmt = (
            select(
                MenuItem,
                MenuCategory.name.label("category_name"),
                func.coalesce(order_counts.c.cnt, 0).label("order_count"),
            )
            .join(MenuCategory, MenuItem.category_id == MenuCategory.id)
            .outerjoin(order_counts, MenuItem.id == order_counts.c.menu_item_id)
        )

        if category_id:
            stmt = stmt.where(MenuItem.category_id == category_id)
        if available_only is not None:
            stmt = stmt.where(MenuItem.is_available == available_only)
        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    MenuItem.name.ilike(term),
                    MenuItem.description.ilike(term),
                    MenuCategory.name.ilike(term),
                )
            )

        stmt = stmt.order_by(MenuCategory.name.asc(), MenuItem.name.asc())
        results = db.execute(stmt).all()

        return [
            (row[0], row[1], bool(row[2] > 0))
            for row in results
        ]

    @staticmethod
    def get_item(db: Session, item_id: int) -> Optional[Tuple[MenuItem, str, bool]]:
        order_count_subq = (
            select(func.count(OrderItem.id))
            .where(OrderItem.menu_item_id == item_id)
            .scalar_subquery()
        )

        stmt = (
            select(
                MenuItem,
                MenuCategory.name.label("category_name"),
                order_count_subq.label("order_count"),
            )
            .join(MenuCategory, MenuItem.category_id == MenuCategory.id)
            .where(MenuItem.id == item_id)
        )
        row = db.execute(stmt).first()
        if not row:
            return None
        return row[0], row[1], bool(row[2] and row[2] > 0)

    @staticmethod
    def create_item(db: Session, data: MenuItemCreate) -> Tuple[MenuItem, str, bool]:
        item = MenuItem(
            category_id=data.category_id,
            name=data.name.strip(),
            description=data.description.strip() if data.description else None,
            current_price=data.current_price,
            is_available=data.is_available,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        category = db.get(MenuCategory, item.category_id)
        category_name = category.name if category else ""
        return item, category_name, False

    @staticmethod
    def update_item(db: Session, item_id: int, data: MenuItemUpdate) -> Optional[Tuple[MenuItem, str, bool]]:
        item = db.get(MenuItem, item_id)
        if not item:
            return None

        if data.category_id is not None:
            item.category_id = data.category_id
        if data.name is not None:
            item.name = data.name.strip()
        if data.description is not None:
            item.description = data.description.strip() if data.description else None
        if data.current_price is not None:
            item.current_price = data.current_price
        if data.is_available is not None:
            item.is_available = data.is_available

        db.commit()
        db.refresh(item)
        return MenuService.get_item(db, item.id)

    @staticmethod
    def toggle_availability(db: Session, item_id: int) -> Optional[Tuple[MenuItem, str, bool]]:
        item = db.get(MenuItem, item_id)
        if not item:
            return None
        item.is_available = not item.is_available
        db.commit()
        db.refresh(item)
        return MenuService.get_item(db, item.id)

    @staticmethod
    def delete_or_deactivate_item(db: Session, item_id: int) -> Optional[dict]:
        """
        Delete menu item only when it has NO transaction history.
        Otherwise deactivate it.
        """
        item = db.get(MenuItem, item_id)
        if not item:
            return None

        # Check if item has order history
        order_count = (
            db.execute(
                select(func.count(OrderItem.id)).where(OrderItem.menu_item_id == item_id)
            ).scalar()
            or 0
        )

        if order_count > 0:
            # Has transaction history: do not delete, deactivate instead!
            item.is_available = False
            db.commit()
            return {
                "id": item.id,
                "name": item.name,
                "action": "deactivated",
                "message": f"'{item.name}' has {order_count} historical order record(s). It has been deactivated to preserve transaction history.",
            }
        else:
            # No transaction history: safe to delete permanently
            name = item.name
            db.delete(item)
            db.commit()
            return {
                "id": item_id,
                "name": name,
                "action": "deleted",
                "message": f"'{name}' has been permanently deleted from the menu.",
            }


menu_service = MenuService()

