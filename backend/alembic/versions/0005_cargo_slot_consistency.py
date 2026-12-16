"""Enforce 1-to-quantity cargo slot consistency and clean legacy demo mismatches.

Revision ID: 0005_cargo_slot_consistency
Revises: 0004_cargo_slots
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0005_cargo_slot_consistency"
down_revision: Union[str, None] = "0004_cargo_slots"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add container_type column to cargo table so cargo inputs explicitly carry class.
    op.add_column(
        "cargo",
        sa.Column(
            "container_type",
            sa.String(length=30),
            server_default="standard",
            nullable=False,
        ),
    )
    op.execute(
        """
        UPDATE cargo
        SET container_type = CASE
            WHEN lower(coalesce(type, '') || ' ' || coalesce(description, '')) ~ '(pharma|frozen|cold|fresh|reefer)'
                THEN 'refrigerated'
            WHEN lower(coalesce(type, '') || ' ' || coalesce(description, '')) ~ '(hazard|lithium|chemical|solvent|un1|un3)'
                THEN 'hazardous'
            ELSE 'standard'
        END
        """
    )
    op.create_check_constraint(
        "ck_cargo_container_type",
        "cargo",
        "container_type IN ('standard', 'refrigerated', 'hazardous')",
    )

    # 2. Clean up any legacy bloated template cargo rows (CFST/CFRE/CFHA...) and invalid links.
    op.execute(
        """
        UPDATE cargo_slots cs
        SET status = 'empty', cargo_id = NULL, container_type = NULL, loaded_at = NULL
        WHERE cs.cargo_id IN (
            SELECT id FROM cargo WHERE container_id ~ '^CF(ST|RE|HA)[0-9]+'
        )
        """
    )
    op.execute(
        """
        DELETE FROM cargo
        WHERE container_id ~ '^CF(ST|RE|HA)[0-9]+'
        """
    )

    # Clear any cross-vessel links or loaded slots missing a cargo record.
    op.execute(
        """
        UPDATE cargo_slots cs
        SET status = 'empty', cargo_id = NULL, container_type = NULL, loaded_at = NULL
        WHERE cs.cargo_id IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM cargo c
              WHERE c.id = cs.cargo_id AND c.vessel_id = cs.vessel_id
          )
        """
    )
    op.execute(
        """
        UPDATE cargo_slots
        SET status = 'empty', cargo_id = NULL, container_type = NULL, loaded_at = NULL
        WHERE (status = 'loaded' AND (cargo_id IS NULL OR container_type IS NULL OR loaded_at IS NULL))
           OR (status = 'empty' AND (cargo_id IS NOT NULL OR container_type IS NOT NULL OR loaded_at IS NOT NULL))
        """
    )

    # Trim excess duplicate slot assignments beyond each cargo record's quantity.
    op.execute(
        """
        WITH ranked AS (
            SELECT
                cs.id,
                c.quantity,
                row_number() OVER (
                    PARTITION BY cs.cargo_id
                    ORDER BY cs.tier ASC, cs.bay ASC, cs.row ASC, cs.id ASC
                ) AS rn
            FROM cargo_slots cs
            JOIN cargo c ON c.id = cs.cargo_id
            WHERE cs.status = 'loaded'
        )
        UPDATE cargo_slots
        SET status = 'empty', cargo_id = NULL, container_type = NULL, loaded_at = NULL
        WHERE id IN (
            SELECT id FROM ranked WHERE rn > quantity
        )
        """
    )

    # 3. Enforce strict state consistency on cargo_slots rows.
    op.create_check_constraint(
        "ck_cargo_slots_state_consistency",
        "cargo_slots",
        "(status = 'empty' AND cargo_id IS NULL AND container_type IS NULL AND loaded_at IS NULL) "
        "OR (status = 'loaded' AND cargo_id IS NOT NULL AND container_type IS NOT NULL AND loaded_at IS NOT NULL)",
    )

    # 4. Enforce cross-vessel integrity & prevent duplicate slot assignment beyond cargo.quantity at DB level.
    op.execute(
        """
        CREATE OR REPLACE FUNCTION enforce_cargo_slot_consistency()
        RETURNS TRIGGER AS $$
        DECLARE
            target_vessel_id UUID;
            target_quantity INTEGER;
            target_status VARCHAR(50);
            assigned_count INTEGER;
        BEGIN
            IF NEW.status = 'loaded' THEN
                SELECT vessel_id, quantity, status
                INTO target_vessel_id, target_quantity, target_status
                FROM cargo
                WHERE id = NEW.cargo_id;

                IF target_vessel_id IS NULL THEN
                    RAISE EXCEPTION 'Cargo record % does not exist', NEW.cargo_id;
                END IF;

                IF target_vessel_id <> NEW.vessel_id THEN
                    RAISE EXCEPTION 'Cross-vessel assignment forbidden: cargo % belongs to vessel %, not %',
                        NEW.cargo_id, target_vessel_id, NEW.vessel_id;
                END IF;

                IF target_status = 'unloaded' THEN
                    RAISE EXCEPTION 'Cannot assign unloaded cargo % to slot', NEW.cargo_id;
                END IF;

                SELECT COUNT(*)
                INTO assigned_count
                FROM cargo_slots
                WHERE cargo_id = NEW.cargo_id
                  AND status = 'loaded'
                  AND id IS DISTINCT FROM NEW.id;

                IF assigned_count + 1 > target_quantity THEN
                    RAISE EXCEPTION 'Duplicate slot assignment blocked: cargo % already assigned %/% slot(s)',
                        NEW.cargo_id, assigned_count, target_quantity;
                END IF;
            END IF;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_cargo_slots_consistency
        BEFORE INSERT OR UPDATE ON cargo_slots
        FOR EACH ROW
        EXECUTE FUNCTION enforce_cargo_slot_consistency();
        """
    )

    # Clear slots cleanly before deleting a cargo row so check constraint stays satisfied.
    op.execute(
        """
        CREATE OR REPLACE FUNCTION clear_slots_before_cargo_delete()
        RETURNS TRIGGER AS $$
        BEGIN
            UPDATE cargo_slots
            SET status = 'empty', cargo_id = NULL, container_type = NULL, loaded_at = NULL
            WHERE cargo_id = OLD.id;
            RETURN OLD;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_cargo_before_delete
        BEFORE DELETE ON cargo
        FOR EACH ROW
        EXECUTE FUNCTION clear_slots_before_cargo_delete();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_cargo_before_delete ON cargo;")
    op.execute("DROP FUNCTION IF EXISTS clear_slots_before_cargo_delete();")
    op.execute("DROP TRIGGER IF EXISTS trg_cargo_slots_consistency ON cargo_slots;")
    op.execute("DROP FUNCTION IF EXISTS enforce_cargo_slot_consistency();")
    op.drop_constraint("ck_cargo_slots_state_consistency", "cargo_slots", type_="check")
    op.drop_constraint("ck_cargo_container_type", "cargo", type_="check")
    op.drop_column("cargo", "container_type")
