"""Add origin_port, status, and departure_time columns to vessels table.

Revision ID: 0006_vessel_voyage_times
Revises: 0005_cargo_slot_consistency
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0006_vessel_voyage_times"
down_revision: Union[str, None] = "0005_cargo_slot_consistency"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("vessels", sa.Column("origin_port", sa.String(length=255), nullable=True))
    op.add_column(
        "vessels",
        sa.Column("status", sa.String(length=30), server_default="underway", nullable=True),
    )
    op.add_column(
        "vessels",
        sa.Column("departure_time", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("vessels", "departure_time")
    op.drop_column("vessels", "status")
    op.drop_column("vessels", "origin_port")
