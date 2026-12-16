import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, Clock, Compass, Gauge, MapPin, Navigation, PackageCheck, Route, Ship, X } from 'lucide-react'
import useEtaPrediction from '../hooks/useEtaPrediction'
import StatusBadge from './StatusBadge'
import { ShipClassLogo } from './MaritimeIcons'
import { LineSkeleton } from './StateFeedback'
import Button from './ui/Button'
import Tooltip from './ui/Tooltip'
import api from '../lib/api'

const CARGO_SUMMARY_CACHE = new Map()

if (typeof window !== 'undefined') {
  window.addEventListener('coastflow:cargo-updated', (event) => {
    const keys = event?.detail?.keys || (event?.detail?.vesselKey ? [event.detail.vesselKey] : [])
    if (keys.length > 0) {
      keys.forEach((k) => CARGO_SUMMARY_CACHE.delete(String(k)))
    } else {
      CARGO_SUMMARY_CACHE.clear()
    }
  })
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

export default function VesselDetailDrawer({ vessel, onClose, onViewCargoLayout }) {
  const { data: etaData, loading: etaLoading, error: etaError } = useEtaPrediction(vessel?.mmsi || null)
  const mmsiKey = vessel?.mmsi ? String(vessel.mmsi) : null
  const [cargoSummary, setCargoSummary] = useState(() =>
    mmsiKey ? CARGO_SUMMARY_CACHE.get(mmsiKey) || null : null,
  )

  useEffect(() => {
    if (!mmsiKey) {
      setCargoSummary(null)
      return undefined
    }
    const cached = CARGO_SUMMARY_CACHE.get(mmsiKey)
    if (cached) {
      setCargoSummary(cached)
    }

    let cancelled = false
    api
      .getCargoSummary(mmsiKey)
      .then((payload) => {
        CARGO_SUMMARY_CACHE.set(mmsiKey, payload)
        if (!cancelled) setCargoSummary(payload)
      })
      .catch(() => {
        if (!cancelled && !cached) setCargoSummary(null)
      })
    return () => {
      cancelled = true
    }
  }, [mmsiKey])

  if (!vessel) return null

  return (
    <aside
      aria-label={`Details for ${vessel.name}`}
      className="maritime-glass flex w-[min(20rem,calc(100vw-1.5rem))] max-h-full flex-col overflow-hidden sm:w-80 lg:w-96"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/[0.07]">
        <div className="flex min-w-0 items-center gap-3">
          <ShipClassLogo vessel={vessel} size={40} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-telemetry telemetry-value text-[11px] font-semibold uppercase tracking-wider">
                MMSI {vessel.mmsi}
              </span>
              <StatusBadge status={vessel.status || 'underway'} pulse={vessel.status !== 'arrived'} />
            </div>
            <h2 className="font-display mt-1 truncate text-base font-bold text-slate-900 dark:text-[#eef2f7]">
              {vessel.name}
            </h2>
          </div>
        </div>
        <Tooltip content="Close vessel details" side="left">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vessel details"
            className="rounded-lg p-1 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]"
          >
            <X className="h-4 w-4" />
          </button>
        </Tooltip>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {/* Speed & Course */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-white/[0.07] dark:bg-[#07090d]/90">
            <div className="cmd-label flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Speed
            </div>
            <div className="font-telemetry telemetry-value mt-1 text-base font-bold">
              {vessel.speed != null ? `${Number(vessel.speed).toFixed(1)} kn` : 'N/A'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-white/[0.07] dark:bg-[#07090d]/90">
            <div className="cmd-label flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Course / Heading
            </div>
            <div className="font-telemetry mt-1 flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-[#eef2f7]">
              <Navigation
                className="h-3.5 w-3.5 text-teal-600 dark:text-[#00e5c7]"
                style={{ transform: `rotate(${vessel.heading || 0}deg)` }}
              />
              {vessel.heading != null ? `${Math.round(vessel.heading)}°` : 'N/A'}
            </div>
          </div>
        </div>

        {/* Route & Voyage Timing */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5 dark:border-white/[0.07] dark:bg-[#07090d]/90">
          <div>
            <div className="cmd-label flex items-center gap-1.5">
              <Route className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Voyage Route
            </div>
            <div className="font-display mt-1 font-medium text-slate-900 dark:text-[#eef2f7]">
              {vessel.origin_port
                ? `${vessel.origin_port} → ${vessel.destination_port || 'Not Reported'}`
                : (vessel.destination_port || 'Not Reported')}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2.5 dark:border-white/[0.06]">
            <div>
              <div className="cmd-label">Departure</div>
              <div className="font-telemetry mt-0.5 text-[11px] font-medium text-slate-800 dark:text-[#a8b3c4]">
                {formatTimestamp(vessel.departure_time)}
              </div>
            </div>
            <div>
              <div className="cmd-label">
                {vessel.status === 'arrived' ? 'Arrived' : 'Est. Arrival'}
              </div>
              <div className="font-telemetry telemetry-value mt-0.5 text-[11px] font-medium">
                {formatTimestamp(vessel.eta)}
              </div>
            </div>
          </div>
        </div>

        {/* ETA Prediction (XGBoost) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5 dark:border-white/[0.07] dark:bg-[#07090d]/90">
          <div className="cmd-label flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-[#ffb020]" />
            ML ETA Delay Prediction
          </div>
          {etaLoading && <LineSkeleton lines={2} className="pt-1" />}
          {etaError && <div className="text-xs text-rose-500 dark:text-[#ff4d4d]">Unavailable: {etaError}</div>}
          {etaData && (
            <div className="flex items-center justify-between pt-0.5">
              <div>
                <div
                  className={`font-telemetry text-sm font-bold ${
                    etaData.predicted_delay_hours > 0.5
                      ? 'text-amber-600 dark:text-[#ffb020]'
                      : 'text-slate-900 dark:text-[#eef2f7]'
                  }`}
                >
                  {etaData.predicted_delay_hours.toFixed(2)} h
                </div>
                <div className="text-[10px] text-slate-500 dark:text-[#7a8699]">Predicted delay</div>
              </div>
              <div className="text-right">
                <div className="font-telemetry telemetry-value text-sm font-bold">
                  {(etaData.confidence_score * 100).toFixed(0)}%
                </div>
                <div className="text-[10px] text-slate-500 dark:text-[#7a8699]">Model confidence</div>
              </div>
            </div>
          )}
        </div>

        {/* Cargo Allocation Summary */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-white/[0.07] dark:bg-[#07090d]/90">
          <div className="flex items-center justify-between">
            <div className="cmd-label flex items-center gap-1.5">
              <PackageCheck className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Cargo Onboard
            </div>
            {cargoSummary && (
              <span className="font-telemetry telemetry-value text-xs font-bold">
                {cargoSummary.totals?.loaded_slots_count ?? cargoSummary.total_slots_loaded ?? cargoSummary.loaded_slots ?? 0}{' '}
                containers
              </span>
            )}
          </div>
          {cargoSummary?.by_cargo_type?.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {cargoSummary.by_cargo_type.map((row) => (
                <span
                  key={row.type}
                  className="font-telemetry rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#a8b3c4]"
                >
                  {row.type}: {row.assigned_slots ?? row.input_quantity ?? 0}
                </span>
              ))}
            </div>
          ) : cargoSummary?.by_type && Object.keys(cargoSummary.by_type).length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(cargoSummary.by_type).map(([type, count]) => (
                <span
                  key={type}
                  className="font-telemetry rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#a8b3c4]"
                >
                  {type}: {count}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#7a8699]">
              Open 3D bay viewer to inspect container slots and cargo placement.
            </p>
          )}
        </div>

        {/* Position footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7a8699]">
          <span className="font-telemetry telemetry-value inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-teal-600 dark:text-[#00e5c7]" />
            {Number(vessel.lat).toFixed(4)}°N, {Number(vessel.lon).toFixed(4)}°E
          </span>
          {vessel.last_updated && (
            <span className="font-telemetry">{new Date(vessel.last_updated).toLocaleTimeString()}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 border-t border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-[#07090d]/80">
        {onViewCargoLayout && (
          <Button
            variant="primary"
            size="md"
            onClick={() => onViewCargoLayout(vessel)}
            className="flex-1"
          >
            <Box className="h-3.5 w-3.5" />
            View Cargo Layout
          </Button>
        )}
        <Button
          as={Link}
          to={`/voyage-tracker?mmsi=${vessel.mmsi}`}
          variant="secondary"
          size="md"
        >
          <Ship className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
          Voyage
        </Button>
      </div>
    </aside>
  )
}
