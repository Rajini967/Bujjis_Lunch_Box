"""Add admin business suite tables and extended operational columns

Revision ID: 0002_admin_business_suite
Revises: 0001_initial_schema
Create Date: 2026-12-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_admin_business_suite"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "delivery_areas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False, unique=True),
        sa.Column("postal_codes", sa.String(length=300), nullable=False, server_default=""),
        sa.Column("delivery_fee", sa.Numeric(10, 2), nullable=False, server_default="30.00"),
        sa.Column("min_order_amount", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("estimated_time", sa.String(length=60), nullable=False, server_default="35-45 mins"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_delivery_areas_is_active", "delivery_areas", ["is_active"])

    op.create_table(
        "ingredients",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("unit", sa.String(length=30), nullable=False, server_default="kg"),
        sa.Column("current_stock", sa.Numeric(12, 2), nullable=False, server_default="0.00"),
        sa.Column("min_stock_threshold", sa.Numeric(12, 2), nullable=False, server_default="5.00"),
        sa.Column("unit_cost", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("supplier_name", sa.String(length=140), nullable=False, server_default=""),
        sa.Column("supplier_phone", sa.String(length=30), nullable=False, server_default=""),
        sa.Column("supplier_notes", sa.Text(), nullable=False, server_default=""),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_ingredients_name", "ingredients", ["name"], unique=True)

    op.create_table(
        "stock_movements",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ingredient_id", sa.Integer(), sa.ForeignKey("ingredients.id", ondelete="CASCADE"), nullable=False),
        sa.Column("movement_type", sa.String(length=20), nullable=False),
        sa.Column("quantity_change", sa.Numeric(12, 2), nullable=False),
        sa.Column("unit_cost", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("total_cost", sa.Numeric(12, 2), nullable=False, server_default="0.00"),
        sa.Column("reference_note", sa.String(length=255), nullable=False, server_default=""),
        sa.Column("admin_id", sa.Integer(), sa.ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_stock_movements_ingredient_id", "stock_movements", ["ingredient_id"])
    op.create_index("ix_stock_movements_created_at", "stock_movements", ["created_at"])

    op.create_table(
        "coupons",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("code", sa.String(length=40), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False, server_default=""),
        sa.Column("discount_type", sa.String(length=20), nullable=False, server_default="percentage"),
        sa.Column("discount_value", sa.Numeric(10, 2), nullable=False),
        sa.Column("min_order_amount", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
        sa.Column("max_discount_amount", sa.Numeric(10, 2), nullable=True),
        sa.Column("valid_from", sa.Date(), nullable=False),
        sa.Column("valid_until", sa.Date(), nullable=False),
        sa.Column("usage_limit", sa.Integer(), nullable=True),
        sa.Column("times_used", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_coupons_code", "coupons", ["code"], unique=True)
    op.create_index("ix_coupons_valid_until", "coupons", ["valid_until"])

    op.create_table(
        "expenses",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("expense_date", sa.Date(), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("vendor_name", sa.String(length=140), nullable=False, server_default=""),
        sa.Column("notes", sa.Text(), nullable=False, server_default=""),
        sa.Column("admin_id", sa.Integer(), sa.ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_expenses_expense_date", "expenses", ["expense_date"])
    op.create_index("ix_expenses_category", "expenses", ["category"])

    op.create_table(
        "admin_audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("admin_id", sa.Integer(), sa.ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("admin_email", sa.String(length=180), nullable=False, server_default=""),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("entity_type", sa.String(length=60), nullable=False),
        sa.Column("entity_id", sa.String(length=60), nullable=False, server_default=""),
        sa.Column("details", sa.JSON(), nullable=False, server_default=sa.text("'{}'")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_admin_audit_logs_created_at", "admin_audit_logs", ["created_at"])

    # Extend existing tables cleanly
    op.add_column("daily_menus", sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.text("true")))
    op.create_index("ix_daily_menus_is_published", "daily_menus", ["is_published"])

    op.add_column("orders", sa.Column("coupon_id", sa.Integer(), nullable=True))
    op.add_column("orders", sa.Column("coupon_code", sa.String(length=40), nullable=False, server_default=""))
    op.add_column("orders", sa.Column("discount_amount", sa.Numeric(10, 2), nullable=False, server_default="0.00"))
    op.add_column("orders", sa.Column("delivery_area", sa.String(length=120), nullable=False, server_default=""))
    op.add_column("orders", sa.Column("assigned_delivery_person", sa.String(length=120), nullable=False, server_default=""))
    op.create_foreign_key("fk_orders_coupon_id", "orders", "coupons", ["coupon_id"], ["id"], ondelete="SET NULL")

    op.add_column("subscriptions", sa.Column("skipped_dates", sa.JSON(), nullable=False, server_default=sa.text("'[]'")))
    op.add_column("subscriptions", sa.Column("paused_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("subscriptions", sa.Column("renewal_reminded", sa.Boolean(), nullable=False, server_default=sa.text("false")))

    op.add_column("catering_requests", sa.Column("advance_amount", sa.Numeric(12, 2), nullable=False, server_default="0.00"))
    op.add_column("catering_requests", sa.Column("advance_paid", sa.Numeric(12, 2), nullable=False, server_default="0.00"))
    op.add_column("catering_requests", sa.Column("remaining_amount", sa.Numeric(12, 2), nullable=False, server_default="0.00"))
    op.add_column("catering_requests", sa.Column("payment_status", sa.String(length=30), nullable=False, server_default="pending"))
    op.create_index("ix_catering_requests_payment_status", "catering_requests", ["payment_status"])

    op.add_column("delivery_tracking", sa.Column("delivery_person", sa.String(length=120), nullable=False, server_default=""))
    op.add_column("delivery_tracking", sa.Column("delivery_area", sa.String(length=120), nullable=False, server_default=""))
    op.add_column("delivery_tracking", sa.Column("failure_reason", sa.String(length=255), nullable=False, server_default=""))


def downgrade() -> None:
    op.drop_column("delivery_tracking", "failure_reason")
    op.drop_column("delivery_tracking", "delivery_area")
    op.drop_column("delivery_tracking", "delivery_person")

    op.drop_index("ix_catering_requests_payment_status", table_name="catering_requests")
    op.drop_column("catering_requests", "payment_status")
    op.drop_column("catering_requests", "remaining_amount")
    op.drop_column("catering_requests", "advance_paid")
    op.drop_column("catering_requests", "advance_amount")

    op.drop_column("subscriptions", "renewal_reminded")
    op.drop_column("subscriptions", "paused_at")
    op.drop_column("subscriptions", "skipped_dates")

    op.drop_constraint("fk_orders_coupon_id", "orders", type_="foreignkey")
    op.drop_column("orders", "assigned_delivery_person")
    op.drop_column("orders", "delivery_area")
    op.drop_column("orders", "discount_amount")
    op.drop_column("orders", "coupon_code")
    op.drop_column("orders", "coupon_id")

    op.drop_index("ix_daily_menus_is_published", table_name="daily_menus")
    op.drop_column("daily_menus", "is_published")

    op.drop_table("admin_audit_logs")
    op.drop_table("expenses")
    op.drop_table("coupons")
    op.drop_table("stock_movements")
    op.drop_table("ingredients")
    op.drop_table("delivery_areas")
