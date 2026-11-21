"""Add original_payment_id to payments table

Revision ID: 0003_add_original_payment_id
Revises: 0002_add_invoice_storage_columns
Create Date: 2026-11-21 10:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0003_add_original_payment_id'
down_revision: Union[str, None] = '0002_add_invoice_storage_columns'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('payments', sa.Column('original_payment_id', sa.Integer(), nullable=True))
    op.create_foreign_key(
        'fk_payments_original_payment_id',
        'payments', 'payments',
        ['original_payment_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint('fk_payments_original_payment_id', 'payments', type_='foreignkey')
    op.drop_column('payments', 'original_payment_id')

