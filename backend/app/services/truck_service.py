"""Inland truck tracking simulator and WebSocket broadcaster."""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from sqlalchemy import select
import httpx

from app.config import settings
from app.db.database import async_session_maker
from app.db.models import Cargo, Truck, Warehouse, make_point
from app.services.geo import (
    advance_along_waypoints,
    bearing_degrees,
    distance_km,
    nearest_segment_index,
    remaining_route_distance_km,
)
from app.services.websocket_manager import trucks_ws_manager

logger = logging.getLogger("coastflow.truck_service")


# Road-accurate waypoint corridors for the fallback simulator.
# All points follow NH-348 / NH-348B / Sion-Panvel Expressway (SH-54) land roads.
# Verified against OpenStreetMap to avoid Thane Creek and Arabian Sea water bodies.
ROUTE_TEMPLATES = [
    {
        # NH-348 service road: JNPT Gate → Uran Town → JNPT Logistics Park
        # Stays on the Uran peninsula land mass — no creek crossing.
        "origin": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
        "warehouse": "JNPT Central Logistics Park (Uran)",
        "waypoints": [
            (18.9499, 72.9512),  # JNPT Main Gate
            (18.9460, 72.9530),  # NH-348 junction
            (18.9390, 72.9545),  # Uran Road mid-point
            (18.9330, 72.9560),  # Uran Town outskirts
            (18.9285, 72.9610),  # JNPT Logistics Park
        ],
    },
    {
        # NSICT → Dronagiri: internal peninsula road along eastern shoreline (land side).
        # Avoids cutting across Thane Creek by hugging the coastal road south.
        "origin": "NSICT / DP World Nhava Sheva",
        "warehouse": "CWC CFS Dronagiri (Nhava Sheva)",
        "waypoints": [
            (18.9545, 72.9480),  # NSICT Terminal Gate
            (18.9490, 72.9500),  # NH-348 feeder road
            (18.9420, 72.9530),  # Nhava Sheva Road
            (18.9310, 72.9590),  # Dronagiri approach
            (18.9200, 72.9660),  # Dronagiri village road
            (18.9092, 72.9735),  # CWC CFS Dronagiri
        ],
    },
    {
        # Mumbai Port → Panvel: Eastern Express Highway (NH-48) north through Chembur,
        # then Sion-Panvel Expressway (SH-54) east to Panvel. Entirely on land.
        "origin": "Mumbai Port (MbPA / Indira Dock)",
        "warehouse": "Panvel Multimodal Freight Hub",
        "waypoints": [
            (18.9388, 72.8453),  # Mumbai Port / Indira Dock
            (18.9500, 72.8550),  # Mazgaon / P D'Mello Road north
            (18.9700, 72.8620),  # Byculla / Eastern Express Hwy on-ramp
            (18.9950, 72.8700),  # Chembur junction (NH-48 / EEH)
            (19.0100, 72.8980),  # Govandi / Sion-Panvel Expressway start
            (19.0050, 72.9450),  # Turbhe / Navi Mumbai east
            (18.9970, 73.0100),  # Kharghar roundabout
            (18.9930, 73.0650),  # Panvel town approach
            (18.9894, 73.1175),  # Panvel Multimodal Freight Hub
        ],
    },
    {
        # JNPT → Panvel: NH-348 north through Nhava Sheva, NH-348B to Kalamboli,
        # then east on Sion-Panvel Expressway. Fully land-based.
        "origin": "Jawaharlal Nehru Port (JNPT / Nhava Sheva)",
        "warehouse": "Panvel Multimodal Freight Hub",
        "waypoints": [
            (18.9499, 72.9512),  # JNPT Main Gate
            (18.9560, 72.9530),  # NH-348 northbound
            (18.9680, 72.9600),  # Nhava Sheva / Belapur Road
            (18.9800, 72.9700),  # CBD Belapur intersection
            (18.9870, 73.0000),  # Kharghar node (Sion-Panvel Hwy)
            (18.9890, 73.0500),  # Kalamboli flyover
            (18.9900, 73.0900),  # Panvel bypass
            (18.9894, 73.1175),  # Panvel Multimodal Freight Hub
        ],
    },
]


TRUCK_TICK_SECONDS = 4.0
TRUCK_SIM_TIME_SCALE = 8.0
TRUCK_DWELL_SECONDS = 16


class TruckService:
    def __init__(self) -> None:
        self._task: asyncio.Task | None = None
        self._runtime: Dict[str, Dict[str, Any]] = {}
        self._route_cache: Dict[str, List[tuple[float, float]]] = {}
        self._latest_trucks: Dict[str, Dict[str, Any]] = {}

    def get_current_trucks(self) -> List[Dict[str, Any]]:
        return list(self._latest_trucks.values())

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._task = asyncio.create_task(self._run(), name="coastflow-truck-simulator")
            logger.info("Inland truck simulator started.")

    async def stop(self) -> None:
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        logger.info("Inland truck simulator stopped.")

    async def _run(self) -> None:
        while True:
            try:
                await self._ensure_trucks()
                await self._advance_trucks(dt_seconds=TRUCK_TICK_SECONDS)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.warning("Truck simulator cycle skipped: %s", exc)
            await asyncio.sleep(TRUCK_TICK_SECONDS)

    async def _ensure_trucks(self) -> None:
        async with async_session_maker() as session:
            async with session.begin():
                warehouses = {
                    warehouse.name: warehouse
                    for warehouse in (await session.execute(select(Warehouse))).scalars().all()
                }
                existing = {truck.name: truck for truck in (await session.execute(select(Truck))).scalars().all()}
                cargos = (await session.execute(select(Cargo).order_by(Cargo.type))).scalars().all()
                cargo_by_id = {str(cargo.id): cargo for cargo in cargos}

                for index, template in enumerate(ROUTE_TEMPLATES, start=1):
                    warehouse = warehouses.get(template["warehouse"])
                    if warehouse is None:
                        continue
                    route_key = f"{template['origin']}::{template['warehouse']}"
                    route = await self._optimized_route(template, route_key)
                    name = f"CF Truck {index:02d}"
                    cruise_speed = round(26.0 + index * 2.5, 1)
                    truck = existing.get(name)
                    if truck is None:
                        first = route[0]
                        cargo = next((item for item in cargos if item.destination_warehouse_id == warehouse.id), None)
                        truck = Truck(
                            name=name,
                            cargo_id=cargo.id if cargo else None,
                            origin_port=template["origin"],
                            destination_warehouse_id=warehouse.id,
                            current_lat=first[0],
                            current_lon=first[1],
                            location=make_point(first[1], first[0]),
                            speed=cruise_speed,
                            status="en_route",
                            eta=datetime.now(timezone.utc) + timedelta(minutes=18 + index * 4),
                        )
                        session.add(truck)
                        await session.flush()

                    truck_id = str(truck.id)
                    if truck_id in self._runtime:
                        continue

                    cargo = cargo_by_id.get(str(truck.cargo_id)) if truck.cargo_id else None
                    outbound_route = list(route)
                    return_route = list(reversed(outbound_route))
                    initial_heading = round(
                        bearing_degrees(
                            outbound_route[0][0],
                            outbound_route[0][1],
                            outbound_route[1][0],
                            outbound_route[1][1],
                        ),
                        2,
                    )

                    if truck.status == "delivered":
                        active_waypoints = outbound_route
                        start_idx = len(outbound_route) - 1
                        truck.current_lat, truck.current_lon = outbound_route[-1]
                        truck.location = make_point(truck.current_lon, truck.current_lat)
                        direction = "outbound"
                        pause_until = datetime.now(timezone.utc) + timedelta(seconds=TRUCK_DWELL_SECONDS // 2)
                    else:
                        min_dist = min(
                            distance_km(truck.current_lat, truck.current_lon, pt[0], pt[1])
                            for pt in outbound_route
                        )
                        if min_dist > 2.0:
                            truck.current_lat, truck.current_lon = outbound_route[0]
                            truck.location = make_point(truck.current_lon, truck.current_lat)
                            start_idx = 0
                        else:
                            start_idx = nearest_segment_index(truck.current_lat, truck.current_lon, outbound_route)
                        active_waypoints = outbound_route
                        direction = "outbound"
                        pause_until = None
                        if start_idx < len(outbound_route) - 1:
                            initial_heading = round(
                                bearing_degrees(
                                    outbound_route[start_idx][0],
                                    outbound_route[start_idx][1],
                                    outbound_route[start_idx + 1][0],
                                    outbound_route[start_idx + 1][1],
                                ),
                                2,
                            )

                    self._runtime[truck_id] = {
                        "outbound_waypoints": outbound_route,
                        "return_waypoints": return_route,
                        "waypoints": active_waypoints,
                        "direction": direction,
                        "index": start_idx,
                        "cruise_speed": cruise_speed,
                        "heading": initial_heading,
                        "pause_until": pause_until,
                        "load_units": max(1, int(cargo.quantity or 25)) if cargo else 25,
                    }

    async def _optimized_route(self, template: Dict[str, Any], route_key: str) -> List[tuple[float, float]]:
        """Get a real road route once, retaining the local route as fallback."""
        if route_key in self._route_cache:
            return self._route_cache[route_key]

        fallback = template["waypoints"]
        start_lat, start_lon = fallback[0]
        end_lat, end_lon = fallback[-1]
        url = f"{settings.ROUTING_SERVICE_URL}/{start_lon},{start_lat};{end_lon},{end_lat}"
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.get(url, params={"overview": "full", "geometries": "geojson", "steps": "false"})
                response.raise_for_status()
                payload = response.json()
                coordinates = payload.get("routes", [{}])[0].get("geometry", {}).get("coordinates", [])
                route = [(float(lat), float(lon)) for lon, lat in coordinates if len((lon, lat)) == 2]
                if len(route) >= 2:
                    self._route_cache[route_key] = route
                    logger.info("Optimized truck route loaded: %s -> %s (%d points)", template["origin"], template["warehouse"], len(route))
                    return route
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
            logger.info("Road routing unavailable for %s; using fallback route: %s", route_key, exc)

        self._route_cache[route_key] = fallback
        return fallback

    async def _advance_trucks(self, dt_seconds: float = TRUCK_TICK_SECONDS) -> None:
        now = datetime.now(timezone.utc)
        dt = max(0.0, float(dt_seconds))
        async with async_session_maker() as session:
            async with session.begin():
                trucks = (await session.execute(select(Truck).order_by(Truck.name))).scalars().all()
                for truck in trucks:
                    runtime = self._runtime.get(str(truck.id))
                    if runtime is None:
                        continue

                    pause_until = runtime.get("pause_until")
                    if truck.status in ("delivered", "idle"):
                        if pause_until and now < pause_until:
                            truck.speed = 0.0
                            truck.last_updated = now
                            await self._broadcast(truck, session, runtime)
                            continue

                        # Start next leg continuously from current position (never snap back to origin)
                        if runtime["direction"] == "outbound":
                            runtime["direction"] = "return"
                            runtime["waypoints"] = runtime["return_waypoints"]
                        else:
                            runtime["direction"] = "outbound"
                            runtime["waypoints"] = runtime["outbound_waypoints"]

                        next_waypoints = runtime["waypoints"]
                        runtime["index"] = 0
                        runtime["pause_until"] = None
                        truck.current_lat, truck.current_lon = next_waypoints[0]
                        truck.location = make_point(truck.current_lon, truck.current_lat)
                        truck.status = "en_route"
                        truck.speed = runtime["cruise_speed"]

                    waypoints = runtime["waypoints"]
                    cruise_speed = float(runtime["cruise_speed"])
                    step_km = (cruise_speed / 3600.0) * dt * TRUCK_SIM_TIME_SCALE

                    new_lat, new_lon, new_idx, new_heading, arrived = advance_along_waypoints(
                        lat=truck.current_lat,
                        lon=truck.current_lon,
                        waypoint_index=runtime["index"],
                        waypoints=waypoints,
                        step_km=step_km,
                        current_heading=runtime["heading"],
                    )

                    truck.current_lat = new_lat
                    truck.current_lon = new_lon
                    truck.location = make_point(new_lon, new_lat)
                    runtime["index"] = new_idx
                    runtime["heading"] = new_heading
                    truck.last_updated = now

                    if arrived:
                        truck.speed = 0.0
                        truck.eta = now
                        runtime["pause_until"] = now + timedelta(seconds=TRUCK_DWELL_SECONDS)
                        if runtime["direction"] == "outbound":
                            truck.status = "delivered"
                            warehouse = await session.get(Warehouse, truck.destination_warehouse_id)
                            if warehouse is not None:
                                warehouse.current_utilization = min(
                                    warehouse.capacity,
                                    warehouse.current_utilization + runtime["load_units"],
                                )
                        else:
                            truck.status = "idle"
                    else:
                        truck.status = "en_route"
                        truck.speed = cruise_speed
                        remaining_km = remaining_route_distance_km(
                            new_lat, new_lon, new_idx, waypoints
                        )
                        remaining_minutes = max(
                            1,
                            round((remaining_km / max(cruise_speed * TRUCK_SIM_TIME_SCALE, 1.0)) * 60.0),
                        )
                        truck.eta = now + timedelta(minutes=remaining_minutes)

                    await self._broadcast(truck, session, runtime)

    async def _broadcast(self, truck: Truck, session, runtime: Dict[str, Any]) -> None:
        warehouse = await session.get(Warehouse, truck.destination_warehouse_id)
        cargo = await session.get(Cargo, truck.cargo_id) if truck.cargo_id else None
        waypoints = runtime["waypoints"]
        payload = {
            "id": str(truck.id),
            "name": truck.name,
            "cargo_id": str(truck.cargo_id) if truck.cargo_id else None,
            "cargo": {"type": cargo.type, "quantity": cargo.quantity, "unit": cargo.unit} if cargo else None,
            "origin_port": truck.origin_port,
            "destination_warehouse_id": str(truck.destination_warehouse_id),
            "destination_warehouse": {"name": warehouse.name, "lat": warehouse.lat, "lon": warehouse.lon} if warehouse else None,
            "current_lat": round(truck.current_lat, 6),
            "current_lon": round(truck.current_lon, 6),
            "speed": truck.speed,
            "heading": runtime.get("heading"),
            "status": truck.status,
            "eta": truck.eta.isoformat() if truck.eta else None,
            "last_updated": truck.last_updated.isoformat() if truck.last_updated else None,
            "route": [{"lat": lat, "lon": lon} for lat, lon in waypoints],
        }
        self._latest_trucks[str(truck.id)] = payload
        await trucks_ws_manager.broadcast({
            "type": "truck_update",
            "source": "simulator",
            "truck": payload,
        })


truck_service = TruckService()
