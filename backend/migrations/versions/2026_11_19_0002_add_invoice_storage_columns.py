"""Add invoice_pdf_url and invoice_storage_key to stays

Revision ID: 0002_add_invoice_storage_columns
Revises: 0001_initial_schema
Create Date: 2026-11-19 19:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0002_add_invoice_storage_columns'
down_revision: Union[str, None] = '0001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('stays', sa.Column('invoice_pdf_url', sa.String(length=500), nullable=True))
    op.add_column('stays', sa.Column('invoice_storage_key', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('stays', 'invoice_storage_key')
    op.drop_column('stays', 'invoice_pdf_url')

