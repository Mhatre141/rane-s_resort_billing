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


DEFAULT_ROOMS_CONFIG = [
    # 1st Floor
    ("101", 1, "Room", None, Decimal("3500.00"), "1st Floor Deluxe Room"),
    ("102", 1, "Room", None, Decimal("3500.00"), "1st Floor Deluxe Room"),
    ("103", 1, "Room", None, Decimal("4500.00"), "1st Floor Family Room"),
    # 2nd Floor
    ("201", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("202", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("203", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("204", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("205", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("206", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    # 3rd Floor
    ("301", 3, "Villa", "4 BHK", Decimal("12000.00"), "4 BHK Villa (3rd Floor)"),
]


def _ensure_default_rooms(db: Session):
    """Idempotently ensure all configured floor-wise rooms exist without duplicating records."""
    existing_numbers = set(db.execute(select(Room.room_number)).scalars().all())
    added = False
    for r_num, floor, room_type, configuration, price, desc in DEFAULT_ROOMS_CONFIG:
        if r_num not in existing_numbers:
            db.add(
                Room(
                    room_number=r_num,
                    floor=floor,
                    room_type=room_type,
                    configuration=configuration,
                    default_package_price=price,
                    notes=desc,
                    is_active=True,
                )
            )
            added = True
    if added:
        db.commit()


@router.get("", response_model=List[RoomResponse])
def list_rooms(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> List[RoomResponse]:
    """List all registered resort rooms/villas ordered by floor, including active stay status."""
    _ensure_default_rooms(db)

    stmt = select(Room)
    if active_only:
        stmt = stmt.where(Room.is_active == True)
    stmt = stmt.order_by(Room.floor.asc(), Room.room_number.asc())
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
            floor=r.floor,
            room_type=r.room_type,
            configuration=r.configuration,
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
    """Retrieve details for a specific resort room or villa."""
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
        floor=room.floor,
        room_type=room.room_type,
        configuration=room.configuration,
        default_package_price=room.default_package_price,
        is_active=room.is_active,
        notes=room.notes,
        has_active_stay=active_stay is not None,
        active_stay_id=active_stay,
        created_at=room.created_at,
        updated_at=room.updated_at,
    )
