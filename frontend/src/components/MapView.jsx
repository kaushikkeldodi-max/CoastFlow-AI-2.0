import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import useEtaPrediction from '../hooks/useEtaPrediction'
import {
  buildPortMarkerHtml,
  buildShipMarkerHtml,
  buildTruckMarkerHtml,
  buildWarehouseMarkerHtml,
} from './MaritimeIcons'
import { resolveVesselHullProfile } from './ship3d/hullProfiles'

const HEADING_SMOOTHING_ALPHA = 0.45

function createShipIcon(vessel, isSelected = false, compact = false) {
  const size = compact ? 22 : 34
  const half = size / 2
  return L.divIcon({
    className: 'custom-vessel-icon',
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
    html: buildShipMarkerHtml(vessel, isSelected, compact),
  })
}

function createTruckIcon(truck, compact = false) {
  const size = compact ? 20 : 28
  const half = size / 2
  return L.divIcon({
    className: 'custom-truck-icon',
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
    html: buildTruckMarkerHtml(truck, compact),
  })
}

function createPortIcon(port, compact = false) {
  const size = compact ? 22 : 30
  const half = size / 2
  return L.divIcon({
    className: 'custom-port-icon',
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
    html: buildPortMarkerHtml(port, compact),
  })
}

function createWarehouseIcon(warehouse, isSelected = false, compact = false) {
  const size = compact ? 20 : 28
  const half = size / 2
  return L.divIcon({
    className: 'custom-warehouse-icon',
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
    html: buildWarehouseMarkerHtml(warehouse, isSelected, compact),
  })
}

function isValidCoord(lat, lon) {
  return (
    lat !== null &&
    lat !== undefined &&
    lon !== null &&
    lon !== undefined &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lon))
  )
}

function getPortDisplayPosition(port, zoom) {
  const lat = Number(port.lat)
  const lon = Number(port.lon)
  // At harbor-wide zoom levels, fan out co-located Nhava Sheva berths slightly so icons stay crisp and distinct.
  if (zoom <= 12) {
    const key = String(port.id || port.code || '').toLowerCase()
    if (key.includes('nsict')) return [lat + 0.016, lon - 0.015]
    if (key.includes('bmct')) return [lat - 0.017, lon + 0.013]
  }
  return [lat, lon]
}

function formatHeading(heading) {
  if (heading === null || heading === undefined) return 'N/A'
  return `${Math.round(heading)}°`
}

function formatSpeed(speed) {
  if (speed === null || speed === undefined) return 'N/A'
  return `${Number(speed).toFixed(1)} kn`
}

function formatTimestamp(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function TruckMarker({ truck, preview }) {
  if (!isValidCoord(truck?.current_lat, truck?.current_lon)) return null
  const route = (truck.route || [])
    .filter((point) => isValidCoord(point?.lat, point?.lon))
    .map((point) => [Number(point.lat), Number(point.lon)])
  return (
    <>
      {route.length > 1 && (
        <Polyline
          positions={route}
          pathOptions={{ color: '#f59e0b', weight: 2, dashArray: '6 8', opacity: 0.75 }}
        />
      )}
      <Marker position={[Number(truck.current_lat), Number(truck.current_lon)]} icon={createTruckIcon(truck, preview)} zIndexOffset={700}>
        {!preview && (
          <Tooltip direction="top" offset={[0, -14]} className="coastflow-tooltip">
            {truck.name} · {Number(truck.speed || 0).toFixed(0)} km/h
          </Tooltip>
        )}
        {!preview && (
          <Popup>
            <div className="space-y-2 p-3.5 text-xs">
              <div>
                <div className="cmd-label text-[#ffb020]">Inland truck</div>
                <h3 className="font-display text-sm font-bold text-[#eef2f7]">{truck.name}</h3>
              </div>
              <div className="space-y-1 rounded-lg border border-white/[0.08] bg-[#07090d] p-2.5">
                <div>
                  <span className="text-[#7a8699]">Cargo: </span>
                  <span className="text-[#eef2f7]">
                    {truck.cargo ? `${truck.cargo.type} (${truck.cargo.quantity} ${truck.cargo.unit})` : 'General cargo'}
                  </span>
                </div>
                <div>
                  <span className="text-[#7a8699]">Destination: </span>
                  <span className="text-[#ffb020]">{truck.destination_warehouse?.name || 'Warehouse'}</span>
                </div>
                <div>
                  <span className="text-[#7a8699]">Speed: </span>
                  <span className="font-telemetry telemetry-value">{Number(truck.speed || 0).toFixed(1)} km/h</span>
                </div>
                <div>
                  <span className="text-[#7a8699]">ETA: </span>
                  <span className="font-telemetry text-[#a8b3c4]">
                    {truck.eta ? new Date(truck.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Calculating...'}
                  </span>
                </div>
              </div>
            </div>
          </Popup>
        )}
      </Marker>
    </>
  )
}

function VesselMarker({ vessel, isSelected, onSelect, onViewCargoLayout, preview }) {
  const showInlinePopup = !preview && !onSelect
  const { data: etaData, loading: etaLoading, error: etaError } = useEtaPrediction(
    showInlinePopup && isSelected ? vessel.mmsi : null,
  )

  const markerRef = useRef(null)
  const smoothedHeadingRef = useRef(null)
  const hullKey = resolveVesselHullProfile(vessel).key
  const icon = useMemo(() => createShipIcon(vessel, isSelected, preview), [isSelected, hullKey, preview])

  useEffect(() => {
    const raw = vessel.heading
    if (raw !== null && raw !== undefined && Number.isFinite(Number(raw))) {
      const target = ((Number(raw) % 360) + 360) % 360
      if (smoothedHeadingRef.current === null) {
        smoothedHeadingRef.current = target
      } else {
        const currentWrapped = ((smoothedHeadingRef.current % 360) + 360) % 360
        const delta = ((target - currentWrapped + 540) % 360) - 180
        const step = Math.abs(delta) < 0.25 ? delta : delta * HEADING_SMOOTHING_ALPHA
        smoothedHeadingRef.current += step
        smoothedHeadingRef.current = ((smoothedHeadingRef.current % 360) + 360) % 360
      }
    } else if (smoothedHeadingRef.current === null) {
      smoothedHeadingRef.current = 0
    }

    const el = markerRef.current?.getElement()?.querySelector('.vessel-rotator')
    if (el) {
      el.style.transform = `rotate(${smoothedHeadingRef.current.toFixed(2)}deg)`
    }
  }, [vessel.heading, isSelected, icon])

  if (!isValidCoord(vessel?.lat, vessel?.lon)) return null

  return (
    <Marker
      ref={markerRef}
      position={[Number(vessel.lat), Number(vessel.lon)]}
      icon={icon}
      zIndexOffset={isSelected ? 1000 : 800}
      eventHandlers={
        preview
          ? undefined
          : {
              click: () => onSelect && onSelect(vessel.mmsi),
            }
      }
    >
      {!preview && (
        <Tooltip direction="top" offset={[0, -16]} className="coastflow-tooltip">
          {vessel.name} · {formatSpeed(vessel.speed)}
        </Tooltip>
      )}
      {showInlinePopup && (
        <Popup>
          <div className="space-y-2.5 p-3.5 text-xs">
            <div className="flex items-start justify-between gap-2 pr-4">
              <div>
                <div className="font-telemetry telemetry-value text-[10px] uppercase tracking-wider">
                  MMSI {vessel.mmsi}
                </div>
                <h3 className="font-display mt-0.5 text-sm font-bold leading-snug text-[#eef2f7]">{vessel.name}</h3>
              </div>
              {vessel.status && (
                <span
                  className={`font-telemetry rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    vessel.status === 'arrived'
                      ? 'border border-[#00e5c7]/30 bg-[#00e5c7]/10 text-[#00e5c7]'
                      : 'border border-[#00e5c7]/30 bg-[#00e5c7]/10 text-[#8beee0]'
                  }`}
                >
                  {vessel.status === 'arrived' ? 'Arrived' : 'Underway'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.08] bg-[#07090d] px-2.5 py-1.5">
                <div className="cmd-label">Speed</div>
                <div className="font-telemetry telemetry-value text-sm font-semibold">{formatSpeed(vessel.speed)}</div>
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#07090d] px-2.5 py-1.5">
                <div className="cmd-label">Heading</div>
                <div className="font-telemetry text-sm font-semibold text-[#eef2f7]">{formatHeading(vessel.heading)}</div>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#07090d] px-2.5 py-2">
              <div>
                <div className="cmd-label">Voyage Route</div>
                <div className="text-xs font-medium text-[#eef2f7]">
                  {vessel.origin_port
                    ? `${vessel.origin_port} → ${vessel.destination_port || 'Not Reported'}`
                    : (vessel.destination_port || 'Not Reported')}
                </div>
              </div>
              {(vessel.departure_time || vessel.eta) && (
                <div className="grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-1.5 text-[11px]">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-[#7a8699]">Departure</div>
                    <div className="font-telemetry text-[#a8b3c4]">{formatTimestamp(vessel.departure_time)}</div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-[#7a8699]">
                      {vessel.status === 'arrived' ? 'Arrived' : 'Est. Arrival'}
                    </div>
                    <div className="font-telemetry telemetry-value">{formatTimestamp(vessel.eta)}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1 rounded-lg border border-white/[0.08] bg-[#07090d] px-2.5 py-2">
              <div className="cmd-label">ETA Delay Prediction</div>
              {etaLoading && <div className="text-xs text-[#7a8699]">Loading...</div>}
              {etaError && <div className="text-xs text-[#ff4d4d]">Error: {etaError}</div>}
              {etaData && (
                <div className="font-telemetry text-xs text-[#eef2f7]">
                  <div>Delay: {etaData.predicted_delay_hours.toFixed(2)} h</div>
                  <div className="telemetry-value">Confidence: {(etaData.confidence_score * 100).toFixed(0)}%</div>
                </div>
              )}
            </div>

            {onViewCargoLayout && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onViewCargoLayout(vessel)
                }}
                className="font-display w-full rounded-lg bg-[#00e5c7] px-3 py-2 text-xs font-bold text-[#07090d] transition hover:bg-[#1ff0d4]"
              >
                View Cargo Layout
              </button>
            )}
          </div>
        </Popup>
      )}
    </Marker>
  )
}

function MapResizeObserver() {
  const map = useMap()

  useEffect(() => {
    const refreshSize = () => {
      try {
        map.invalidateSize({ animate: false, pan: false })
      } catch {
        // Ignore if map instance unmounted during resize
      }
    }

    const rafId = window.requestAnimationFrame(refreshSize)
    const timerId = window.setTimeout(refreshSize, 180)

    const container = map.getContainer()
    let observer = null
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => refreshSize())
      observer.observe(container)
    }

    window.addEventListener('resize', refreshSize)
    document.addEventListener('fullscreenchange', refreshSize)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timerId)
      if (observer) observer.disconnect()
      window.removeEventListener('resize', refreshSize)
      document.removeEventListener('fullscreenchange', refreshSize)
    }
  }, [map])

  return null
}

function MapZoomTracker({ onZoomChange }) {
  const map = useMap()

  useEffect(() => {
    try {
      onZoomChange(map.getZoom())
    } catch {
      // Ignore during unmount
    }
  }, [map, onZoomChange])

  useMapEvents({
    zoomend: (event) => onZoomChange(event.target.getZoom()),
  })
  return null
}

export default function MapView({
  ports = [],
  warehouses = [],
  vessels = [],
  trucks = [],
  selectedMmsi = null,
  selectedWarehouseId = null,
  onSelectVessel,
  onSelectWarehouse,
  onViewCargoLayout,
  preview = false,
  className = 'h-full w-full z-0',
}) {
  const [zoom, setZoom] = useState(preview ? 10 : 11)

  const portIcons = useMemo(() => {
    const map = {}
    ports.forEach((p) => {
      map[p.id] = createPortIcon(p, preview)
    })
    return map
  }, [ports, preview])

  const warehouseIcons = useMemo(() => {
    const map = {}
    warehouses.forEach((warehouse) => {
      map[warehouse.id] = createWarehouseIcon(warehouse, warehouse.id === selectedWarehouseId, preview)
    })
    return map
  }, [warehouses, selectedWarehouseId, preview])

  return (
    <MapContainer
      center={[18.85, 72.42]}
      zoom={preview ? 8 : 9}
      minZoom={5}
      maxZoom={18}
      scrollWheelZoom={!preview}
      dragging={!preview}
      doubleClickZoom={!preview}
      zoomControl={false}
      style={{ width: '100%', height: '100%' }}
      className={className}
    >
      <MapResizeObserver />
      <MapZoomTracker onZoomChange={setZoom} />
      {!preview && <ZoomControl position="bottomright" />}
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        className="dark-map-tiles"
      />

      {ports
        .filter((port) => isValidCoord(port?.lat, port?.lon))
        .map((port) => (
          <Marker
            key={port.id}
            position={getPortDisplayPosition(port, zoom)}
            icon={portIcons[port.id]}
            zIndexOffset={500}
          >
          {!preview && (
            <Tooltip direction="top" offset={[0, -14]} className="coastflow-tooltip">
              {port.code} · {port.available_berths}/{port.total_berths} berths
            </Tooltip>
          )}
          {!preview && (
            <Popup>
              <div className="space-y-2.5 p-3.5 text-xs">
                <div>
                  <span className="cmd-label">
                    Port Terminal • {port.code}
                  </span>
                  <h3 className="font-display mt-0.5 text-sm font-bold leading-snug text-[#eef2f7]">{port.name}</h3>
                </div>
                <div className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#07090d] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#7a8699]">Available Berths</span>
                    <span className="font-telemetry telemetry-value font-bold">
                      {port.available_berths} / {port.total_berths}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a212b]">
                    <div
                      className="h-full rounded-full bg-[#00e5c7]"
                      style={{ width: `${(port.available_berths / port.total_berths) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </Popup>
          )}
        </Marker>
      ))}

      {warehouses
        .filter((warehouse) => isValidCoord(warehouse?.lat, warehouse?.lon))
        .map((warehouse) => (
          <Marker
            key={warehouse.id}
            position={[Number(warehouse.lat), Number(warehouse.lon)]}
            icon={warehouseIcons[warehouse.id]}
            zIndexOffset={warehouse.id === selectedWarehouseId ? 950 : 450}
          eventHandlers={
            preview
              ? undefined
              : {
                  click: () => onSelectWarehouse && onSelectWarehouse(warehouse.id),
                }
          }
        >
          {!preview && (
            <Tooltip direction="top" offset={[0, -14]} className="coastflow-tooltip">
              {warehouse.name} ·{' '}
              {warehouse.capacity > 0
                ? `${Math.round((warehouse.current_utilization / warehouse.capacity) * 100)}%`
                : 'Depot'}
            </Tooltip>
          )}
          {!preview && (
            <Popup>
              <div className="space-y-2 p-3.5 text-xs">
                <div>
                  <span className="cmd-label">
                    Distribution Center
                  </span>
                  <h3 className="font-display mt-0.5 text-sm font-bold text-[#eef2f7]">{warehouse.name}</h3>
                </div>
                <div className="font-telemetry text-[#a8b3c4]">
                  {warehouse.current_utilization} / {warehouse.capacity} units
                </div>
              </div>
            </Popup>
          )}
        </Marker>
      ))}

      {trucks.map((truck) => (
        <TruckMarker key={truck.id} truck={truck} preview={preview} />
      ))}

      {vessels.map((vessel) => (
        <VesselMarker
          key={vessel.mmsi}
          vessel={vessel}
          isSelected={vessel.mmsi === selectedMmsi}
          onSelect={onSelectVessel}
          onViewCargoLayout={onViewCargoLayout}
          preview={preview}
        />
      ))}
    </MapContainer>
  )
}
