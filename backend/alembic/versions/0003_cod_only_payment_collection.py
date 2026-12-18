"""Add collected_at and collected_by_admin_id to payments for COD collection tracking

Revision ID: 0003_cod_only_payment_collection
Revises: 0002_admin_business_suite
Create Date: 2026-12-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0003_cod_only_payment_collection"
down_revision: Union[str, None] = "0002_admin_business_suite"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("payments", sa.Column("collected_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("payments", sa.Column("collected_by_admin_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_payments_collected_by_admin_id",
        "payments",
        "admin_users",
        ["collected_by_admin_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_payments_collected_by_admin_id", "payments", type_="foreignkey")
    op.drop_column("payments", "collected_by_admin_id")
    op.drop_column("payments", "collected_at")
