import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Navigation, Ship } from 'lucide-react'
import { ShipClassLogo } from './MaritimeIcons'

export default function VesselFeed({
  vessels,
  selectedMmsi,
  connectionStatus,
  onSelectVessel,
  className = '',
}) {
  const [open, setOpen] = useState(true)

  return (
    <aside
      aria-label="Live Vessel Feed"
      className={`maritime-glass w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden lg:w-80 ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50/80 dark:text-[#eef2f7] dark:hover:bg-[#1a212b]/80"
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            {connectionStatus === 'connected' && (
              <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-[#00e5c7] opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                connectionStatus === 'connected'
                  ? 'live-dot bg-[#00e5c7]'
                  : connectionStatus === 'connecting'
                    ? 'live-dot bg-[#ffb020]'
                    : 'bg-[#ff4d4d]'
              }`}
            />
          </span>
          <Ship className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
          <span className="font-display">Live Vessel Feed</span>
          <span className="font-telemetry rounded bg-teal-500/10 px-1.5 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-[#00e5c7]/12 dark:text-[#00e5c7]">
            {vessels.length}
          </span>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
        ) : (
          <ChevronUp className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
        )}
      </button>

      {open && (
        <div className="max-h-[min(12rem,34vh)] divide-y divide-slate-200/70 overflow-y-auto border-t border-slate-200/80 dark:divide-white/[0.06] dark:border-white/[0.07]">
          {vessels.length === 0 ? (
            <div className="relative flex flex-col items-center justify-center overflow-hidden p-5 text-center">
              <div aria-hidden="true" className="cmd-shimmer pointer-events-none absolute inset-0 opacity-50" />
              <div className="relative mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-500 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#7a8699]">
                <Ship className="h-4 w-4" />
              </div>
              <div className="font-display relative text-xs font-semibold text-slate-800 dark:text-[#eef2f7]">
                {connectionStatus === 'connected'
                  ? 'No active vessel pings'
                  : 'Awaiting AIS stream'}
              </div>
              <p className="relative mt-0.5 text-[11px] text-slate-500 dark:text-[#7a8699]">
                {connectionStatus === 'connected'
                  ? 'Waiting for next telemetry report...'
                  : 'Connecting to /ws/vessels telemetry...'}
              </p>
            </div>
          ) : (
            vessels.map((vessel) => {
              const isSelected = vessel.mmsi === selectedMmsi
              return (
                <button
                  key={vessel.mmsi}
                  type="button"
                  onClick={() => onSelectVessel(vessel.mmsi)}
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-[#1a212b]/85 ${
                    isSelected
                      ? 'border-l-[3px] border-l-teal-500 bg-teal-500/10 dark:border-l-[#00e5c7] dark:bg-[#00e5c7]/[0.08]'
                      : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5 pr-2">
                    <ShipClassLogo vessel={vessel} size={30} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-[#eef2f7]">
                        {vessel.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-[#7a8699]">
                        {vessel.origin_port
                          ? `${vessel.origin_port} → ${vessel.destination_port || ''}`
                          : (vessel.destination_port || `MMSI ${vessel.mmsi}`)}
                      </div>
                      {(vessel.departure_time || vessel.eta) && (
                        <div className="font-telemetry truncate text-[10px] text-slate-500 dark:text-[#7a8699]">
                          {vessel.departure_time
                            ? `Dep ${new Date(vessel.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                            : ''}
                          {vessel.departure_time && vessel.eta ? ' · ' : ''}
                          {vessel.eta
                            ? `${vessel.status === 'arrived' ? 'Arr' : 'ETA'} ${new Date(vessel.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                            : ''}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="font-telemetry shrink-0 text-right text-[11px]">
                    <div className="telemetry-value font-semibold">
                      {vessel.speed != null ? `${Number(vessel.speed).toFixed(1)} kn` : '--'}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-slate-500 dark:text-[#7a8699]">
                      <Navigation
                        className="h-2.5 w-2.5"
                        style={{ transform: `rotate(${vessel.heading || 0}deg)` }}
                      />
                      <span>{vessel.heading != null ? `${Math.round(vessel.heading)}°` : '--'}</span>
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      )}
    </aside>
  )
}
