from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_admin
from app.models.user import User
from app.schemas.menu import (
    MenuCategoryCreate,
    MenuCategoryResponse,
    MenuItemCreate,
    MenuItemUpdate,
    MenuItemResponse,
    MenuItemDeleteResponse,
)
from app.services.menu_service import menu_service

router = APIRouter(prefix="/menu", tags=["Menu Management"])


@router.get("/categories", response_model=List[MenuCategoryResponse])
def list_menu_categories(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[MenuCategoryResponse]:
    """List all food menu categories (auto-seeds defaults if empty)."""
    return menu_service.list_categories(db, active_only=active_only)


@router.post("/categories", response_model=MenuCategoryResponse, status_code=status.HTTP_201_CREATED)
def create_menu_category(
    category_in: MenuCategoryCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuCategoryResponse:
    """Create a new food menu category."""
    return menu_service.create_category(db, category_in)


@router.get("/items", response_model=List[MenuItemResponse])
def list_menu_items(
    category_id: Optional[int] = None,
    available_only: Optional[bool] = None,
    search: Optional[str] = Query(None, description="Search by name, description, or category"),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[MenuItemResponse]:
    """List food menu items with optional category and search filters."""
    rows = menu_service.list_items(
        db,
        category_id=category_id,
        available_only=available_only,
        search=search,
    )
    return [
        MenuItemResponse(
            id=item.id,
            category_id=item.category_id,
            category_name=cat_name,
            name=item.name,
            description=item.description,
            current_price=item.current_price,
            is_available=item.is_available,
            has_orders=has_orders,
            created_at=item.created_at,
            updated_at=item.updated_at,
        )
        for item, cat_name, has_orders in rows
    ]


@router.post("/items", response_model=MenuItemResponse, status_code=status.HTTP_201_CREATED)
def create_menu_item(
    item_in: MenuItemCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuItemResponse:
    """Add a new food item to the menu catalog."""
    item, cat_name, has_orders = menu_service.create_item(db, item_in)
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        current_price=item.current_price,
        is_available=item.is_available,
        has_orders=has_orders,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.get("/items/{item_id}", response_model=MenuItemResponse)
def get_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuItemResponse:
    """Retrieve details for a single menu item."""
    res = menu_service.get_item(db, item_id)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Menu item with id {item_id} not found",
        )
    item, cat_name, has_orders = res
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        current_price=item.current_price,
        is_available=item.is_available,
        has_orders=has_orders,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.put("/items/{item_id}", response_model=MenuItemResponse)
def update_menu_item(
    item_id: int,
    item_in: MenuItemUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuItemResponse:
    """Edit menu item details or price."""
    res = menu_service.update_item(db, item_id, item_in)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Menu item with id {item_id} not found",
        )
    item, cat_name, has_orders = res
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        current_price=item.current_price,
        is_available=item.is_available,
        has_orders=has_orders,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.patch("/items/{item_id}/toggle-availability", response_model=MenuItemResponse)
def toggle_menu_item_availability(
    item_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuItemResponse:
    """Quickly toggle active/inactive availability status of an item."""
    res = menu_service.toggle_availability(db, item_id)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Menu item with id {item_id} not found",
        )
    item, cat_name, has_orders = res
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        current_price=item.current_price,
        is_available=item.is_available,
        has_orders=has_orders,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.delete("/items/{item_id}", response_model=MenuItemDeleteResponse)
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> MenuItemDeleteResponse:
    """
    Deletes menu item only when it has NO transaction history.
    Otherwise deactivates it to protect historical billing records.
    """
    res = menu_service.delete_or_deactivate_item(db, item_id)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Menu item with id {item_id} not found",
        )
    return MenuItemDeleteResponse(**res)
