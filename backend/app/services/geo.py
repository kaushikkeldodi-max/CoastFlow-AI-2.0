"""Deterministic geospatial and waypoint-progression helpers for simulators."""

from __future__ import annotations

import math
from typing import Sequence, Tuple

Waypoint = Tuple[float, float]


def distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return approximate planar distance in kilometers between two lat/lon points."""
    lat_scale = 111.0
    lon_scale = 111.0 * max(math.cos(math.radians((lat1 + lat2) / 2.0)), 0.01)
    return math.hypot((lat2 - lat1) * lat_scale, (lon2 - lon1) * lon_scale)


def bearing_degrees(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate compass bearing (0-360 deg, 0=North, 90=East) from point 1 to point 2."""
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    d_lon = math.radians(lon2 - lon1)

    x = math.sin(d_lon) * math.cos(lat2_rad)
    y = (
        math.cos(lat1_rad) * math.sin(lat2_rad)
        - math.sin(lat1_rad) * math.cos(lat2_rad) * math.cos(d_lon)
    )
    bearing = math.degrees(math.atan2(x, y))
    return (bearing + 360.0) % 360.0


def remaining_route_distance_km(
    lat: float,
    lon: float,
    waypoint_index: int,
    waypoints: Sequence[Waypoint],
) -> float:
    """Return remaining distance in kilometers from current position to final waypoint."""
    if len(waypoints) < 2 or waypoint_index >= len(waypoints) - 1:
        return 0.0

    idx = max(0, min(waypoint_index, len(waypoints) - 2))
    total = distance_km(lat, lon, waypoints[idx + 1][0], waypoints[idx + 1][1])
    for i in range(idx + 1, len(waypoints) - 1):
        total += distance_km(
            waypoints[i][0], waypoints[i][1], waypoints[i + 1][0], waypoints[i + 1][1]
        )
    return total


def nearest_segment_index(
    lat: float,
    lon: float,
    waypoints: Sequence[Waypoint],
) -> int:
    """Find the starting waypoint index of the route segment closest to (lat, lon)."""
    if len(waypoints) < 2:
        return 0

    best_idx = 0
    best_dist = float("inf")
    lon_scale = max(math.cos(math.radians(lat)), 0.01)

    for i in range(len(waypoints) - 1):
        a_lat, a_lon = waypoints[i]
        b_lat, b_lon = waypoints[i + 1]
        dx = (b_lon - a_lon) * lon_scale
        dy = b_lat - a_lat
        seg_len_sq = dx * dx + dy * dy
        if seg_len_sq <= 1e-12:
            proj_lat, proj_lon = a_lat, a_lon
        else:
            t = max(
                0.0,
                min(
                    1.0,
                    (((lon - a_lon) * lon_scale) * dx + (lat - a_lat) * dy) / seg_len_sq,
                ),
            )
            proj_lat = a_lat + (b_lat - a_lat) * t
            proj_lon = a_lon + (b_lon - a_lon) * t

        d = distance_km(lat, lon, proj_lat, proj_lon)
        if d < best_dist:
            best_dist = d
            best_idx = i

    return best_idx


def advance_along_waypoints(
    lat: float,
    lon: float,
    waypoint_index: int,
    waypoints: Sequence[Waypoint],
    step_km: float,
    current_heading: float | None = None,
    arrival_threshold_km: float = 0.0,
) -> tuple[float, float, int, float, bool]:
    """Move forward monotonically along waypoints by step_km.

    Heading is derived directly from the direction of travel between the pre-step
    position and the post-step position (never randomized).

    Returns `(new_lat, new_lon, new_waypoint_index, heading_degrees, arrived)`.
    """
    if len(waypoints) < 2:
        fallback_heading = float(current_heading) if current_heading is not None else 0.0
        return float(lat), float(lon), 0, round(fallback_heading % 360.0, 2), True

    idx = max(0, min(waypoint_index, len(waypoints) - 2))
    start_lat, start_lon = float(lat), float(lon)
    cur_lat, cur_lon = start_lat, start_lon
    remaining = max(0.0, float(step_km))

    if remaining <= 0.0:
        next_lat, next_lon = waypoints[idx + 1]
        if distance_km(cur_lat, cur_lon, next_lat, next_lon) > 1e-6:
            heading = bearing_degrees(cur_lat, cur_lon, next_lat, next_lon)
        elif current_heading is not None:
            heading = float(current_heading)
        else:
            heading = bearing_degrees(waypoints[0][0], waypoints[0][1], waypoints[1][0], waypoints[1][1])
        return cur_lat, cur_lon, idx, round(heading % 360.0, 2), False

    while remaining > 0.0 and idx < len(waypoints) - 1:
        target_lat, target_lon = waypoints[idx + 1]
        seg_dist = distance_km(cur_lat, cur_lon, target_lat, target_lon)

        if seg_dist <= 1e-6:
            cur_lat, cur_lon = target_lat, target_lon
            idx += 1
            continue

        is_final_waypoint = (idx + 1) == (len(waypoints) - 1)
        if seg_dist <= remaining or (is_final_waypoint and seg_dist <= arrival_threshold_km):
            cur_lat, cur_lon = target_lat, target_lon
            remaining -= seg_dist
            idx += 1
        else:
            fraction = remaining / seg_dist
            cur_lat = cur_lat + (target_lat - cur_lat) * fraction
            cur_lon = cur_lon + (target_lon - cur_lon) * fraction
            remaining = 0.0

    arrived = idx >= len(waypoints) - 1
    if arrived:
        cur_lat, cur_lon = float(waypoints[-1][0]), float(waypoints[-1][1])
        idx = len(waypoints) - 1

    if distance_km(start_lat, start_lon, cur_lat, cur_lon) > 1e-6:
        heading = bearing_degrees(start_lat, start_lon, cur_lat, cur_lon)
    elif current_heading is not None:
        heading = float(current_heading)
    else:
        heading = bearing_degrees(waypoints[-2][0], waypoints[-2][1], waypoints[-1][0], waypoints[-1][1])

    return cur_lat, cur_lon, idx, round(heading % 360.0, 2), arrived
