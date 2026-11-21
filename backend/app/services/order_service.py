from decimal import Decimal
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select, func
from app.models.stay import Stay
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.schemas.order import OrderCreate
from app.services.billing_service import billing_service


class OrderService:
    @staticmethod
    def recalculate_stay_totals(db: Session, stay: Stay) -> Decimal:
        """
        Delegates stay running ledger recalculation to BillingService.
        Returns the active food total.
        """
        billing_service.recalculate_stay_totals(db, stay)
        return stay.food_total

    @staticmethod
    def create_order(db: Session, order_in: OrderCreate) -> Order:
        """
        Creates a new order against an active stay.
        Preserves snapshot prices and updates the stay's running bill ledger.
        """
        stay = db.get(Stay, order_in.stay_id)
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {order_in.stay_id} not found",
            )
        if stay.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot add food orders to stay in '{stay.status}' status. Only active stays accept orders.",
            )

        # Generate sequential order number for this stay
        order_count = (
            db.execute(
                select(func.count(Order.id)).where(Order.stay_id == stay.id)
            ).scalar()
            or 0
        )
        order_number = f"ORD-{stay.id}-{order_count + 1:02d}"

        order = Order(
            stay_id=stay.id,
            order_number=order_number,
            status="active",
            notes=order_in.notes.strip() if order_in.notes else None,
        )
        db.add(order)
        db.flush()

        for item_in in order_in.items:
            if item_in.menu_item_id is not None:
                menu_item = db.get(MenuItem, item_in.menu_item_id)
                if not menu_item:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail=f"Menu item with id {item_in.menu_item_id} not found",
                    )
                # Snapshot price from database catalog
                name_snapshot = item_in.item_name or menu_item.name
                unit_price_snapshot = (
                    item_in.unit_price if item_in.unit_price is not None else menu_item.current_price
                )
                menu_item_id = menu_item.id
            else:
                # Custom charge or custom item
                if not item_in.item_name or not item_in.item_name.strip():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Item name is required for custom orders",
                    )
                if item_in.unit_price is None or item_in.unit_price < Decimal("0.00"):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Valid unit price is required for custom orders",
                    )
                name_snapshot = item_in.item_name.strip()
                unit_price_snapshot = item_in.unit_price
                menu_item_id = None

            line_total = unit_price_snapshot * item_in.quantity

            order_item = OrderItem(
                order_id=order.id,
                menu_item_id=menu_item_id,
                item_name_snapshot=name_snapshot,
                unit_price_snapshot=unit_price_snapshot,
                quantity=item_in.quantity,
                line_total=line_total,
                status="active",
            )
            db.add(order_item)

        db.flush()

        # Recalculate stay's running bill total
        OrderService.recalculate_stay_totals(db, stay)

        db.commit()
        db.refresh(order)
        return order

    @staticmethod
    def cancel_order_item(
        db: Session,
        item_id: int,
        cancellation_reason: str,
    ) -> OrderItem:
        """
        Cancels an order item with a mandatory reason.
        Never permanently deletes the record.
        Cancelled items do not contribute to the stay's running total.
        """
        if not cancellation_reason or not cancellation_reason.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A mandatory cancellation reason must be provided",
            )

        order_item = db.get(OrderItem, item_id)
        if not order_item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order item with id {item_id} not found",
            )

        if order_item.status == "cancelled":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order item is already cancelled",
            )

        order = db.get(Order, order_item.order_id)
        stay = db.get(Stay, order.stay_id) if order else None
        if not stay or stay.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot modify orders for a closed or cancelled stay",
            )

        order_item.status = "cancelled"
        order_item.cancellation_reason = cancellation_reason.strip()
        db.flush()

        # Check if all items in the order are now cancelled
        active_items_count = (
            db.execute(
                select(func.count(OrderItem.id)).where(
                    OrderItem.order_id == order.id,
                    OrderItem.status == "active",
                )
            ).scalar()
            or 0
        )
        if active_items_count == 0:
            order.status = "cancelled"

        # Recalculate stay totals (excludes this cancelled item)
        OrderService.recalculate_stay_totals(db, stay)

        db.commit()
        db.refresh(order_item)
        return order_item

    @staticmethod
    def list_orders_for_stay(db: Session, stay_id: Optional[int] = None) -> List[Order]:
        """Lists orders with their items, ordered by creation date."""
        stmt = select(Order).options(joinedload(Order.items))
        if stay_id:
            stmt = stmt.where(Order.stay_id == stay_id)
        stmt = stmt.order_by(Order.created_at.desc())
        return db.execute(stmt).unique().scalars().all()

    @staticmethod
    def get_order(db: Session, order_id: int) -> Optional[Order]:
        stmt = (
            select(Order)
            .options(joinedload(Order.items))
            .where(Order.id == order_id)
        )
        return db.execute(stmt).unique().scalar_one_or_none()


order_service = OrderService()

