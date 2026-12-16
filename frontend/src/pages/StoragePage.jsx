import React, { useState } from 'react'
import { MapPin, TrendingUp, Warehouse } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiCard from '../components/KpiCard'
import DemandChart from '../components/DemandChart'
import { WarehouseHubLogo } from '../components/MaritimeIcons'
import { EmptyState } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function StoragePage() {
  const { warehouses } = useCoastFlow()
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(warehouses[0]?.id || null)

  const totalCapacity = warehouses.reduce((acc, w) => acc + (w.capacity || 0), 0)
  const totalUsed = warehouses.reduce((acc, w) => acc + (w.current_utilization || 0), 0)
  const overallPct = totalCapacity > 0 ? Math.round((totalUsed / totalCapacity) * 100) : 0

  const selectedWarehouse = warehouses.find((w) => w.id === selectedWarehouseId) || null

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Storage & Demand Forecast"
          description="Inland depot utilization metrics paired with 14-day Prophet cargo volume forecasting."
          breadcrumbs={[{ label: 'Storage' }]}
          icon={Warehouse}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Active Depots" value={warehouses.length} note="Inland distribution hubs" icon={Warehouse} accent="neutral" />
        <KpiCard label="Current Stock" value={`${totalUsed.toLocaleString()} / ${totalCapacity.toLocaleString()}`} note="Aggregate storage units" icon={Warehouse} accent="neutral" />
        <KpiCard label="Cluster Utilization" value={`${overallPct}%`} note="Across monitored depots" icon={TrendingUp} accent={overallPct >= 80 ? 'amber' : 'neutral'} />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Warehouse Cards */}
        <section className="space-y-3">
          <h2 className="cmd-label">
            Select a Depot to Forecast
          </h2>
          {warehouses.length === 0 ? (
            <EmptyState
              icon={Warehouse}
              title="No warehouses configured"
              description="Warehouse inventory nodes appear here once loaded."
            />
          ) : (
            warehouses.map((wh) => {
              const isSelected = wh.id === selectedWarehouseId
              const pct = wh.capacity > 0 ? Math.round((wh.current_utilization / wh.capacity) * 100) : 0
              return (
                <button
                  key={wh.id}
                  type="button"
                  onClick={() => setSelectedWarehouseId(wh.id)}
                  className={`maritime-card maritime-card-hover w-full p-5 text-left ${
                    isSelected ? 'maritime-card-live' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <WarehouseHubLogo warehouse={wh} utilizationPct={pct} size={48} className="shrink-0" />
                      <div className="min-w-0">
                        <h3 className="font-display truncate text-sm font-bold text-slate-900 dark:text-[#eef2f7]">{wh.name}</h3>
                        <div className="font-telemetry telemetry-value mt-1 flex items-center gap-1.5 text-[11px]">
                          <MapPin className="h-3 w-3 text-slate-500 dark:text-[#7a8699]" />
                          {wh.lat.toFixed(4)}°N, {wh.lon.toFixed(4)}°E
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-telemetry text-sm font-bold ${
                        pct >= 80
                          ? 'text-rose-500 dark:text-[#ff4d4d]'
                          : pct >= 60
                            ? 'text-amber-500 dark:text-[#ffb020]'
                            : 'text-slate-900 dark:text-[#eef2f7]'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1a212b]">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 80 ? 'bg-[#ff4d4d]' : pct >= 60 ? 'bg-[#ffb020]' : 'bg-[#00e5c7]'
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="font-telemetry mt-2 text-xs text-slate-500 dark:text-[#7a8699]">
                    {wh.current_utilization.toLocaleString()} / {wh.capacity.toLocaleString()} capacity units
                  </div>
                </button>
              )
            })
          )}
        </section>

        {/* Prophet Demand Forecast Panel */}
        <section className="maritime-card p-5">
          {selectedWarehouse ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <WarehouseHubLogo warehouse={selectedWarehouse} size={42} className="shrink-0" />
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                      {selectedWarehouse.name} — 14-Day Demand Forecast
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#7a8699]">
                      Historical baseline paired with Prophet forecast and upper/lower confidence bounds.
                    </p>
                  </div>
                </div>
              </div>
              <DemandChart warehouseId={selectedWarehouse.id} />
            </>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No depot selected"
              description="Click any warehouse card to load its 14-day Prophet demand forecast."
            />
          )}
        </section>
      </motion.div>
    </motion.div>
  )
}
