"""Background service for ingesting live AIS data from AISStream.io
with an automatic fallback vessel movement simulator for Mumbai / JNPT.
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import websockets
from sqlalchemy import desc, func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.config import settings
from app.db.database import async_session_maker
from app.db.models import Alert, Vessel, WeatherEvent, make_point
from app.services.geo import (
    advance_along_waypoints,
    bearing_degrees,
    remaining_route_distance_km,
)
from app.services.risk_service import (
    RollingAnomalyDetector,
    alert_cooldown_cutoff,
    risk_reason,
    risk_severity,
    score_weather_risk,
)
from app.services.websocket_manager import vessels_ws_manager

logger = logging.getLogger("coastflow.ais_service")

AISSTREAM_WS_URL = "wss://stream.aisstream.io/v0/stream"

# Bounding box around Mumbai Harbour / JNPT (Nhava Sheva) and Arabian Sea approach
# Format required by AISStream.io: [[lat_min, lon_min], [lat_max, lon_max]]
MUMBAI_JNPT_BOUNDING_BOX = [[18.60, 72.40], [19.25, 73.25]]

PLACEHOLDER_KEYS = {"", "your_aisstream_api_key_here", "changeme"}


def _is_valid_api_key(api_key: str) -> bool:
    return bool(api_key and api_key.strip() not in PLACEHOLDER_KEYS)


def _normalize_heading(raw_heading: Any, cog: Any) -> Optional[float]:
    """Normalize AIS TrueHeading (511 = unavailable) or fallback to COG."""
    for candidate in (raw_heading, cog):
        if candidate is None:
            continue
        try:
            val = float(candidate)
            if 0.0 <= val <= 360.0:
                return round(val, 2)
        except (TypeError, ValueError):
            continue
    return None


def _normalize_speed(raw_speed: Any) -> Optional[float]:
    """Normalize AIS Speed Over Ground (SOG >= 0, 102.3 = unavailable)."""
    if raw_speed is None:
        continue_val = None
    else:
        try:
            val = float(raw_speed)
            continue_val = round(val, 2) if 0.0 <= val < 102.0 else None
        except (TypeError, ValueError):
            continue_val = None
    return continue_val


def parse_ais_position_report(raw_message: str) -> Optional[Dict[str, Any]]:
    """Parse an AISStream.io PositionReport JSON message into a normalized vessel dict."""
    try:
        payload = json.loads(raw_message)
    except json.JSONDecodeError:
        return None

    if payload.get("MessageType") != "PositionReport":
        return None

    meta = payload.get("MetaData") or {}
    report = (payload.get("Message") or {}).get("PositionReport") or {}

    mmsi = meta.get("MMSI") or report.get("UserID")
    lat = report.get("Latitude") if report.get("Latitude") is not None else meta.get("latitude")
    lon = report.get("Longitude") if report.get("Longitude") is not None else meta.get("longitude")

    if mmsi is None or lat is None or lon is None:
        return None

    try:
        lat_f = float(lat)
        lon_f = float(lon)
    except (TypeError, ValueError):
        return None

    # Validate coordinate bounds
    if not (-90.0 <= lat_f <= 90.0 and -180.0 <= lon_f <= 180.0):
        return None

    mmsi_str = str(mmsi).strip()
    raw_name = (meta.get("ShipName") or "").strip()
    name = raw_name if raw_name else f"VESSEL-{mmsi_str}"

    speed = _normalize_speed(report.get("Sog"))
    heading = _normalize_heading(report.get("TrueHeading"), report.get("Cog"))

    return {
        "mmsi": mmsi_str,
        "name": name,
        "lat": round(lat_f, 6),
        "lon": round(lon_f, 6),
        "speed": speed,
        "heading": heading,
        "destination_port": "JNPT / Mumbai",
        "last_updated": datetime.now(timezone.utc),
    }


def _iso_or_none(value: Any) -> Optional[str]:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, str) and value.strip():
        return value
    return None


async def upsert_vessel(vessel_data: Dict[str, Any]) -> None:
    """Upsert vessel position, kinematics, and voyage timestamps into PostgreSQL/PostGIS."""
    now = vessel_data.get("last_updated") or datetime.now(timezone.utc)
    lat = vessel_data["lat"]
    lon = vessel_data["lon"]

    values = {
        "name": vessel_data["name"],
        "mmsi": vessel_data["mmsi"],
        "lat": lat,
        "lon": lon,
        "location": make_point(lon, lat),
        "speed": vessel_data.get("speed"),
        "heading": vessel_data.get("heading"),
        "origin_port": vessel_data.get("origin_port"),
        "destination_port": vessel_data.get("destination_port"),
        "status": vessel_data.get("status") or "underway",
        "departure_time": vessel_data.get("departure_time"),
        "eta": vessel_data.get("eta"),
        "last_updated": now,
    }

    stmt = pg_insert(Vessel).values(**values)
    stmt = stmt.on_conflict_do_update(
        index_elements=[Vessel.mmsi],
        set_={
            "name": stmt.excluded.name,
            "lat": stmt.excluded.lat,
            "lon": stmt.excluded.lon,
            "location": stmt.excluded.location,
            "speed": stmt.excluded.speed,
            "heading": stmt.excluded.heading,
            "origin_port": func.coalesce(stmt.excluded.origin_port, Vessel.origin_port),
            "destination_port": stmt.excluded.destination_port,
            "status": func.coalesce(stmt.excluded.status, Vessel.status),
            "departure_time": func.coalesce(stmt.excluded.departure_time, Vessel.departure_time),
            "eta": func.coalesce(stmt.excluded.eta, Vessel.eta),
            "last_updated": stmt.excluded.last_updated,
        },
    )

    try:
        async with async_session_maker() as session:
            async with session.begin():
                await session.execute(stmt)
    except Exception as exc:
        logger.warning(f"Database upsert skipped for MMSI {vessel_data['mmsi']}: {exc}")


def serialize_vessel_payload(vessel_data: Dict[str, Any]) -> Dict[str, Any]:
    """Serialize a normalized vessel dict to JSON-safe fields for REST and WS responses."""
    timestamp_str = (
        _iso_or_none(vessel_data.get("last_updated"))
        or datetime.now(timezone.utc).isoformat()
    )
    return {
        "mmsi": vessel_data["mmsi"],
        "name": vessel_data["name"],
        "lat": vessel_data["lat"],
        "lon": vessel_data["lon"],
        "speed": vessel_data.get("speed"),
        "heading": vessel_data.get("heading"),
        "origin_port": vessel_data.get("origin_port"),
        "destination_port": vessel_data.get("destination_port"),
        "status": vessel_data.get("status"),
        "departure_time": _iso_or_none(vessel_data.get("departure_time")),
        "eta": _iso_or_none(vessel_data.get("eta")),
        "last_updated": timestamp_str,
    }


async def broadcast_vessel_update(vessel_data: Dict[str, Any], source: str) -> None:
    """Broadcast a normalized vessel update to all /ws/vessels subscribers."""
    message = {
        "type": "vessel_update",
        "source": source,
        "vessel": serialize_vessel_payload(vessel_data),
    }
    await vessels_ws_manager.broadcast(message)


class SimulatedFleet:
    """Fallback simulator moving vessels deterministically along Mumbai / JNPT and outer sea lanes."""

    SIM_TIME_SCALE = 15.0
    ARRIVAL_DWELL_TICKS = 5

    # Closed multi-leg voyage loops per vessel across outer Arabian Sea shipping corridors
    # (NW Tarapur, W Deepwater TSS, SW Tanker SPM, S Konkan/Dabhol) and Mumbai Harbour terminals.
    # Initial legs and route progress are staggered across sectors so ships spread naturally on open water.
    VESSEL_PLANS: List[Dict[str, Any]] = [
        {
            "mmsi": "419001234",
            "name": "MV SAHYADRI EXPRESS",
            "cruise_speed": 13.5,
            "initial_leg_index": 0,
            "initial_fraction": 0.34,
            "legs": [
                {
                    "origin_port": "Tarapur Offshore Sea Lane",
                    "destination_port": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
                    "waypoints": [
                        (19.6500, 72.2500),
                        (19.4200, 72.3400),
                        (19.1600, 72.4600),
                        (18.9400, 72.6400),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9180, 72.9150),
                        (18.9360, 72.9380),
                        (18.9499, 72.9512),
                    ],
                },
                {
                    "origin_port": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
                    "destination_port": "Konkan Outer Sea Lane",
                    "waypoints": [
                        (18.9499, 72.9512),
                        (18.9360, 72.9380),
                        (18.9180, 72.9150),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.7000, 72.7200),
                        (18.4200, 72.6800),
                        (18.1000, 72.6200),
                    ],
                },
                {
                    "origin_port": "Konkan Outer Sea Lane",
                    "destination_port": "Tarapur Offshore Sea Lane",
                    "waypoints": [
                        (18.1000, 72.6200),
                        (18.4500, 72.3200),
                        (19.0500, 72.2000),
                        (19.6500, 72.2500),
                    ],
                },
            ],
        },
        {
            "mmsi": "419002567",
            "name": "MSC NHAVA SHEVA",
            "cruise_speed": 12.8,
            "initial_leg_index": 1,
            "initial_fraction": 0.50,
            "legs": [
                {
                    "origin_port": "Western Arabian Sea Lane",
                    "destination_port": "NSICT / DP World Nhava Sheva",
                    "waypoints": [
                        (18.9200, 71.4000),
                        (18.8800, 71.9500),
                        (18.8500, 72.4800),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9180, 72.9150),
                        (18.9380, 72.9350),
                        (18.9545, 72.9480),
                    ],
                },
                {
                    "origin_port": "NSICT / DP World Nhava Sheva",
                    "destination_port": "Deepwater West TSS",
                    "waypoints": [
                        (18.9545, 72.9480),
                        (18.9380, 72.9350),
                        (18.9180, 72.9150),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.8000, 72.2500),
                        (18.7200, 71.4500),
                    ],
                },
                {
                    "origin_port": "Deepwater West TSS",
                    "destination_port": "BMCT (Bharat Mumbai Container Terminals)",
                    "waypoints": [
                        (18.7200, 71.4500),
                        (18.8000, 72.2500),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9180, 72.9150),
                        (18.9320, 72.9560),
                    ],
                },
                {
                    "origin_port": "BMCT (Bharat Mumbai Container Terminals)",
                    "destination_port": "Western Arabian Sea Lane",
                    "waypoints": [
                        (18.9320, 72.9560),
                        (18.9180, 72.9150),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.8500, 72.4800),
                        (18.8800, 71.9500),
                        (18.9200, 71.4000),
                    ],
                },
            ],
        },
        {
            "mmsi": "419003890",
            "name": "SCI RATNAGIRI",
            "cruise_speed": 15.2,
            "initial_leg_index": 0,
            "initial_fraction": 0.42,
            "legs": [
                {
                    "origin_port": "Dabhol–Ratnagiri Sea Lane",
                    "destination_port": "Mumbai Port (MbPA / Indira Dock)",
                    "waypoints": [
                        (17.9500, 72.6500),
                        (18.3500, 72.6800),
                        (18.6800, 72.7200),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9120, 72.8640),
                        (18.9388, 72.8453),
                    ],
                },
                {
                    "origin_port": "Mumbai Port (MbPA / Indira Dock)",
                    "destination_port": "Dabhol–Ratnagiri Sea Lane",
                    "waypoints": [
                        (18.9388, 72.8453),
                        (18.9120, 72.8640),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.6800, 72.7200),
                        (18.3500, 72.6800),
                        (17.9500, 72.6500),
                    ],
                },
            ],
        },
        {
            "mmsi": "419004112",
            "name": "MT ARABIAN PRIDE",
            "cruise_speed": 11.8,
            "initial_leg_index": 0,
            "initial_fraction": 0.48,
            "legs": [
                {
                    "origin_port": "Arabian Sea Tanker SPM",
                    "destination_port": "Jawahar Dweep Oil Terminal (MbPA)",
                    "waypoints": [
                        (18.4200, 71.7500),
                        (18.6400, 72.2500),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9140, 72.8680),
                        (18.9360, 72.8980),
                        (18.9500, 72.9060),
                    ],
                },
                {
                    "origin_port": "Jawahar Dweep Oil Terminal (MbPA)",
                    "destination_port": "Arabian Sea Tanker SPM",
                    "waypoints": [
                        (18.9500, 72.9060),
                        (18.9360, 72.8980),
                        (18.9140, 72.8680),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.6400, 72.2500),
                        (18.4200, 71.7500),
                    ],
                },
            ],
        },
        {
            "mmsi": "419005445",
            "name": "TUG URAN STAR",
            "cruise_speed": 8.5,
            "initial_leg_index": 0,
            "initial_fraction": 0.35,
            "legs": [
                {
                    "origin_port": "Prongs Outer Pilotage Station",
                    "destination_port": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
                    "waypoints": [
                        (18.7400, 72.6200),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9180, 72.9150),
                        (18.9360, 72.9380),
                        (18.9499, 72.9512),
                    ],
                },
                {
                    "origin_port": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
                    "destination_port": "Mandwa Outer Escort Buoy",
                    "waypoints": [
                        (18.9499, 72.9512),
                        (18.9360, 72.9380),
                        (18.9180, 72.9150),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.7800, 72.6800),
                    ],
                },
                {
                    "origin_port": "Mandwa Outer Escort Buoy",
                    "destination_port": "Mumbai Port (MbPA / Indira Dock)",
                    "waypoints": [
                        (18.7800, 72.6800),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9120, 72.8640),
                        (18.9388, 72.8453),
                    ],
                },
                {
                    "origin_port": "Mumbai Port (MbPA / Indira Dock)",
                    "destination_port": "Prongs Outer Pilotage Station",
                    "waypoints": [
                        (18.9388, 72.8453),
                        (18.9120, 72.8640),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.7400, 72.6200),
                    ],
                },
            ],
        },
        {
            "mmsi": "419006778",
            "name": "MAERSK KONKAN",
            "cruise_speed": 14.0,
            "initial_leg_index": 2,
            "initial_fraction": 0.65,
            "legs": [
                {
                    "origin_port": "Bombay High Outer Approach",
                    "destination_port": "BMCT (Bharat Mumbai Container Terminals)",
                    "waypoints": [
                        (19.4500, 71.6500),
                        (19.1800, 72.0500),
                        (18.9400, 72.4600),
                        (18.8350, 72.7600),
                        (18.8350, 72.8420),
                        (18.8820, 72.8600),
                        (18.9180, 72.9150),
                        (18.9320, 72.9560),
                    ],
                },
                {
                    "origin_port": "BMCT (Bharat Mumbai Container Terminals)",
                    "destination_port": "SW Arabian Sea Traffic Lane",
                    "waypoints": [
                        (18.9320, 72.9560),
                        (18.9180, 72.9150),
                        (18.8820, 72.8600),
                        (18.8350, 72.8420),
                        (18.8350, 72.7600),
                        (18.5600, 72.3600),
                        (18.2200, 71.9500),
                    ],
                },
                {
                    "origin_port": "SW Arabian Sea Traffic Lane",
                    "destination_port": "Bombay High Outer Approach",
                    "waypoints": [
                        (18.2200, 71.9500),
                        (18.8200, 71.7500),
                        (19.4500, 71.6500),
                    ],
                },
            ],
        },
    ]

    @classmethod
    def _real_km_per_second(cls, cruise_speed_knots: float) -> float:
        return max(1e-6, (float(cruise_speed_knots) * 1.852) / 3600.0)

    @classmethod
    def _effective_km_per_second(cls, cruise_speed_knots: float) -> float:
        return cls._real_km_per_second(cruise_speed_knots) * cls.SIM_TIME_SCALE

    def __init__(self) -> None:
        init_now = datetime.now(timezone.utc)
        self.vessels: List[Dict[str, Any]] = []
        for plan in self.VESSEL_PLANS:
            legs = plan["legs"]
            leg_index = int(plan.get("initial_leg_index", 0)) % len(legs)
            leg = legs[leg_index]
            waypoints: List[Tuple[float, float]] = leg["waypoints"]
            cruise_speed = float(plan["cruise_speed"])
            base_heading = round(
                bearing_degrees(
                    waypoints[0][0], waypoints[0][1], waypoints[1][0], waypoints[1][1]
                ),
                2,
            )

            total_leg_km = remaining_route_distance_km(
                waypoints[0][0], waypoints[0][1], 0, waypoints
            )
            fraction = max(0.0, min(0.9, float(plan.get("initial_fraction", 0.0))))
            advance_km = total_leg_km * fraction
            if advance_km > 0.0:
                lat, lon, waypoint_idx, initial_heading, _ = advance_along_waypoints(
                    lat=waypoints[0][0],
                    lon=waypoints[0][1],
                    waypoint_index=0,
                    waypoints=waypoints,
                    step_km=advance_km,
                    current_heading=base_heading,
                )
            else:
                lat, lon = float(waypoints[0][0]), float(waypoints[0][1])
                waypoint_idx = 0
                initial_heading = base_heading

            remaining_km = remaining_route_distance_km(lat, lon, waypoint_idx, waypoints)
            real_km_s = self._real_km_per_second(cruise_speed)
            departure_time = init_now - timedelta(seconds=advance_km / real_km_s)
            eta = init_now + timedelta(seconds=remaining_km / real_km_s)

            self.vessels.append(
                {
                    "mmsi": plan["mmsi"],
                    "name": plan["name"],
                    "lat": float(lat),
                    "lon": float(lon),
                    "cruise_speed": cruise_speed,
                    "speed": cruise_speed,
                    "heading": initial_heading,
                    "origin_port": leg["origin_port"],
                    "destination_port": leg["destination_port"],
                    "status": "underway",
                    "departure_time": departure_time,
                    "eta": eta,
                    "arrived_at": None,
                    "legs": legs,
                    "leg_index": leg_index,
                    "waypoint_index": waypoint_idx,
                    "dwell_ticks_remaining": 0,
                    "total_leg_km": total_leg_km,
                }
            )

    def _start_next_leg(
        self, vessel: Dict[str, Any], now: Optional[datetime] = None
    ) -> None:
        """Transition an arrived vessel to its next destination leg from its current position."""
        ref_now = now or datetime.now(timezone.utc)
        legs = vessel["legs"]
        next_leg_index = (vessel["leg_index"] + 1) % len(legs)
        next_leg = legs[next_leg_index]
        waypoints = next_leg["waypoints"]
        total_leg_km = remaining_route_distance_km(
            vessel["lat"], vessel["lon"], 0, waypoints
        )
        real_km_s = self._real_km_per_second(vessel["cruise_speed"])

        vessel["leg_index"] = next_leg_index
        vessel["waypoint_index"] = 0
        vessel["origin_port"] = next_leg["origin_port"]
        vessel["destination_port"] = next_leg["destination_port"]
        vessel["status"] = "underway"
        vessel["speed"] = vessel["cruise_speed"]
        vessel["total_leg_km"] = total_leg_km
        vessel["departure_time"] = ref_now
        vessel["eta"] = ref_now + timedelta(seconds=total_leg_km / real_km_s)
        vessel["arrived_at"] = None
        vessel["heading"] = round(
            bearing_degrees(
                vessel["lat"], vessel["lon"], waypoints[1][0], waypoints[1][1]
            ),
            2,
        )

    def step(self, dt_seconds: float = 3.0) -> List[Dict[str, Any]]:
        """Advance each vessel monotonically forward along its fixed leg waypoints."""
        now = datetime.now(timezone.utc)
        dt = max(0.0, float(dt_seconds))
        updates: List[Dict[str, Any]] = []

        for vessel in self.vessels:
            if vessel["status"] == "arrived":
                if vessel["dwell_ticks_remaining"] > 0:
                    vessel["dwell_ticks_remaining"] -= 1
                    vessel["speed"] = 0.0
                    vessel["eta"] = vessel.get("arrived_at") or now
                    updates.append(self._snapshot(vessel, now))
                    continue
                self._start_next_leg(vessel, now)

            waypoints = vessel["legs"][vessel["leg_index"]]["waypoints"]
            step_km = self._effective_km_per_second(vessel["cruise_speed"]) * dt

            new_lat, new_lon, new_idx, new_heading, arrived = advance_along_waypoints(
                lat=vessel["lat"],
                lon=vessel["lon"],
                waypoint_index=vessel["waypoint_index"],
                waypoints=waypoints,
                step_km=step_km,
                current_heading=vessel["heading"],
            )

            vessel["lat"] = new_lat
            vessel["lon"] = new_lon
            vessel["waypoint_index"] = new_idx
            vessel["heading"] = new_heading

            if arrived:
                vessel["status"] = "arrived"
                vessel["speed"] = 0.0
                vessel["dwell_ticks_remaining"] = self.ARRIVAL_DWELL_TICKS
                vessel["arrived_at"] = now
                vessel["eta"] = now
            else:
                vessel["status"] = "underway"
                vessel["speed"] = vessel["cruise_speed"]
                remaining_km = remaining_route_distance_km(
                    new_lat, new_lon, new_idx, waypoints
                )
                total_leg_km = float(vessel.get("total_leg_km") or remaining_km)
                traveled_km = max(0.0, total_leg_km - remaining_km)
                real_km_s = self._real_km_per_second(vessel["cruise_speed"])
                vessel["departure_time"] = now - timedelta(seconds=traveled_km / real_km_s)
                vessel["eta"] = now + timedelta(seconds=remaining_km / real_km_s)

            updates.append(self._snapshot(vessel, now))

        return updates

    @staticmethod
    def _snapshot(vessel: Dict[str, Any], timestamp: datetime) -> Dict[str, Any]:
        return {
            "mmsi": vessel["mmsi"],
            "name": vessel["name"],
            "lat": round(vessel["lat"], 6),
            "lon": round(vessel["lon"], 6),
            "speed": round(vessel["speed"], 2),
            "heading": round(vessel["heading"], 2),
            "origin_port": vessel["origin_port"],
            "destination_port": vessel["destination_port"],
            "status": vessel["status"],
            "departure_time": vessel.get("departure_time"),
            "eta": vessel.get("eta"),
            "last_updated": timestamp,
        }


class AISStreamService:
    """Manages the AISStream.io background ingestion task with fallback simulation."""

    def __init__(self) -> None:
        self._task: Optional[asyncio.Task] = None
        self._simulator = SimulatedFleet()
        self.mode: str = "initializing"
        now = datetime.now(timezone.utc)
        self._latest_vessels: Dict[str, Dict[str, Any]] = {
            str(v["mmsi"]): self._simulator._snapshot(v, now)
            for v in self._simulator.vessels
        }
        self._anomaly_detector = RollingAnomalyDetector()

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._task = asyncio.create_task(self._run(), name="ais-stream-worker")
            logger.info("AIS background service started.")

    async def stop(self) -> None:
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            logger.info("AIS background service stopped.")

    async def _run(self) -> None:
        api_key = settings.AISSTREAM_API_KEY

        if not _is_valid_api_key(api_key):
            logger.warning(
                "AISSTREAM_API_KEY is not configured. Running in fallback vessel simulator mode."
            )
            await self._run_simulator_loop()
            return

        # Attempt live AISStream.io connection; fall back to simulator on failure
        while True:
            try:
                await self._connect_and_stream(api_key)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.error(
                    f"AISStream.io connection failed ({exc}). "
                    "Running fallback simulator for 30s before retrying..."
                )
                await self._run_simulator_loop(max_cycles=10)

    async def _connect_and_stream(self, api_key: str) -> None:
        subscribe_payload = {
            "APIKey": api_key,
            "BoundingBoxes": [MUMBAI_JNPT_BOUNDING_BOX],
            "FilterMessageTypes": ["PositionReport"],
        }

        logger.info("Connecting to AISStream.io WebSocket...")
        async with websockets.connect(AISSTREAM_WS_URL, ping_interval=20, ping_timeout=20) as ws:
            await ws.send(json.dumps(subscribe_payload))
            self.mode = "aisstream"
            logger.info(
                f"Subscribed to AISStream.io for Mumbai/JNPT bbox {MUMBAI_JNPT_BOUNDING_BOX}"
            )

            async for raw_message in ws:
                vessel_data = parse_ais_position_report(raw_message)
                if not vessel_data:
                    continue
                await self._process_vessel_update(vessel_data, source="aisstream")

    async def _run_simulator_loop(self, max_cycles: Optional[int] = None) -> None:
        self.mode = "simulator"
        cycle = 0
        interval_seconds = 3.0

        while max_cycles is None or cycle < max_cycles:
            updates = self._simulator.step(dt_seconds=interval_seconds)
            for vessel_data in updates:
                self._latest_vessels[str(vessel_data["mmsi"])] = vessel_data
            for vessel_data in updates:
                await self._process_vessel_update(vessel_data, source="simulator")
            cycle += 1
            await asyncio.sleep(interval_seconds)

    def get_current_vessels(self) -> List[Dict[str, Any]]:
        """Return latest known vessel snapshots or immediate simulator baseline."""
        if self._latest_vessels:
            return list(self._latest_vessels.values())
        now = datetime.now(timezone.utc)
        return [self._simulator._snapshot(v, now) for v in self._simulator.vessels]

    async def _process_vessel_update(self, vessel_data: Dict[str, Any], source: str) -> None:
        """Broadcast immediately, then persist and score asynchronously."""
        self._latest_vessels[str(vessel_data["mmsi"])] = vessel_data
        await broadcast_vessel_update(vessel_data, source=source)
        anomaly = self._anomaly_detector.observe(vessel_data, self._latest_vessels.values())
        await upsert_vessel(vessel_data)
        await self._score_and_create_alert(vessel_data, anomaly)

    async def _score_and_create_alert(self, vessel_data: Dict[str, Any], anomaly: dict) -> None:
        """Combine behavior and active weather risk and create a deduplicated alert."""
        try:
            now = vessel_data.get("last_updated") or datetime.now(timezone.utc)
            async with async_session_maker() as session:
                weather_events = (
                    await session.execute(
                        select(WeatherEvent).where(
                            WeatherEvent.start_time <= now,
                            or_(WeatherEvent.end_time.is_(None), WeatherEvent.end_time >= now),
                        )
                    )
                ).scalars().all()
                weather = score_weather_risk(weather_events, anomaly["route_points"], now)
                risk_score = max(float(anomaly["score"]), float(weather["score"]))
                if risk_score < settings.RISK_ALERT_THRESHOLD:
                    return

                vessel = (
                    await session.execute(
                        select(Vessel).where(Vessel.mmsi == str(vessel_data["mmsi"]))
                    )
                ).scalar_one_or_none()
                if vessel is None:
                    return

                recent_alert = (
                    await session.execute(
                        select(Alert)
                        .where(
                            Alert.related_vessel_id == vessel.id,
                            Alert.type == "vessel_risk",
                            Alert.resolved.is_(False),
                            Alert.created_at >= alert_cooldown_cutoff(),
                        )
                        .order_by(desc(Alert.created_at))
                        .limit(1)
                    )
                ).scalar_one_or_none()
                if recent_alert is not None:
                    return

                reason = risk_reason(anomaly, weather)
                alert = Alert(
                    type="vessel_risk",
                    severity=risk_severity(risk_score),
                    description=(
                        f"Risk score {risk_score:.0f}/100 for {vessel_data['name']}. {reason}"
                    ),
                    related_vessel_id=vessel.id,
                )
                session.add(alert)
                await session.commit()
                await vessels_ws_manager.broadcast({
                    "type": "risk_alert",
                    "alert": {
                        "id": str(alert.id),
                        "type": alert.type,
                        "severity": alert.severity,
                        "description": alert.description,
                        "reason": reason,
                        "resolved": alert.resolved,
                        "created_at": alert.created_at.isoformat() if alert.created_at else now.isoformat(),
                        "score": risk_score,
                        "mmsi": str(vessel_data["mmsi"]),
                        "vessel": {
                            "mmsi": vessel.mmsi,
                            "name": vessel.name,
                            "lat": vessel.lat,
                            "lon": vessel.lon,
                            "speed": vessel.speed,
                            "heading": vessel.heading,
                            "destination_port": vessel.destination_port,
                        },
                    },
                })
        except Exception as exc:
            # Risk scoring must not stop the AIS ingestion loop when the DB is unavailable.
            logger.warning("Risk scoring skipped for MMSI %s: %s", vessel_data["mmsi"], exc)


ais_service = AISStreamService()

