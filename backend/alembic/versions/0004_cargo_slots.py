"""Add cargo_slots table for 3D vessel container bay layout visualization.

Revision ID: 0004_cargo_slots
Revises: 0003_trucks
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0004_cargo_slots"
down_revision: Union[str, None] = "0003_trucks"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "cargo_slots",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("vessel_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("bay", sa.Integer(), nullable=False),
        sa.Column("row", sa.Integer(), nullable=False),
        sa.Column("tier", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="empty", nullable=False),
        sa.Column("cargo_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("container_type", sa.String(length=30), nullable=True),
        sa.Column("loaded_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("bay >= 1", name="ck_cargo_slots_bay_positive"),
        sa.CheckConstraint("row >= 1", name="ck_cargo_slots_row_positive"),
        sa.CheckConstraint("tier >= 1", name="ck_cargo_slots_tier_positive"),
        sa.CheckConstraint("status IN ('empty', 'loaded')", name="ck_cargo_slots_status"),
        sa.CheckConstraint(
            "container_type IS NULL OR container_type IN ('standard', 'refrigerated', 'hazardous')",
            name="ck_cargo_slots_container_type",
        ),
        sa.ForeignKeyConstraint(["cargo_id"], ["cargo.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["vessel_id"], ["vessels.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("vessel_id", "bay", "row", "tier", name="uq_cargo_slots_vessel_position"),
    )
    op.create_index("ix_cargo_slots_vessel_id", "cargo_slots", ["vessel_id"], unique=False)
    op.create_index("ix_cargo_slots_cargo_id", "cargo_slots", ["cargo_id"], unique=False)
    op.create_index("ix_cargo_slots_status", "cargo_slots", ["status"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_cargo_slots_status", table_name="cargo_slots")
    op.drop_index("ix_cargo_slots_cargo_id", table_name="cargo_slots")
    op.drop_index("ix_cargo_slots_vessel_id", table_name="cargo_slots")
    op.drop_table("cargo_slots")
