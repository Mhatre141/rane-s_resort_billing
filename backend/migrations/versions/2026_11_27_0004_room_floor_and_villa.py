"""Add floor, room_type, configuration to rooms and migrate to floor-wise layout

Revision ID: 0004_room_floor_and_villa
Revises: 0003_add_original_payment_id
Create Date: 2026-11-27 20:10:00.000000

"""
from datetime import datetime, timezone
from decimal import Decimal
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0004_room_floor_and_villa'
down_revision: Union[str, None] = '0003_add_original_payment_id'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TARGET_ROOMS = [
    ("101", 1, "Room", None, Decimal("3500.00"), "1st Floor Deluxe Room"),
    ("102", 1, "Room", None, Decimal("3500.00"), "1st Floor Deluxe Room"),
    ("103", 1, "Room", None, Decimal("4500.00"), "1st Floor Family Room"),
    ("201", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("202", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("203", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("204", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("205", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("206", 2, "Room", None, Decimal("3500.00"), "2nd Floor Deluxe Room"),
    ("301", 3, "Villa", "4 BHK", Decimal("12000.00"), "4 BHK Villa (3rd Floor)"),
]


def upgrade() -> None:
    op.add_column('rooms', sa.Column('floor', sa.Integer(), server_default='1', nullable=False))
    op.add_column('rooms', sa.Column('room_type', sa.String(length=50), server_default='Room', nullable=False))
    op.add_column('rooms', sa.Column('configuration', sa.String(length=100), nullable=True))

    conn = op.get_bind()
    now = datetime.now(timezone.utc)
    target_numbers = [r[0] for r in TARGET_ROOMS]

    # Disable obsolete rooms (e.g., 104, 105, 106) without deleting historical stays or invoices
    conn.execute(
        sa.text(
            "UPDATE rooms SET is_active = :inactive, updated_at = :now "
            "WHERE room_number NOT IN :target_numbers"
        ).bindparams(sa.bindparam("target_numbers", expanding=True)),
        {"inactive": False, "now": now, "target_numbers": target_numbers},
    )

    # Update existing target rooms or insert missing ones without duplicating
    for room_number, floor, room_type, configuration, price, notes in TARGET_ROOMS:
        existing = conn.execute(
            sa.text("SELECT id FROM rooms WHERE room_number = :room_number"),
            {"room_number": room_number},
        ).fetchone()

        if existing:
            conn.execute(
                sa.text(
                    "UPDATE rooms SET floor = :floor, room_type = :room_type, "
                    "configuration = :configuration, is_active = :active, updated_at = :now "
                    "WHERE id = :id"
                ),
                {
                    "floor": floor,
                    "room_type": room_type,
                    "configuration": configuration,
                    "active": True,
                    "now": now,
                    "id": existing[0],
                },
            )
        else:
            conn.execute(
                sa.text(
                    "INSERT INTO rooms "
                    "(room_number, floor, room_type, configuration, default_package_price, is_active, notes, created_at, updated_at) "
                    "VALUES (:room_number, :floor, :room_type, :configuration, :price, :active, :notes, :now, :now)"
                ),
                {
                    "room_number": room_number,
                    "floor": floor,
                    "room_type": room_type,
                    "configuration": configuration,
                    "price": price,
                    "active": True,
                    "notes": notes,
                    "now": now,
                },
            )


def downgrade() -> None:
    op.drop_column('rooms', 'configuration')
    op.drop_column('rooms', 'room_type')
    op.drop_column('rooms', 'floor')

