from decimal import Decimal
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select, func
from app.api.deps import get_db, get_current_admin
from app.models.room import Room
from app.models.stay import Stay
from app.models.guest import Guest
from app.models.user import User
from app.schemas.room import RoomResponse, RoomCreate

router = APIRouter(prefix="/rooms", tags=["Rooms"])


def _seed_default_rooms_if_empty(db: Session):
    count = db.execute(select(func.count(Room.id))).scalar() or 0
    if count == 0:
        default_rooms = [
            ("101", Decimal("3500.00"), "Cottage Deluxe (Ground Floor Sea-Facing)"),
            ("102", Decimal("3500.00"), "Cottage Deluxe (Ground Floor Sea-Facing)"),
            ("103", Decimal("4500.00"), "Family Cottage Suite (Upper Deck Balcony)"),
            ("104", Decimal("4500.00"), "Family Cottage Suite (Upper Deck Balcony)"),
            ("105", Decimal("2800.00"), "Standard Beachside Cottage (Garden View)"),
            ("106", Decimal("2800.00"), "Standard Beachside Cottage (Garden View)"),
        ]
        created_rooms = []
        for r_num, price, desc in default_rooms:
            r = Room(
                room_number=r_num,
                default_package_price=price,
                notes=desc,
                is_active=True,
            )
            db.add(r)
            created_rooms.append(r)
        db.commit()


@router.get("", response_model=List[RoomResponse])
def list_rooms(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[RoomResponse]:
    """List all registered cottage rooms in the resort, including active stay status."""
    _seed_default_rooms_if_empty(db)

    stmt = select(Room)
    if active_only:
        stmt = stmt.where(Room.is_active == True)
    stmt = stmt.order_by(Room.room_number.asc())
    rooms = db.execute(stmt).scalars().all()

    # Query active stays to annotate occupancy
    active_stays_stmt = select(Stay.id, Stay.room_id).where(Stay.status == "active")
    active_stays_map = {row.room_id: row.id for row in db.execute(active_stays_stmt)}

    result = []
    for r in rooms:
        active_stay_id = active_stays_map.get(r.id)
        room_resp = RoomResponse(
            id=r.id,
            room_number=r.room_number,
            default_package_price=r.default_package_price,
            is_active=r.is_active,
            notes=r.notes,
            has_active_stay=active_stay_id is not None,
            active_stay_id=active_stay_id,
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        result.append(room_resp)
    return result


@router.get("/{room_id}", response_model=RoomResponse)
def get_room(
    room_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> RoomResponse:
    """Retrieve details for a specific cottage room."""
    room = db.get(Room, room_id)
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Room with id {room_id} not found",
        )
    active_stay = db.execute(
        select(Stay.id).where(Stay.room_id == room.id, Stay.status == "active")
    ).scalar_one_or_none()

    return RoomResponse(
        id=room.id,
        room_number=room.room_number,
        default_package_price=room.default_package_price,
        is_active=room.is_active,
        notes=room.notes,
        has_active_stay=active_stay is not None,
        active_stay_id=active_stay,
        created_at=room.created_at,
        updated_at=room.updated_at,
    )
