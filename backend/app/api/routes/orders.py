from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_admin
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderItemCancelRequest,
    OrderItemResponse,
)
from app.services.order_service import order_service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("", response_model=List[OrderResponse])
def list_orders(
    stay_id: Optional[int] = Query(None, description="Filter orders by Stay ID"),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[OrderResponse]:
    """List orders for an active or historical stay with line items."""
    return order_service.list_orders_for_stay(db, stay_id=stay_id)


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_in: OrderCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> OrderResponse:
    """Create a new food order for an active stay with snapshot prices."""
    return order_service.create_order(db, order_in=order_in)


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> OrderResponse:
    """Retrieve details and line items for a specific order."""
    order = order_service.get_order(db, order_id=order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with id {order_id} not found",
        )
    return order


@router.post("/items/{item_id}/cancel", response_model=OrderItemResponse)
def cancel_order_item(
    item_id: int,
    cancel_in: OrderItemCancelRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> OrderItemResponse:
    """
    Cancel an ordered item with a mandatory cancellation reason.
    Excludes the item from the stay's running bill while keeping the audit trail.
    """
    return order_service.cancel_order_item(
        db,
        item_id=item_id,
        cancellation_reason=cancel_in.cancellation_reason,
    )
