import React, { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, Play, SlidersHorizontal } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'
import api from '../lib/api'
import Button from '../components/ui/Button'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

const SCENARIOS = [
  { value: 'cyclone', label: 'Cyclone Alert', description: 'Reduce vessel speed across approaches and restrict berth operations.' },
  { value: 'port_closure', label: 'Port Closure', description: 'Close a major terminal and reroute inbound vessels to alternate berths.' },
  { value: 'crane_failure', label: 'Crane Failure', description: 'Remove crane handling capacity at the selected port terminal.' },
  { value: 'vessel_bunching', label: 'Vessel Bunching', description: 'Concentrate concurrent arrivals near one harbour channel.' },
  { value: 'demand_spike', label: 'Demand Spike', description: 'Inject surge volume into inland storage warehouses.' },
]

function ComparisonMetric({ label, before, after, suffix = '' }) {
  const delta = after - before
  return (
    <div className="maritime-card p-4">
      <div className="cmd-label">
        {label}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="font-telemetry text-base font-bold text-slate-900 dark:text-[#eef2f7]">
          {before.toFixed(1)} <span className="text-[#7a8699]">→</span> {after.toFixed(1)}{suffix}
        </div>
        <div
          className={`font-telemetry text-xs font-bold ${
            delta > 0 ? 'text-rose-500 dark:text-[#ff4d4d]' : 'text-teal-600 dark:text-[#00e5c7]'
          }`}
        >
          {delta >= 0 ? '+' : ''}
          {delta.toFixed(1)}
        </div>
      </div>
    </div>
  )
}

export default function SimulatorPage() {
  const { visiblePorts, visibleWarehouses, ports, warehouses, applyRecommendation } = useCoastFlow()
  const activePorts = visiblePorts.length ? visiblePorts : ports
  const activeWarehouses = visibleWarehouses.length ? visibleWarehouses : warehouses

  const [scenarioType, setScenarioType] = useState('cyclone')
  const [form, setForm] = useState({
    portId: '',
    warehouseId: '',
    increasePct: 25,
    berthsAffected: 1,
    vesselsAffected: 3,
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [appliedRank, setAppliedRank] = useState(null)

  const selectedScenario = useMemo(
    () => SCENARIOS.find((s) => s.value === scenarioType),
    [scenarioType],
  )

  const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const executeSimulation = async () => {
    setLoading(true)
    setError(null)
    setAppliedRank(null)
    try {
      const parameters = {}
      if (['port_closure', 'crane_failure', 'vessel_bunching'].includes(scenarioType)) {
        parameters.port_id = form.portId || activePorts[0]?.id
      }
      if (scenarioType === 'crane_failure') parameters.berths_affected = Number(form.berthsAffected)
      if (scenarioType === 'vessel_bunching') parameters.vessels_affected = Number(form.vesselsAffected)
      if (scenarioType === 'demand_spike') {
        parameters.warehouse_id = form.warehouseId || activeWarehouses[0]?.id
        parameters.increase_pct = Number(form.increasePct)
      }

      const payload = await api.runSimulation({ scenario_type: scenarioType, parameters })
      setResult(payload)
    } catch (err) {
      setError(err.message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Scenario Simulator"
          description="Run isolated what-if disruption stress tests and apply ranked operational responses."
          breadcrumbs={[{ label: 'Simulator' }]}
          icon={SlidersHorizontal}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-6 xl:grid-cols-[380px_1fr]">
        {/* Configuration Panel */}
        <section className="maritime-card p-5 space-y-4">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Disruption Scenario</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#7a8699]">
              {selectedScenario?.description}
            </p>
          </div>

          <label className="cmd-label block">
            Scenario Type
            <select
              value={scenarioType}
              onChange={(e) => {
                setScenarioType(e.target.value)
                setResult(null)
                setError(null)
              }}
              className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
            >
              {SCENARIOS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          {['port_closure', 'crane_failure', 'vessel_bunching'].includes(scenarioType) && (
            <label className="cmd-label block">
              Target Port
              <select
                value={form.portId}
                onChange={(e) => updateForm('portId', e.target.value)}
                className="maritime-input mt-1.5 w-full py-2.5 text-xs font-normal"
              >
                <option value="">Nearest / default port</option>
                {activePorts.map((port) => (
                  <option key={port.id} value={port.id}>
                    {port.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {scenarioType === 'crane_failure' && (
            <NumberField
              label="Berths affected"
              value={form.berthsAffected}
              onChange={(v) => updateForm('berthsAffected', v)}
            />
          )}

          {scenarioType === 'vessel_bunching' && (
            <NumberField
              label="Vessels affected"
              value={form.vesselsAffected}
              onChange={(v) => updateForm('vesselsAffected', v)}
            />
          )}

          {scenarioType === 'demand_spike' && (
            <>
              <label className="cmd-label block">
                Target Warehouse
                <select
                  value={form.warehouseId}
                  onChange={(e) => updateForm('warehouseId', e.target.value)}
                  className="maritime-input mt-1.5 w-full py-2.5 text-xs font-normal"
                >
                  <option value="">All warehouses</option>
                  {activeWarehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <NumberField
                label="Demand increase (%)"
                value={form.increasePct}
                onChange={(v) => updateForm('increasePct', v)}
              />
            </>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            loading={loading}
            onClick={executeSimulation}
            className="w-full"
          >
            <Play className="h-4 w-4" />
            Run Simulation
          </Button>

          {error && <ErrorState title="Simulation failed" message={error} onRetry={executeSimulation} />}
        </section>

        {/* Results Panel */}
        <section className="space-y-5">
          {!result && !loading && (
            <EmptyState
              icon={SlidersHorizontal}
              title="Ready to simulate coastal disruptions"
              description="Configure scenario parameters on the left and run an isolated impact model against live berth, vessel, and warehouse states."
            />
          )}

          {loading && (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="maritime-card cmd-shimmer h-24 p-4" />
              ))}
            </div>
          )}

          {result && !loading && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <ComparisonMetric label="Average Delay" before={result.before.average_delay_hours} after={result.after.average_delay_hours} suffix=" h" />
                <ComparisonMetric label="Berth Utilization" before={result.before.berth_utilization_pct} after={result.after.berth_utilization_pct} suffix="%" />
                <ComparisonMetric label="Warehouse Overflow Risk" before={result.before.warehouse_overflow_risk_pct} after={result.after.warehouse_overflow_risk_pct} suffix="%" />
                <ComparisonMetric label="Average Weather Risk" before={result.before.average_risk_score} after={result.after.average_risk_score} />
              </div>

              <div className="maritime-card p-5 space-y-2">
                <div className="cmd-label">
                  Impact Summary
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-[#a8b3c4]">
                  {result.summary.map((note) => (
                    <li key={note}>• {note}</li>
                  ))}
                </ul>
              </div>

              <div className="maritime-card p-5 space-y-3">
                <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                  <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-[#ffb020]" />
                  Ranked Response Options
                </div>

                <div className="space-y-3">
                  {result.recommendations.map((rec) => {
                    const isApplied = appliedRank === rec.rank
                    return (
                      <article
                        key={rec.rank}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]/85"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-display text-sm font-semibold text-slate-900 dark:text-[#eef2f7]">
                            <span className="font-telemetry mr-2 text-amber-600 dark:text-[#ffb020]">#{rec.rank}</span>
                            {rec.title}
                          </div>
                          <button
                            type="button"
                            disabled={isApplied}
                            onClick={() => {
                              applyRecommendation(rec)
                              setAppliedRank(rec.rank)
                            }}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              isApplied
                                ? 'border-[#00e5c7]/40 bg-[#00e5c7]/15 text-teal-700 dark:text-[#00e5c7]'
                                : 'border-[#00e5c7]/40 text-teal-700 hover:bg-[#00e5c7]/15 dark:text-[#00e5c7]'
                            }`}
                          >
                            {isApplied && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {isApplied ? 'Applied' : 'Apply Option'}
                          </button>
                        </div>
                        <div className="font-telemetry mt-1.5 text-[11px] text-slate-600 dark:text-[#a8b3c4]">
                          Time: {rec.estimated_time} · Cost: {rec.estimated_cost} · Safety: {rec.safety_tradeoff}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500 dark:text-[#7a8699]">
                          {rec.tradeoff}
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </motion.div>
    </motion.div>
  )
}

function NumberField({ label, value, onChange }) {
  return (
    <label className="cmd-label block">
      {label}
      <input
        type="number"
        min="1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="maritime-input font-telemetry mt-1.5 w-full py-2 text-xs font-normal"
      />
    </label>
  )
}
