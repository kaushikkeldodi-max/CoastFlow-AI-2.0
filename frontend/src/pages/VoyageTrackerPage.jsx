import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clock3, CloudSun, Compass, MapPin, Route, Ship, Wind } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { CardSkeleton, EmptyState, ErrorState } from '../components/StateFeedback'
import { ShipClassLogo } from '../components/MaritimeIcons'
import { useCoastFlow } from '../store/CoastFlowContext'
import api from '../lib/api'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

function formatDate(value) {
  if (!value) return 'Not available'
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

function Metric({ label, value, tone = 'text-slate-900 dark:text-[#eef2f7]', icon: Icon }) {
  return (
    <div className="maritime-card p-4">
      <div className="cmd-label flex items-center gap-2">
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />}
        {label}
      </div>
      <div className={`font-telemetry mt-2 text-sm font-bold ${tone}`}>{value}</div>
    </div>
  )
}

export default function VoyageTrackerPage() {
  const { vessels } = useCoastFlow()
  const [searchParams] = useSearchParams()
  const queryMmsi = searchParams.get('mmsi')

  const [selectedMmsi, setSelectedMmsi] = useState(queryMmsi || vessels[0]?.mmsi || '')
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (queryMmsi) {
      setSelectedMmsi(queryMmsi)
    } else if (!selectedMmsi && vessels[0]?.mmsi) {
      setSelectedMmsi(vessels[0].mmsi)
    }
  }, [queryMmsi, vessels, selectedMmsi])

  const loadForecast = async () => {
    if (!selectedMmsi) return
    setLoading(true)
    setError(null)
    try {
      const payload = await api.getVoyageForecast(selectedMmsi)
      setForecast(payload)
    } catch (loadError) {
      setError(loadError.message)
      setForecast(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadForecast()
  }, [selectedMmsi])

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Voyage Tracker"
          description="Live vessel positioning, stored leg departure/arrival schedules, delay estimates, and weather exposure."
          breadcrumbs={[{ label: 'Voyage Tracker' }]}
          icon={Compass}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="maritime-card p-5">
        <label className="cmd-label block max-w-xl">
          Tracked Vessel
          <select
            value={selectedMmsi}
            onChange={(event) => setSelectedMmsi(event.target.value)}
            className="maritime-input mt-2 w-full py-2.5 text-sm font-normal"
          >
            <option value="">Select a vessel</option>
            {vessels.map((vessel) => (
              <option key={vessel.mmsi} value={vessel.mmsi}>
                {vessel.name} · MMSI {vessel.mmsi}
              </option>
            ))}
          </select>
        </label>
      </motion.div>

      {!selectedMmsi && (
        <motion.div variants={staggerItem}>
          <EmptyState
            icon={Ship}
            title="Waiting for live vessel telemetry"
            description="Select an active vessel once telemetry streams connect to inspect its voyage forecast."
          />
        </motion.div>
      )}

      {loading && <CardSkeleton count={4} />}

      {error && (
        <ErrorState
          title="Voyage forecast unavailable"
          message={error}
          onRetry={loadForecast}
        />
      )}

      {forecast && !loading && (
        <>
          <motion.div
            variants={staggerItem}
            className="maritime-card maritime-card-live flex flex-wrap items-center gap-4 p-5"
          >
            <ShipClassLogo vessel={forecast.vessel} size={44} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                  {forecast.vessel.name}
                </h2>
                <StatusBadge status={forecast.vessel.status || 'underway'} pulse={forecast.vessel.status !== 'arrived'} />
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-[#7a8699]">
                {forecast.vessel.origin_port
                  ? `${forecast.vessel.origin_port} → ${forecast.vessel.destination_port || 'Destination not reported'}`
                  : (forecast.vessel.destination_port || 'Destination not reported')}{' '}
                · {forecast.tracking_status === 'live' ? 'Live tracking' : 'Cached data'}
              </div>
            </div>
            <div className="font-telemetry telemetry-value flex items-center gap-2 text-xs">
              <MapPin className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" />
              {Number(forecast.vessel.lat).toFixed(3)}°N, {Number(forecast.vessel.lon).toFixed(3)}°E
            </div>
          </motion.div>

          <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Estimated arrival" value={formatDate(forecast.arrival.estimated_at)} tone="telemetry-value" icon={Clock3} />
            <Metric
              label="Arrival delay"
              value={`${forecast.arrival.delay_hours.toFixed(2)} hours`}
              tone={forecast.arrival.delay_hours > 0 ? 'text-amber-600 dark:text-[#ffb020]' : 'text-teal-700 dark:text-[#00e5c7]'}
              icon={Route}
            />
            <Metric label="Recorded departure" value={formatDate(forecast.departure.estimated_at)} icon={Clock3} />
            <Metric
              label="Departure delay"
              value={`${forecast.departure.delay_hours.toFixed(2)} hours`}
              tone={forecast.departure.delay_hours > 0 ? 'text-amber-600 dark:text-[#ffb020]' : 'text-teal-700 dark:text-[#00e5c7]'}
              icon={Ship}
            />
          </motion.div>

          <motion.div variants={staggerItem} className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
            <article className="maritime-card p-5">
              <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                <CloudSun className="h-5 w-5 text-slate-500 dark:text-[#7a8699]" />
                Weather Outlook
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-[#a8b3c4]">
                {forecast.weather.summary}
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-[#7a8699]">
                <Wind className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
                Risk score:{' '}
                <span
                  className={`font-telemetry font-bold ${
                    forecast.weather.risk_score > 0.6
                      ? 'text-rose-500 dark:text-[#ff4d4d]'
                      : forecast.weather.risk_score > 0.25
                        ? 'text-amber-500 dark:text-[#ffb020]'
                        : 'text-teal-600 dark:text-[#00e5c7]'
                  }`}
                >
                  {forecast.weather.risk_score.toFixed(2)}
                </span>
              </div>
              {forecast.weather.events.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {forecast.weather.events.map((event, index) => (
                    <span
                      key={`${event.type}-${index}`}
                      className="font-telemetry rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:border-[#ffb020]/30 dark:bg-[#ffb020]/10 dark:text-[#ffb020]"
                    >
                      {event.type} · {event.severity}
                    </span>
                  ))}
                </div>
              )}
            </article>

            <article className="maritime-card p-5">
              <div className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Live Movement</div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <Metric label="Speed" value={`${Number(forecast.vessel.speed || 0).toFixed(1)} kn`} tone="telemetry-value" icon={Wind} />
                <Metric label="Heading" value={`${Math.round(forecast.vessel.heading || 0)}°`} icon={Route} />
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-[#7a8699]">
                {forecast.estimate_note}
              </p>
            </article>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}
