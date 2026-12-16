import React, { useMemo } from 'react'
import { useCoastFlow } from '../store/CoastFlowContext'

export default function TelemetryTicker() {
  const { vessels, trucks, alerts, relevantAlerts, connectionStatus, streamMode, ports } = useCoastFlow()

  const activeAlertsCount = relevantAlerts.length > 0 ? relevantAlerts.length : alerts.length
  const criticalCount = alerts.filter(
    (a) => String(a.severity || '').toLowerCase() === 'critical',
  ).length
  const enRouteTrucks = trucks.filter((t) => t.status === 'en_route').length
  const totalOpenBerths = ports.reduce((acc, p) => acc + (p.available_berths || 0), 0)

  const items = useMemo(() => {
    const vesselItems = vessels.map((v) => ({
      key: `v-${v.mmsi}`,
      label: v.name?.replace(/^(MV|MSC|SCI|MT)\s+/i, '') || v.mmsi,
      value: `${Number(v.speed || 0).toFixed(1)} kn · ${Math.round(v.heading || 0)}°`,
      tone: v.status === 'arrived' ? 'muted' : 'live',
    }))

    return [
      {
        key: 'fleet',
        label: 'VESSELS',
        value: String(vessels.length).padStart(2, '0'),
        tone: 'live',
      },
      {
        key: 'alerts',
        label: 'ALERTS',
        value: String(activeAlertsCount).padStart(2, '0'),
        tone: criticalCount > 0 ? 'critical' : activeAlertsCount > 0 ? 'amber' : 'neutral',
      },
      {
        key: 'berths',
        label: 'OPEN BERTHS',
        value: String(totalOpenBerths),
        tone: 'neutral',
      },
      {
        key: 'trucks',
        label: 'DRAYAGE EN ROUTE',
        value: `${enRouteTrucks}/${trucks.length}`,
        tone: enRouteTrucks > 0 ? 'amber' : 'neutral',
      },
      {
        key: 'ws',
        label: 'FEED',
        value: `${connectionStatus.toUpperCase()} · ${streamMode === 'aisstream' ? 'AISSTREAM' : 'CORRIDOR SIM'}`,
        tone: connectionStatus === 'connected' ? 'live' : connectionStatus === 'connecting' ? 'amber' : 'critical',
      },
      ...vesselItems,
    ]
  }, [vessels, activeAlertsCount, criticalCount, totalOpenBerths, enRouteTrucks, trucks.length, connectionStatus, streamMode])

  const renderGroup = (prefix) => (
    <div className="flex shrink-0 items-center gap-5 pr-5">
      {items.map((item) => {
        const valueClass =
          item.tone === 'live'
            ? 'text-[#00e5c7]'
            : item.tone === 'amber'
            ? 'text-[#ffb020]'
            : item.tone === 'critical'
            ? 'text-[#ff4d4d]'
            : 'text-slate-700 dark:text-[#b4becb]'

        return (
          <span key={`${prefix}-${item.key}`} className="inline-flex items-center gap-2 whitespace-nowrap text-[10px]">
            <span className="font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-[#5e6a7c]">
              {item.label}
            </span>
            <span className={`font-telemetry font-medium ${valueClass}`}>
              {item.value}
            </span>
            <span className="text-slate-300 dark:text-[#222c3a]" aria-hidden="true">
              /
            </span>
          </span>
        )
      })}
    </div>
  )

  return (
    <div
      aria-label="Live maritime telemetry ticker"
      className="ticker-container relative z-[1010] flex h-7 w-full shrink-0 items-center overflow-hidden border-b border-slate-200/80 bg-slate-100/90 text-[10px] dark:border-white/[0.06] dark:bg-[#090c12]"
    >
      <div className="z-10 flex h-full shrink-0 items-center gap-2 border-r border-slate-200/80 bg-slate-100 px-3 dark:border-white/[0.06] dark:bg-[#0a0e15]">
        <span className="relative flex h-1.5 w-1.5">
          <span
            className={`live-dot inline-flex h-1.5 w-1.5 rounded-full ${
              connectionStatus === 'connected'
                ? 'bg-[#00e5c7]'
                : connectionStatus === 'connecting'
                ? 'bg-[#ffb020]'
                : 'bg-[#ff4d4d]'
            }`}
          />
        </span>
        <span className="font-telemetry text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-600 dark:text-[#8b949e]">
          TELEMETRY
        </span>
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className="ticker-track">
          {renderGroup('a')}
          {renderGroup('b')}
        </div>
      </div>
    </div>
  )
}
