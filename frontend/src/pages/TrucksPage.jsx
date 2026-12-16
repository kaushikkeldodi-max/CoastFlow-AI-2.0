import React, { useMemo, useState } from 'react'
import { Clock, MapPin, Navigation, Search, Truck } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { ContainerTruckLogo } from '../components/MaritimeIcons'
import { EmptyState } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function TrucksPage() {
  const { trucks, trucksConnectionStatus } = useCoastFlow()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return trucks.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter
      const hay = `${t.name} ${t.origin_port || ''} ${t.destination_warehouse?.name || ''} ${t.cargo?.type || ''}`.toLowerCase()
      return matchesStatus && (!q || hay.includes(q))
    })
  }, [trucks, statusFilter, search])

  const enRouteCount = trucks.filter((t) => t.status === 'en_route').length
  const deliveredCount = trucks.filter((t) => t.status === 'delivered').length
  const avgSpeed =
    trucks.length > 0
      ? trucks.reduce((acc, t) => acc + Number(t.speed || 0), 0) / trucks.length
      : 0

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Inland Trucks Fleet"
          description="Live container drayage dispatch connecting JNPT / Mumbai ports to inland distribution hubs."
          breadcrumbs={[{ label: 'Trucks Fleet' }]}
          icon={Truck}
          actions={<StatusBadge status={trucksConnectionStatus} pulse={trucksConnectionStatus === 'connected'} />}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Fleet" value={trucks.length} note="Streaming over /ws/trucks" icon={Truck} live={trucksConnectionStatus === 'connected'} accent={trucksConnectionStatus === 'connected' ? 'cyan' : 'neutral'} />
        <KpiCard label="En Route" value={enRouteCount} note="Highway transit legs" icon={Navigation} accent="amber" />
        <KpiCard label="Delivered" value={deliveredCount} note="At warehouse dock" icon={MapPin} accent="neutral" />
        <KpiCard label="Avg Fleet Speed" value={`${avgSpeed.toFixed(1)} km/h`} note="Live GPS estimate" icon={Clock} accent="neutral" />
      </motion.div>

      <motion.div variants={staggerItem} className="maritime-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-[14rem] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7a8699]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by truck ID, cargo, origin, or warehouse..."
            aria-label="Filter trucks"
            className="maritime-input w-full py-2 pl-9 pr-3"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'en_route', label: 'En Route' },
            { id: 'delivered', label: 'Delivered' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'border border-teal-500/35 bg-teal-500/10 text-teal-700 dark:border-[#00e5c7]/35 dark:bg-[#00e5c7]/10 dark:text-[#00e5c7]'
                  : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/[0.08] dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </motion.div>

      {filtered.length === 0 ? (
        <motion.div variants={staggerItem}>
          <EmptyState
            icon={Truck}
            title={trucks.length === 0 ? 'Waiting for truck telemetry updates' : 'No matching trucks'}
            description={
              trucks.length === 0
                ? 'Connecting to /ws/trucks WebSocket simulator for inland container dispatches.'
                : 'Clear or adjust your status or search filters.'
            }
          />
        </motion.div>
      ) : (
        <motion.div variants={staggerItem}>
          {/* Responsive Desktop Table */}
          <div className="hidden maritime-card overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200/80 bg-slate-100/70 text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:border-white/[0.06] dark:bg-[#07090d] dark:text-[#7a8699]">
                  <tr>
                    <th className="px-5 py-3.5">Truck</th>
                    <th className="px-4 py-3.5">Cargo</th>
                    <th className="px-4 py-3.5">Origin Port → Warehouse</th>
                    <th className="px-4 py-3.5">Speed</th>
                    <th className="px-4 py-3.5">ETA</th>
                    <th className="px-4 py-3.5">Coordinates</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                  {filtered.map((truck) => (
                    <tr key={truck.id} className="transition hover:bg-slate-50/70 dark:hover:bg-[#1a212b]/50">
                      <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-[#eef2f7]">
                        <div className="flex items-center gap-2.5">
                          <ContainerTruckLogo status={truck.status} size={30} className="shrink-0" />
                          <span>{truck.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-[#a8b3c4]">
                        {truck.cargo ? `${truck.cargo.type} (${truck.cargo.quantity} ${truck.cargo.unit})` : 'General cargo'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-[#a8b3c4]">
                        {truck.origin_port || 'JNPT'} →{' '}
                        <span className="font-medium text-slate-900 dark:text-[#eef2f7]">
                          {truck.destination_warehouse?.name || 'Warehouse'}
                        </span>
                      </td>
                      <td className="font-telemetry telemetry-value px-4 py-3.5 font-semibold">
                        {Number(truck.speed || 0).toFixed(1)} km/h
                      </td>
                      <td className="font-telemetry px-4 py-3.5 text-slate-600 dark:text-[#a8b3c4]">
                        {truck.eta ? new Date(truck.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                      </td>
                      <td className="font-telemetry telemetry-value px-4 py-3.5 text-[11px]">
                        {Number(truck.current_lat).toFixed(3)}°N, {Number(truck.current_lon).toFixed(3)}°E
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={truck.status || 'en_route'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Layout */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((truck) => (
              <article key={truck.id} className="maritime-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ContainerTruckLogo status={truck.status} size={34} className="shrink-0" />
                    <div>
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">{truck.name}</h2>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-[#7a8699]">
                        {truck.cargo?.type || 'General cargo'} · {truck.destination_warehouse?.name || 'Warehouse'}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={truck.status || 'en_route'} />
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-2.5 text-xs dark:border-white/[0.06]">
                  <div>
                    <div className="cmd-label">Speed</div>
                    <div className="font-telemetry telemetry-value font-semibold">
                      {Number(truck.speed || 0).toFixed(1)} km/h
                    </div>
                  </div>
                  <div>
                    <div className="cmd-label">ETA</div>
                    <div className="font-telemetry font-semibold text-slate-900 dark:text-[#eef2f7]">
                      {truck.eta ? new Date(truck.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                    </div>
                  </div>
                  <div>
                    <div className="cmd-label">From</div>
                    <div className="truncate font-medium text-slate-700 dark:text-[#a8b3c4]">
                      {truck.origin_port || 'JNPT'}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
