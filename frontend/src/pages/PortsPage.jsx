import React from 'react'
import { Link } from 'react-router-dom'
import { Anchor, ArrowRight, MapPin, Route, Ship } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { PortTerminalLogo } from '../components/MaritimeIcons'
import { useCoastFlow } from '../store/CoastFlowContext'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function PortsPage() {
  const { ports, vessels } = useCoastFlow()

  const totalBerths = ports.reduce((acc, p) => acc + (p.total_berths || 0), 0)
  const availableBerths = ports.reduce((acc, p) => acc + (p.available_berths || 0), 0)
  const occupancyPct = totalBerths > 0 ? Math.round(((totalBerths - availableBerths) / totalBerths) * 100) : 0

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Port Terminals & Berth Capacity"
          description="Live berth availability across Jawaharlal Nehru Port, Mumbai Port, NSICT, and BMCT."
          breadcrumbs={[{ label: 'Ports' }]}
          icon={Anchor}
          actions={
            <Link
              to="/route-optimizer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 dark:border-white/[0.1] dark:bg-[#131920] dark:text-[#eef2f7] dark:hover:border-white/[0.2]"
            >
              <Route className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Plan Coastal Route
            </Link>
          }
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Terminals" value={ports.length} note="Mumbai / JNPT cluster" icon={Anchor} accent="neutral" />
        <KpiCard label="Available Berths" value={`${availableBerths} / ${totalBerths}`} note="Open berthing slots" icon={Ship} live accent="cyan" />
        <KpiCard label="Cluster Occupancy" value={`${occupancyPct}%`} note="Occupied terminals share" icon={Anchor} accent={occupancyPct > 75 ? 'amber' : 'neutral'} />
        <KpiCard label="Inbound Traffic" value={vessels.length} note="Tracked fleet count" icon={Ship} accent="neutral" />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-5 md:grid-cols-2">
        {ports.map((port) => {
          const available = port.available_berths ?? 0
          const total = port.total_berths ?? 1
          const occupied = Math.max(0, total - available)
          const occPct = Math.round((occupied / total) * 100)
          const inboundCount = vessels.filter((v) =>
            (v.destination_port || '').toLowerCase().includes(port.code.toLowerCase()) ||
            (v.destination_port || '').toLowerCase().includes(port.id.toLowerCase()),
          ).length

          const healthStatus = occPct >= 80 ? 'high' : occPct >= 60 ? 'medium' : 'arrived'
          const healthLabel = occPct >= 80 ? 'Congested' : occPct >= 60 ? 'Busy' : 'Available'

          return (
            <article key={port.id} className="maritime-card maritime-card-hover p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <PortTerminalLogo port={port} occupancyPct={occPct} size={48} className="shrink-0" />
                  <div className="min-w-0">
                    <span className="font-telemetry telemetry-value text-[11px] font-bold uppercase tracking-wider">
                      {port.code}
                    </span>
                    <h2 className="font-display mt-0.5 truncate text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                      {port.name}
                    </h2>
                  </div>
                </div>
                <StatusBadge status={healthStatus} label={healthLabel} />
              </div>

              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="flex items-center justify-between text-xs">
                  <span className="cmd-label">Berths Available</span>
                  <span className="font-telemetry telemetry-value text-sm font-bold">
                    {port.code} {available} / {total} Berths
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1a212b]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      occPct >= 80 ? 'bg-[#ff4d4d]' : occPct >= 60 ? 'bg-[#ffb020]' : 'bg-[#00e5c7]'
                    }`}
                    style={{ width: `${occPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7a8699]">
                  <span className="font-telemetry">{occPct}% berth occupancy</span>
                  <span className="font-telemetry">{inboundCount} active inbound</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-[#7a8699]">
                <span className="font-telemetry telemetry-value inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
                  {port.lat.toFixed(4)}°N, {port.lon.toFixed(4)}°E
                </span>
                <Link
                  to="/vessels"
                  className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:underline dark:text-[#00e5c7]"
                >
                  View traffic <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          )
        })}
      </motion.div>
    </motion.div>
  )
}
