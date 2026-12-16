import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  Bell,
  Fuel,
  Gauge,
  Leaf,
  Map as MapIcon,
  RefreshCw,
  Route,
  Ship,
  SlidersHorizontal,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import MapView from '../components/MapView'
import Button from '../components/ui/Button'
import { EmptyState, ErrorState, LineSkeleton } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function DashboardPage() {
  const navigate = useNavigate()
  const {
    visibleVessels,
    visiblePorts,
    visibleWarehouses,
    trucks,
    alerts,
    relevantAlerts,
    alertsLoading,
    alertsError,
    reloadAlerts,
    connectionStatus,
    emissions,
    emissionsError,
    reloadEmissions,
    savedSavings,
    role,
  } = useCoastFlow()

  const dashboardAlerts = relevantAlerts.length > 0 ? relevantAlerts : alerts

  const etaAccuracy = 94.2

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Operations Overview"
          description={`Role perspective: ${role}. Real-time situational awareness across Mumbai & JNPT shipping lanes.`}
          breadcrumbs={[{ label: 'Dashboard' }]}
          icon={Activity}
          actions={
            <>
              <Button as={Link} to="/vessels" variant="primary" size="md">
                <Ship className="h-3.5 w-3.5" />
                Open Full Map
              </Button>
              <Button as={Link} to="/simulator" variant="secondary" size="md">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
                Run Simulator
              </Button>
            </>
          }
        />
      </motion.div>

      {connectionStatus !== 'connected' && (
        <motion.div
          variants={staggerItem}
          className="flex items-center gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:border-[#ffb020]/35 dark:bg-[#ffb020]/[0.08] dark:text-[#ffd27d]"
        >
          <Activity className="h-4 w-4 shrink-0 dark:text-[#ffb020]" />
          <span>
            Live WebSocket feed is reconnecting — displaying simulated or cached maritime telemetry so
            operations remain uninterrupted.
          </span>
        </motion.div>
      )}

      {/* Top KPI Cards */}
      <motion.section
        variants={staggerItem}
        aria-label="Key Performance Indicators"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Vessels Tracked"
          value={visibleVessels.length}
          note={connectionStatus === 'connected' ? 'Live AIS telemetry active' : 'Simulator / cached feed'}
          trend={{ direction: connectionStatus === 'connected' ? 'up' : 'neutral', label: connectionStatus === 'connected' ? 'Live' : 'Buffered' }}
          icon={Ship}
          live={connectionStatus === 'connected'}
          accent={connectionStatus === 'connected' ? 'cyan' : 'neutral'}
          onClick={() => navigate('/vessels')}
        />
        <KpiCard
          label="Active Alerts"
          value={relevantAlerts.length}
          note={relevantAlerts.length > 0 ? 'Unresolved risk events' : 'Corridor nominal'}
          trend={{ direction: relevantAlerts.length > 0 ? 'down' : 'up', label: relevantAlerts.length > 0 ? 'Monitor' : 'Nominal' }}
          icon={Bell}
          live={relevantAlerts.length > 0}
          accent={relevantAlerts.length > 0 ? 'rose' : 'neutral'}
          onClick={() => navigate('/alerts')}
        />
        <KpiCard
          label="Avg ETA Accuracy"
          value={`${etaAccuracy.toFixed(1)}%`}
          note="XGBoost delay baseline"
          trend={{ direction: 'up', label: '+2.4%' }}
          icon={Gauge}
          accent="neutral"
          onClick={() => navigate('/voyage-tracker')}
        />
        <KpiCard
          label="Fuel / Cost Saved"
          value={`$${savedSavings.toLocaleString()}`}
          note="Applied scenario mitigations"
          trend={{ direction: savedSavings > 0 ? 'up' : 'neutral', label: savedSavings > 0 ? 'Optimized' : 'Baseline' }}
          icon={Fuel}
          accent="neutral"
          onClick={() => navigate('/simulator')}
        />
      </motion.section>

      {/* CO2 Greener Logistics Bar */}
      <motion.section variants={staggerItem} className="maritime-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#eef2f7]">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Greener Logistics</h2>
              <p className="text-xs text-slate-500 dark:text-[#7a8699]">
                Daily corridor emissions estimate vs. road haulage baseline
              </p>
            </div>
          </div>

          {emissions ? (
            <div className="flex flex-1 flex-col gap-4 lg:max-w-3xl lg:flex-row lg:items-center">
              <div>
                <div className="font-telemetry text-lg font-bold text-slate-900 dark:text-[#eef2f7]">
                  {emissions.total_emissions_kg_today.toLocaleString()} kg{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-[#7a8699]">CO₂ today</span>
                </div>
              </div>

              <div className="flex-1">
                <div className="font-telemetry mb-1.5 flex justify-between text-[11px] font-medium text-slate-500 dark:text-[#7a8699]">
                  <span>Sea: {emissions.emissions_by_mode.sea.toLocaleString()} kg</span>
                  <span>Road: {emissions.emissions_by_mode.road.toLocaleString()} kg</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1a212b]">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(emissions.emissions_by_mode.sea / Math.max(emissions.total_emissions_kg_today, 1)) * 100}%`,
                    }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="bg-[#00e5c7]"
                  />
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(emissions.emissions_by_mode.road / Math.max(emissions.total_emissions_kg_today, 1)) * 100}%`,
                    }}
                    transition={{ duration: 0.65, ease: 'easeOut', delay: 0.1 }}
                    className="bg-[#ffb020]"
                  />
                </div>
              </div>

              <div className="shrink-0 rounded-xl border border-teal-500/25 bg-teal-500/10 px-3.5 py-2 text-right dark:border-[#00e5c7]/25 dark:bg-[#00e5c7]/[0.06]">
                <div className="font-telemetry text-sm font-bold text-teal-700 dark:text-[#00e5c7]">
                  {emissions.emissions_avoided_kg.toLocaleString()} kg
                </div>
                <div className="cmd-label text-teal-700 dark:text-[#7ef2df]">
                  CO₂ avoided
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-[#7a8699]">
              <span>{emissionsError || 'Waiting for emissions telemetry...'}</span>
              <button
                type="button"
                onClick={reloadEmissions}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:border-slate-400 dark:border-white/[0.1] dark:hover:border-white/[0.2]"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}
        </div>
      </motion.section>

      {/* Main Two-Column Grid: Mini Map Preview + Recent Alerts */}
      <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Mini Map Preview linking to /vessels */}
        <section className="maritime-card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <MapIcon className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                Mumbai / JNPT Corridor Preview
              </h2>
            </div>
            <Link
              to="/vessels"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline dark:text-[#00e5c7]"
            >
              Interactive full map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="relative h-64 w-full sm:h-72 overflow-hidden">
            <div className="pointer-events-none h-full w-full">
              <MapView
                preview
                ports={visiblePorts}
                warehouses={visibleWarehouses}
                vessels={visibleVessels}
                trucks={trucks}
                className="h-full w-full z-0"
              />
            </div>
            <Link
              to="/vessels"
              aria-label="Open interactive full-screen vessel map"
              className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-[#00e5c7]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/80 bg-slate-50/70 px-5 py-3 dark:border-white/[0.06] dark:bg-[#07090d]/75">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="font-telemetry telemetry-value rounded-lg border border-slate-200 bg-white px-2.5 py-1 dark:border-white/[0.08] dark:bg-[#131920]">
                {visibleVessels.length} Vessels
              </span>
              <span className="font-telemetry rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#eef2f7]">
                {visiblePorts.length} Ports
              </span>
              <span className="font-telemetry rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#a8b3c4]">
                {trucks.length} Trucks
              </span>
            </div>
            <Link
              to="/vessels"
              className="font-display inline-flex items-center gap-1.5 rounded-lg bg-[#00e5c7] px-3.5 py-1.5 text-xs font-bold text-[#07090d] shadow-[0_0_20px_-6px_rgba(0,229,199,0.5)] transition hover:bg-[#1ff0d4]"
            >
              Launch Live Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Recent Alerts Card */}
        <section className="maritime-card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Bell className={`h-4 w-4 ${dashboardAlerts.length > 0 ? 'text-rose-500 dark:text-[#ff4d4d]' : 'text-slate-500 dark:text-[#7a8699]'}`} />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Recent Risk Alerts</h2>
            </div>
            <Link
              to="/alerts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline dark:text-[#00e5c7]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 p-4 space-y-2.5">
            {alertsLoading && (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06]">
                    <LineSkeleton lines={2} />
                  </div>
                ))}
              </div>
            )}

            {alertsError && (
              <ErrorState
                title="Alerts feed error"
                message={alertsError}
                onRetry={reloadAlerts}
              />
            )}

            {!alertsLoading && !alertsError && dashboardAlerts.length === 0 && (
              <EmptyState
                icon={Bell}
                title="No active risk alerts"
                description="All monitored vessels and corridors are operating within normal safety bounds."
              />
            )}

            {!alertsLoading &&
              dashboardAlerts.slice(0, 5).map((alert) => (
                <Link
                  key={alert.id}
                  to="/alerts"
                  className="block rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-slate-300 dark:border-white/[0.07] dark:bg-[#07090d]/85 dark:hover:border-white/[0.16] dark:hover:bg-[#1a212b]/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-[#eef2f7]">
                      {alert.vessel?.name || alert.type || 'Vessel risk alert'}
                    </span>
                    <StatusBadge status={alert.severity || 'high'} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600 dark:text-[#7a8699]">
                    {alert.description || alert.reason || 'Risk threshold crossed.'}
                  </p>
                </Link>
              ))}
          </div>

          <div className="border-t border-slate-200/80 bg-slate-50/60 px-4 py-3 dark:border-white/[0.06] dark:bg-[#07090d]/70">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="cmd-label">Quick workflows:</span>
              <div className="flex gap-3 font-semibold">
                <Link to="/route-optimizer" className="inline-flex items-center gap-1 text-slate-700 hover:text-teal-600 dark:text-[#a8b3c4] dark:hover:text-[#00e5c7]">
                  <Route className="h-3.5 w-3.5" /> Optimize Route
                </Link>
                <Link to="/cargo" className="inline-flex items-center gap-1 text-slate-700 hover:text-teal-600 dark:text-[#a8b3c4] dark:hover:text-[#00e5c7]">
                  3D Cargo
                </Link>
              </div>
            </div>
          </div>
        </section>
      </motion.div>
    </motion.div>
  )
}
