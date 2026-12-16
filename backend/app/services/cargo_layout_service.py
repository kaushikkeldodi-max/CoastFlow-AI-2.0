"""Service for consistent 1-to-quantity cargo-to-slot assignment, layout, and verification."""

from __future__ import annotations

import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Sequence, Tuple

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import Cargo, CargoSlot, Vessel

DEFAULT_BAYS = 6
DEFAULT_ROWS = 4
DEFAULT_TIERS = 3

CONTAINER_TYPES = ("standard", "refrigerated", "hazardous")
LEGACY_TEMPLATE_CONTAINER_RE = re.compile(r"^CF(ST|RE|HA)\d+$")


class CargoSlotConsistencyError(ValueError):
    """Raised when a cargo-to-slot assignment violates ownership or quantity rules."""


class CargoSlotCapacityError(ValueError):
    """Raised when a vessel lacks enough empty cargo slots for requested cargo quantity."""


# Clean demo manifests where `quantity` equals the exact number of container slots occupied.
DEMO_CARGO_MANIFESTS: List[List[Tuple[str, str, int, str, float, str, bool]]] = [
    [
        ("Automotive Components", "Palletized drivetrain & chassis assemblies", 4, "containers", 72000.0, "standard", False),
        ("Textiles & Apparel", "Export cotton bales and garments", 3, "containers", 42600.0, "standard", False),
        ("Pharmaceuticals (Cold Chain)", "Temperature-controlled biologics (2-8 C)", 3, "containers", 28200.0, "refrigerated", True),
        ("Lithium Battery Modules", "UN3480 Class 9 energy storage packs", 2, "containers", 33600.0, "hazardous", True),
    ],
    [
        ("Industrial Machinery", "CNC spare parts and hydraulic valves", 4, "containers", 86400.0, "standard", False),
        ("Consumer Electronics", "Shielded retail hardware cartons", 3, "containers", 35400.0, "standard", True),
        ("Frozen Seafood Export", "Blast-frozen shrimp & coastal catch (-18 C)", 4, "containers", 76800.0, "refrigerated", False),
        ("Marine Lubricants & Solvents", "UN1993 sealed drummed petrochemicals", 2, "containers", 35000.0, "hazardous", False),
    ],
    [
        ("Fresh Produce", "Controlled-atmosphere tropical fruit crates", 3, "containers", 46800.0, "refrigerated", False),
        ("Steel Fasteners & Hardware", "Galvanized construction fasteners", 4, "containers", 92000.0, "standard", False),
        ("Medical Diagnostics", "Cold-chain diagnostic reagent kits", 2, "containers", 18400.0, "refrigerated", True),
        ("Industrial Reagents", "Sealed Class 8 corrosive chemicals", 1, "containers", 19800.0, "hazardous", True),
    ],
]


def infer_container_type(
    cargo_type: str,
    description: str | None = None,
    explicit_type: str | None = None,
) -> str:
    """Resolve container class from explicit selection or cargo metadata."""
    if explicit_type in CONTAINER_TYPES:
        return explicit_type
    text = f"{cargo_type or ''} {description or ''}".lower()
    if any(token in text for token in ("pharma", "frozen", "cold", "fresh", "reefer", "chilled", "dairy")):
        return "refrigerated"
    if any(token in text for token in ("hazard", "lithium", "chemical", "solvent", "corrosive", "flammable", "un1", "un3")):
        return "hazardous"
    return "standard"


def is_legacy_demo_cargo(cargo: Cargo) -> bool:
    return bool(cargo.container_id and LEGACY_TEMPLATE_CONTAINER_RE.match(cargo.container_id))


async def ensure_empty_slot_grid(
    session: AsyncSession,
    vessel: Vessel,
    bays: int = DEFAULT_BAYS,
    rows: int = DEFAULT_ROWS,
    tiers: int = DEFAULT_TIERS,
) -> int:
    """Create the vessel's bay/row/tier slot grid (all empty) if none exists yet."""
    existing_count = (
        await session.execute(
            select(func.count(CargoSlot.id)).where(CargoSlot.vessel_id == vessel.id)
        )
    ).scalar_one()
    if existing_count > 0:
        return 0

    inserted = 0
    for bay in range(1, bays + 1):
        for row in range(1, rows + 1):
            for tier in range(1, tiers + 1):
                session.add(
                    CargoSlot(
                        vessel_id=vessel.id,
                        bay=bay,
                        row=row,
                        tier=tier,
                        status="empty",
                        cargo_id=None,
                        container_type=None,
                        loaded_at=None,
                    )
                )
                inserted += 1

    await session.flush()
    return inserted


def _clear_slot(slot: CargoSlot) -> None:
    slot.status = "empty"
    slot.cargo_id = None
    slot.container_type = None
    slot.loaded_at = None


def _slot_priority_key(slot: CargoSlot, container_type: str) -> tuple:
    # Bottom-up tier first, then group refrigerated near center bays (2-3) and
    # hazardous near outer edge bays/rows for realistic maritime stowage.
    if container_type == "refrigerated":
        bay_pref = 0 if slot.bay in (2, 3) else 1
    elif container_type == "hazardous":
        bay_pref = 0 if slot.bay in (1, 6) and slot.row in (1, 4) else 1
    else:
        bay_pref = 0
    return (slot.tier, bay_pref, slot.bay, slot.row)


async def assign_slots_for_cargo(
    session: AsyncSession,
    vessel: Vessel,
    cargo: Cargo,
    container_type: str | None = None,
    loaded_at: datetime | None = None,
) -> List[CargoSlot]:
    """Assign strictly `cargo.quantity` empty slots on `vessel` to `cargo`.

    Validates vessel ownership, rejects duplicate/excess slot assignments, and
    raises CargoSlotCapacityError if the vessel has fewer empty slots than required.
    """
    if cargo.vessel_id != vessel.id:
        raise CargoSlotConsistencyError(
            f"Cargo {cargo.id} belongs to vessel {cargo.vessel_id}, not {vessel.id}."
        )
    if cargo.quantity < 1:
        raise CargoSlotConsistencyError("Cargo quantity must be at least 1 to assign slots.")

    await ensure_empty_slot_grid(session, vessel)
    vessel_slots = list(
        (
            await session.execute(
                select(CargoSlot)
                .where(CargoSlot.vessel_id == vessel.id)
                .order_by(CargoSlot.tier, CargoSlot.bay, CargoSlot.row)
            )
        ).scalars().all()
    )

    existing_assigned = [
        slot for slot in vessel_slots if slot.cargo_id == cargo.id and slot.status == "loaded"
    ]
    if len(existing_assigned) >= cargo.quantity:
        raise CargoSlotConsistencyError(
            f"Duplicate slot assignment prevented: cargo {cargo.id} already occupies "
            f"{len(existing_assigned)}/{cargo.quantity} slot(s)."
        )

    needed = cargo.quantity - len(existing_assigned)
    empty_slots = [slot for slot in vessel_slots if slot.status == "empty"]
    if len(empty_slots) < needed:
        raise CargoSlotCapacityError(
            f"Cannot allocate {needed} slot(s) for '{cargo.type}' on {vessel.name}: "
            f"only {len(empty_slots)} empty slot(s) remain."
        )

    effective_type = infer_container_type(
        cargo.type,
        cargo.description,
        container_type or getattr(cargo, "container_type", None),
    )
    timestamp = loaded_at or datetime.now(timezone.utc)

    loaded_coords = {
        (slot.bay, slot.row, slot.tier)
        for slot in vessel_slots
        if slot.status == "loaded"
    }
    remaining_empty = list(empty_slots)
    assigned: List[CargoSlot] = []

    for _ in range(needed):
        stackable = [
            slot
            for slot in remaining_empty
            if slot.tier == 1 or (slot.bay, slot.row, slot.tier - 1) in loaded_coords
        ]
        pool = stackable if stackable else remaining_empty
        chosen = min(pool, key=lambda slot: _slot_priority_key(slot, effective_type))

        chosen.status = "loaded"
        chosen.cargo_id = cargo.id
        chosen.container_type = effective_type
        chosen.loaded_at = timestamp

        loaded_coords.add((chosen.bay, chosen.row, chosen.tier))
        remaining_empty.remove(chosen)
        assigned.append(chosen)

    await session.flush()
    return assigned


async def reconcile_vessel_cargo_layout(session: AsyncSession, vessel: Vessel) -> bool:
    """Repair any orphaned, cross-vessel, duplicate, or missing slot assignments for a vessel.
    Returns True if any DB mutation occurred so callers can skip unnecessary flushes/commits.
    """
    await ensure_empty_slot_grid(session, vessel)
    dirty = False

    cargo_rows = list(
        (
            await session.execute(
                select(Cargo).where(Cargo.vessel_id == vessel.id).order_by(Cargo.type, Cargo.id)
            )
        ).scalars().all()
    )
    active_cargo_by_id = {
        item.id: item for item in cargo_rows if item.status != "unloaded"
    }

    slots = list(
        (
            await session.execute(
                select(CargoSlot)
                .where(CargoSlot.vessel_id == vessel.id)
                .order_by(CargoSlot.tier, CargoSlot.bay, CargoSlot.row)
            )
        ).scalars().all()
    )

    slots_by_cargo: Dict[object, List[CargoSlot]] = defaultdict(list)
    for slot in slots:
        if slot.status == "empty":
            if slot.cargo_id is not None or slot.container_type is not None or slot.loaded_at is not None:
                _clear_slot(slot)
                dirty = True
            continue

        if slot.cargo_id not in active_cargo_by_id:
            _clear_slot(slot)
            dirty = True
            continue

        slots_by_cargo[slot.cargo_id].append(slot)

    # Guard against impossible legacy over-capacity manifests (e.g. old unvalidated bulk quantities > 72 slots):
    # clear corrupted assignments/rows and re-seed this vessel cleanly so slot parity stays 1:1.
    active_rows = [row for row in cargo_rows if row.status != "unloaded"]
    total_active_qty = sum(int(row.quantity or 0) for row in active_rows)
    if slots and total_active_qty > len(slots):
        for slot in slots:
            if slot.status != "empty" or slot.cargo_id is not None or slot.container_type is not None or slot.loaded_at is not None:
                _clear_slot(slot)
        await session.flush()
        for row in cargo_rows:
            await session.delete(row)
        await session.flush()
        await cleanup_and_seed_vessel_cargo(session, vessel)
        return True

    # Trim duplicate/excess slot assignments beyond cargo.quantity
    for cargo_id, assigned in slots_by_cargo.items():
        cargo_item = active_cargo_by_id[cargo_id]
        if len(assigned) > cargo_item.quantity:
            for excess_slot in assigned[cargo_item.quantity:]:
                _clear_slot(excess_slot)
                dirty = True

    if dirty:
        await session.flush()

    # Fill missing slot assignments if an active cargo item has fewer slots than its quantity
    available_empty = sum(1 for slot in slots if slot.status == "empty")
    for cargo_item in cargo_rows:
        if cargo_item.status == "unloaded":
            continue
        assigned_count = sum(
            1 for slot in slots if slot.status == "loaded" and slot.cargo_id == cargo_item.id
        )
        needed = cargo_item.quantity - assigned_count
        if 0 < needed <= available_empty:
            newly_assigned = await assign_slots_for_cargo(session, vessel, cargo_item)
            available_empty -= len(newly_assigned)
            dirty = True

    if dirty:
        await session.flush()

    return dirty


async def cleanup_and_seed_vessel_cargo(
    session: AsyncSession,
    vessel: Vessel,
    manifest_index: int = 0,
) -> int:
    """Clean legacy demo bloat and ensure realistic 1-to-quantity cargo & slot data."""
    await ensure_empty_slot_grid(session, vessel)

    existing_cargo = list(
        (
            await session.execute(
                select(Cargo).where(Cargo.vessel_id == vessel.id).order_by(Cargo.id)
            )
        ).scalars().all()
    )
    legacy_items = [item for item in existing_cargo if is_legacy_demo_cargo(item)]
    if legacy_items:
        legacy_ids = {item.id for item in legacy_items}
        slots = (
            await session.execute(select(CargoSlot).where(CargoSlot.vessel_id == vessel.id))
        ).scalars().all()
        for slot in slots:
            if slot.cargo_id in legacy_ids:
                _clear_slot(slot)
        await session.flush()
        for item in legacy_items:
            await session.delete(item)
        await session.flush()

    await reconcile_vessel_cargo_layout(session, vessel)

    remaining_cargo = (
        await session.execute(select(func.count(Cargo.id)).where(Cargo.vessel_id == vessel.id))
    ).scalar_one()
    if remaining_cargo > 0:
        return 0

    manifest = DEMO_CARGO_MANIFESTS[manifest_index % len(DEMO_CARGO_MANIFESTS)]
    mmsi_suffix = (vessel.mmsi or "419000")[-4:]
    now = datetime.now(timezone.utc)
    total_assigned = 0

    for idx, (cargo_type, desc, qty, unit, weight, ctype, high_value) in enumerate(manifest, start=1):
        cargo = Cargo(
            vessel_id=vessel.id,
            type=cargo_type,
            description=desc,
            quantity=qty,
            unit=unit,
            weight=weight,
            container_id=f"DEM{mmsi_suffix}{idx:02d}",
            seal_number=f"SL-{mmsi_suffix}-{idx:02d}",
            high_value=high_value,
            container_type=ctype,
            status="loaded",
        )
        session.add(cargo)
        await session.flush()

        assigned = await assign_slots_for_cargo(
            session,
            vessel,
            cargo,
            container_type=ctype,
            loaded_at=now - timedelta(hours=idx * 2, minutes=(idx * 13) % 60),
        )
        total_assigned += len(assigned)

    return total_assigned


def slot_to_dict(slot: CargoSlot) -> dict:
    """Serialize a CargoSlot and its single linked Cargo record."""
    cargo = slot.cargo
    return {
        "id": str(slot.id),
        "vessel_id": str(slot.vessel_id),
        "bay": slot.bay,
        "row": slot.row,
        "tier": slot.tier,
        "status": slot.status,
        "cargo_id": str(slot.cargo_id) if slot.cargo_id else None,
        "container_type": slot.container_type,
        "loaded_at": slot.loaded_at.isoformat() if slot.loaded_at else None,
        "cargo": {
            "id": str(cargo.id),
            "vessel_id": str(cargo.vessel_id),
            "type": cargo.type,
            "description": cargo.description,
            "quantity": cargo.quantity,
            "unit": cargo.unit,
            "weight": cargo.weight,
            "container_id": cargo.container_id,
            "seal_number": cargo.seal_number,
            "high_value": cargo.high_value,
            "container_type": getattr(cargo, "container_type", "standard"),
            "status": cargo.status,
        }
        if cargo is not None
        else None,
    }


def build_cargo_layout_payload(vessel: Vessel, slots: Sequence[CargoSlot]) -> dict:
    """Assemble the GET /api/vessels/{vessel_id}/cargo-layout response payload."""
    sorted_slots = sorted(slots, key=lambda item: (item.bay, item.row, item.tier))
    bays = max((item.bay for item in sorted_slots), default=DEFAULT_BAYS)
    rows = max((item.row for item in sorted_slots), default=DEFAULT_ROWS)
    tiers = max((item.tier for item in sorted_slots), default=DEFAULT_TIERS)

    loaded_slots = [item for item in sorted_slots if item.status == "loaded"]
    by_type = {ctype: 0 for ctype in CONTAINER_TYPES}
    for item in loaded_slots:
        if item.container_type in by_type:
            by_type[item.container_type] += 1

    total = len(sorted_slots)
    loaded_count = len(loaded_slots)
    empty_count = total - loaded_count
    utilization_pct = round((loaded_count / total) * 100.0, 1) if total > 0 else 0.0

    return {
        "vessel": {
            "id": str(vessel.id),
            "mmsi": vessel.mmsi,
            "name": vessel.name,
            "destination_port": vessel.destination_port,
        },
        "dimensions": {
            "bays": bays,
            "rows": rows,
            "tiers": tiers,
        },
        "summary": {
            "total_slots": total,
            "loaded_slots": loaded_count,
            "empty_slots": empty_count,
            "utilization_pct": utilization_pct,
            "by_type": by_type,
        },
        "slots": [slot_to_dict(item) for item in sorted_slots],
    }


def build_cargo_summary_payload(
    vessel: Vessel,
    cargo_rows: Sequence[Cargo],
    slots: Sequence[CargoSlot],
) -> dict:
    """Return vessel-scoped cargo totals by type/quantity cross-checked against cargo_slots."""
    vessel_cargo = [item for item in cargo_rows if item.vessel_id == vessel.id]
    active_cargo = [item for item in vessel_cargo if item.status != "unloaded"]

    slots_by_cargo_id: Dict[object, List[CargoSlot]] = defaultdict(list)
    loaded_slots = []
    cross_vessel_mismatches = 0
    unlinked_loaded_slots = 0

    for slot in slots:
        if slot.vessel_id != vessel.id:
            cross_vessel_mismatches += 1
            continue
        if slot.status == "loaded":
            loaded_slots.append(slot)
            if slot.cargo_id is None:
                unlinked_loaded_slots += 1
            else:
                if slot.cargo is not None and slot.cargo.vessel_id != vessel.id:
                    cross_vessel_mismatches += 1
                slots_by_cargo_id[slot.cargo_id].append(slot)

    discrepancies: List[str] = []
    if cross_vessel_mismatches:
        discrepancies.append(f"{cross_vessel_mismatches} cross-vessel slot assignment(s) detected.")
    if unlinked_loaded_slots:
        discrepancies.append(f"{unlinked_loaded_slots} loaded slot(s) lack a cargo_id reference.")

    duplicate_assignments = 0
    cargo_records = []
    type_buckets: Dict[str, dict] = {}
    container_type_buckets = {
        ctype: {"input_quantity": 0, "assigned_slots": 0} for ctype in CONTAINER_TYPES
    }

    for item in active_cargo:
        assigned = slots_by_cargo_id.get(item.id, [])
        assigned_count = len(assigned)
        matches = assigned_count == item.quantity
        if assigned_count > item.quantity:
            duplicate_assignments += 1
            discrepancies.append(
                f"Cargo '{item.type}' ({item.id}) has {assigned_count} slots but quantity is {item.quantity}."
            )
        elif assigned_count < item.quantity:
            discrepancies.append(
                f"Cargo '{item.type}' ({item.id}) has quantity {item.quantity} but only {assigned_count} assigned slot(s)."
            )

        ctype = infer_container_type(
            item.type,
            item.description,
            getattr(item, "container_type", None),
        )
        container_type_buckets[ctype]["input_quantity"] += item.quantity

        bucket = type_buckets.setdefault(
            item.type,
            {
                "type": item.type,
                "record_count": 0,
                "input_quantity": 0,
                "assigned_slots": 0,
                "quantity_matches_slots": True,
            },
        )
        bucket["record_count"] += 1
        bucket["input_quantity"] += item.quantity
        bucket["assigned_slots"] += assigned_count

        cargo_records.append({
            "cargo_id": str(item.id),
            "vessel_id": str(item.vessel_id),
            "type": item.type,
            "description": item.description,
            "quantity": item.quantity,
            "unit": item.unit,
            "weight": item.weight,
            "container_id": item.container_id,
            "seal_number": item.seal_number,
            "high_value": item.high_value,
            "container_type": ctype,
            "status": item.status,
            "assigned_slots_count": assigned_count,
            "slots_match_quantity": matches,
            "assigned_slots": [
                {
                    "id": str(slot.id),
                    "bay": slot.bay,
                    "row": slot.row,
                    "tier": slot.tier,
                    "status": slot.status,
                    "container_type": slot.container_type,
                    "loaded_at": slot.loaded_at.isoformat() if slot.loaded_at else None,
                }
                for slot in sorted(assigned, key=lambda s: (s.bay, s.row, s.tier))
            ],
        })

    for slot in loaded_slots:
        if slot.container_type in container_type_buckets:
            container_type_buckets[slot.container_type]["assigned_slots"] += 1

    for bucket in type_buckets.values():
        bucket["quantity_matches_slots"] = bucket["input_quantity"] == bucket["assigned_slots"]

    bays = max((item.bay for item in slots), default=DEFAULT_BAYS)
    rows = max((item.row for item in slots), default=DEFAULT_ROWS)
    tiers = max((item.tier for item in slots), default=DEFAULT_TIERS)

    raw_input_quantity = sum(item.quantity for item in active_cargo)
    loaded_slots_count = len(loaded_slots)
    empty_slots_count = sum(1 for slot in slots if slot.vessel_id == vessel.id and slot.status == "empty")
    if raw_input_quantity != loaded_slots_count and not discrepancies:
        discrepancies.append(
            f"Total raw cargo quantity ({raw_input_quantity}) != loaded slots ({loaded_slots_count})."
        )

    return {
        "vessel": {
            "id": str(vessel.id),
            "mmsi": vessel.mmsi,
            "name": vessel.name,
            "destination_port": vessel.destination_port,
        },
        "dimensions": {
            "bays": bays,
            "rows": rows,
            "tiers": tiers,
        },
        "cargo_records": cargo_records,
        "by_cargo_type": sorted(type_buckets.values(), key=lambda row: row["type"].lower()),
        "by_container_type": container_type_buckets,
        "totals": {
            "cargo_record_count": len(active_cargo),
            "raw_input_quantity": raw_input_quantity,
            "loaded_slots_count": loaded_slots_count,
            "empty_slots_count": empty_slots_count,
            "total_slots": len(slots),
        },
        "verification": {
            "is_consistent": len(discrepancies) == 0 and raw_input_quantity == loaded_slots_count,
            "cross_vessel_mismatches": cross_vessel_mismatches,
            "duplicate_assignments": duplicate_assignments,
            "unlinked_loaded_slots": unlinked_loaded_slots,
            "discrepancies": discrepancies,
        },
    }


async def load_vessel_slots(session: AsyncSession, vessel: Vessel) -> List[CargoSlot]:
    """Fetch a vessel's full ordered CargoSlot grid after ensuring consistency."""
    await reconcile_vessel_cargo_layout(session, vessel)
    result = await session.execute(
        select(CargoSlot)
        .options(selectinload(CargoSlot.cargo))
        .where(CargoSlot.vessel_id == vessel.id)
        .order_by(CargoSlot.bay, CargoSlot.row, CargoSlot.tier)
    )
    return list(result.scalars().all())


async def load_vessel_cargo_summary(session: AsyncSession, vessel: Vessel) -> dict:
    """Load vessel-scoped cargo inputs and slots and return the cross-checked summary."""
    slots = await load_vessel_slots(session, vessel)
    cargo_rows = list(
        (
            await session.execute(
                select(Cargo)
                .where(Cargo.vessel_id == vessel.id)
                .order_by(Cargo.type, Cargo.id)
            )
        ).scalars().all()
    )
    return build_cargo_summary_payload(vessel, cargo_rows, slots)
