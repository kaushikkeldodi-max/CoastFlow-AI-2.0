import React, { useEffect, useMemo, useState } from 'react'
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  AlertTriangle,
  Clock3,
  Fuel,
  Gauge,
  Leaf,
  Loader2,
  MapPinned,
  Navigation,
  Route,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/ui/Button'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

const PORTS = {
  'New Mangalore Port (INIXE)': { lat: 12.9141, lon: 74.856 },
  'Mumbai Port (INBOM)': { lat: 18.9467, lon: 72.844 },
  'Chennai Port (INMAA)': { lat: 13.0827, lon: 80.2707 },
  'Cochin Port (INCOC)': { lat: 9.9312, lon: 76.2673 },
  'Visakhapatnam Port (INVTZ)': { lat: 17.6868, lon: 83.2185 },
  'Kandla Port (INKDL)': { lat: 23.0333, lon: 70.2167 },
}
const GOALS = [
  'Minimum Distance',
  'Minimum Travel Time',
  'Minimum Fuel Consumption',
  'Weather and Risk Avoidance',
  'Minimum Carbon Emissions',
]
const CONDITIONS = {
  'Arabian Sea Calm': [1, 0.16],
  'Arabian Sea Rough': [1.12, 0.78],
  'Moderate Sea Conditions': [1.05, 0.42],
  'High Wind Conditions': [1.1, 0.68],
  'Monsoon Conditions': [1.2, 0.86],
}
const PORT_NAMES = Object.keys(PORTS)
const STORAGE_KEY = 'coastflow-optimized-routes-v1'

function marker(color, label, code = '') {
  const isOrigin = label === 'O'
  const isDest = label === 'D'
  const isDot = label === '•'
  if (isDot) {
    return L.divIcon({
      className: 'coastflow-route-marker',
      html: `<div style="width:14px;height:14px;border-radius:9999px;background:#07090d;border:2px solid #00e5c7;box-shadow:0 0 8px rgba(0,229,199,0.55);display:grid;place-items:center;"><div style="width:4px;height:4px;border-radius:9999px;background:#00e5c7;"></div></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    })
  }
  const svg = isOrigin
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2.5L18.5 18.5L12 15L5.5 18.5L12 2.5Z" fill="#00e5c7" stroke="#eef2f7" stroke-width="1.3"/><rect x="9.5" y="10.5" width="5" height="2.4" rx="0.6" fill="#07090d"/></svg>'
    : isDest
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3.5 9L20.5 6" stroke="#eef2f7" stroke-width="2" stroke-linecap="round"/><path d="M7.5 19L9.5 8L13.5 19" stroke="#ffb020" stroke-width="1.8" stroke-linejoin="round"/><rect x="14.5" y="12.5" width="5" height="3" rx="0.6" fill="#ffb020"/><rect x="4" y="19" width="16" height="2" rx="0.8" fill="#475569"/></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M4 9.5L19.5 6.8" stroke="#cbd5e1" stroke-width="1.7" stroke-linecap="round"/><path d="M7.5 18.5L9.5 8.5L13 18.5" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round"/><rect x="14.5" y="12" width="4.5" height="2.8" rx="0.5" fill="#64748b"/><rect x="4" y="18.5" width="16" height="2" rx="0.8" fill="#334155"/></svg>'

  const badge =
    (isOrigin || isDest) && code
      ? `<span style="background:rgba(7,9,13,0.95);color:#eef2f7;border:1px solid ${color};border-radius:5px;padding:0 4px;font-size:8.5px;font-weight:700;font-family:monospace;line-height:13px;white-space:nowrap;">${code}</span>`
      : ''

  return L.divIcon({
    className: 'coastflow-route-marker',
    html: `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;"><div style="background:linear-gradient(145deg,#131920,#07090d);border:1.5px solid ${color};width:${isOrigin || isDest ? 32 : 26}px;height:${isOrigin || isDest ? 32 : 26}px;border-radius:9px;display:grid;place-items:center;box-shadow:0 4px 12px rgba(0,0,0,0.85)">${svg}</div>${badge}</div>`,
    iconSize: badge ? [52, 48] : [26, 26],
    iconAnchor: badge ? [26, 16] : [13, 13],
  })
}

function nauticalMiles(a, b) {
  const r = 3440.069
  const p = Math.PI / 180
  const dLat = (b.lat - a.lat) * p
  const dLon = (b.lon - a.lon) * p
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(x))
}

function points(a, b, count, bow) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const curve = Math.sin(t * Math.PI) * bow
    return {
      lat: a.lat + (b.lat - a.lat) * t + curve,
      lon: a.lon + (b.lon - a.lon) * t - curve * 0.22,
    }
  })
}

function FitRoute({ route }) {
  const map = useMap()
  useEffect(() => {
    if (route.length > 1) map.fitBounds(route.map((p) => [p.lat, p.lon]), { padding: [30, 30] })
  }, [map, route])
  return null
}

function risk(score) {
  return score >= 0.65 ? 'High' : score >= 0.35 ? 'Medium' : 'Low'
}

function duration(hours) {
  return `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m`
}

function makePlan(originName, destinationName, goal, conditionName, speed) {
  const origin = PORTS[originName]
  const destination = PORTS[destinationName]
  const [conditionFactor, baseRisk] = CONDITIONS[conditionName]
  const base = nauticalMiles(origin, destination)
  const optimizedFactor = goal === 'Minimum Distance' ? 1.04 : goal === 'Weather and Risk Avoidance' ? 1.14 : 1.08
  const alternativeFactor = goal === 'Weather and Risk Avoidance' ? 1.08 : 1.17
  const distance = base * optimizedFactor * conditionFactor
  const alternativeDistance = base * alternativeFactor * conditionFactor
  const effectiveSpeed = Math.max(4, speed * (conditionFactor > 1.08 ? 0.88 : 0.96))
  const hours = distance / effectiveSpeed
  const alternativeHours = alternativeDistance / effectiveSpeed
  const fuel = hours * (8 + speed * 0.55)
  const alternativeFuel = alternativeHours * (8 + speed * 0.55)
  const routeRisk = Math.min(0.98, baseRisk + (goal === 'Weather and Risk Avoidance' ? -0.12 : 0.04))
  const now = new Date()
  const route = points(origin, destination, 7, goal === 'Weather and Risk Avoidance' ? 0.6 : 0.35)
  const alternative = points(origin, destination, 7, goal === 'Weather and Risk Avoidance' ? -0.85 : -0.55)
  const waypoints = route.map((point, i) => ({
    ...point,
    name: i === 0 ? originName.split(' (')[0] : i === route.length - 1 ? destinationName.split(' (')[0] : `Coastal waypoint ${i}`,
    distance: Math.round((distance * i) / (route.length - 1)),
    eta: new Date(now.getTime() + ((hours * i) / (route.length - 1)) * 3600000),
    sea: i === 0 || i === route.length - 1 ? 'Port approach' : conditionName.replace('Arabian Sea ', ''),
  }))
  return {
    originName,
    destinationName,
    goal,
    conditionName,
    speed,
    distance: Math.round(distance * 10) / 10,
    alternativeDistance: Math.round(alternativeDistance * 10) / 10,
    hours,
    alternativeHours,
    fuel: Math.round(fuel),
    alternativeFuel: Math.round(alternativeFuel),
    routeRisk,
    route,
    alternative,
    waypoints,
    eta: new Date(now.getTime() + hours * 3600000),
    createdAt: now.toISOString(),
  }
}

function Metric({ icon: Icon, label, value, sub, live = false }) {
  return (
    <div className={`maritime-card p-4 ${live ? 'maritime-card-live' : ''}`}>
      <div className="cmd-label flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
        {label}
      </div>
      <div className={`font-telemetry mt-1.5 text-xl font-bold ${live ? 'text-teal-700 dark:text-[#00e5c7]' : 'text-slate-900 dark:text-[#eef2f7]'}`}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-500 dark:text-[#7a8699]">{sub}</div>}
    </div>
  )
}

export default function RouteOptimizerPage() {
  const [originName, setOriginName] = useState('New Mangalore Port (INIXE)')
  const [destinationName, setDestinationName] = useState('Mumbai Port (INBOM)')
  const [goal, setGoal] = useState('Weather and Risk Avoidance')
  const [conditionName, setConditionName] = useState('Moderate Sea Conditions')
  const [speed, setSpeed] = useState('12')
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    } catch {
      return []
    }
  })

  const mapRoute = useMemo(
    () => (plan ? [...plan.route, ...plan.alternative] : [PORTS[originName], PORTS[destinationName]]),
    [plan, originName, destinationName],
  )

  function optimize(event) {
    event.preventDefault()
    if (originName === destinationName) {
      setError('Origin and destination must be different ports.')
      return
    }
    setLoading(true)
    setError('')
    window.setTimeout(() => {
      const next = makePlan(originName, destinationName, goal, conditionName, Math.max(1, Number(speed) || 12))
      const nextHistory = [next, ...history].slice(0, 8)
      setPlan(next)
      setHistory(nextHistory)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory))
      setLoading(false)
    }, 380)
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
          title="Coastal Route Optimizer"
          description="Compute intelligent coastal routes around India with risk-aware voyage, fuel, and CO₂ estimates."
          breadcrumbs={[{ label: 'Route Optimizer' }]}
          icon={Route}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <form onSubmit={optimize} className="maritime-card p-5">
          <div className="font-display mb-5 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
            <Navigation className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" />
            Route Configuration
          </div>

          <label className="cmd-label block">
            Origin port
            <select
              value={originName}
              onChange={(e) => setOriginName(e.target.value)}
              className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
            >
              {PORT_NAMES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>

          <label className="cmd-label mt-4 block">
            Destination port
            <select
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
              className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
            >
              {PORT_NAMES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>

          <label className="cmd-label mt-4 block">
            Optimization goal
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
            >
              {GOALS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="cmd-label mt-4 block">
            Maritime conditions
            <select
              value={conditionName}
              onChange={(e) => setConditionName(e.target.value)}
              className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
            >
              {Object.keys(CONDITIONS).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="cmd-label mt-4 block">
            Cruising speed (knots)
            <div className="relative mt-1.5">
              <Gauge className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-[#7a8699]" />
              <input
                type="number"
                min="1"
                max="40"
                step=".5"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                className="maritime-input font-telemetry w-full py-2.5 pl-9 pr-3 text-sm font-normal"
              />
            </div>
          </label>

          <Button type="submit" variant="primary" size="lg" loading={loading} className="mt-6 w-full">
            <Sparkles className="h-4 w-4" />
            Optimize Route
          </Button>

          {error && (
            <div className="mt-3 flex gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:border-[#ff4d4d]/40 dark:bg-[#ff4d4d]/10 dark:text-[#ff9b9b]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-800 dark:border-[#ffb020]/30 dark:bg-[#ffb020]/[0.07] dark:text-[#ffd27d]">
            Estimates use port coordinates, curved coastal geometry, selected conditions, and a
            decision-support model.
          </div>
        </form>

        <div className="maritime-card relative min-h-[470px] overflow-hidden">
          <MapContainer center={[16, 76]} zoom={5} scrollWheelZoom zoomControl={false} className="h-full min-h-[470px] w-full z-0">
            <ZoomControl position="bottomright" />
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              className="dark-map-tiles"
            />
            {PORT_NAMES.map((name) => {
              const codeMatch = name.match(/\(([^)]+)\)/)
              const portCode = codeMatch ? codeMatch[1] : ''
              return (
                <Marker
                  key={name}
                  position={[PORTS[name].lat, PORTS[name].lon]}
                  icon={marker(
                    name === originName ? '#00e5c7' : name === destinationName ? '#ffb020' : '#64748b',
                    name === originName ? 'O' : name === destinationName ? 'D' : 'P',
                    portCode,
                  )}
                >
                  <Tooltip direction="top" offset={[0, -14]} className="coastflow-tooltip">
                    {name}
                  </Tooltip>
                  <Popup>{name}</Popup>
                </Marker>
              )
            })}
            {plan && (
              <>
                <Polyline positions={plan.route.map((p) => [p.lat, p.lon])} pathOptions={{ color: '#00e5c7', weight: 4 }} />
                <Polyline
                  positions={plan.alternative.map((p) => [p.lat, p.lon])}
                  pathOptions={{ color: '#ffb020', weight: 2, dashArray: '8 8' }}
                />
                {plan.waypoints.slice(1, -1).map((p) => (
                  <Marker key={p.name} position={[p.lat, p.lon]} icon={marker('#00e5c7', '•')}>
                    <Popup>
                      {p.name}
                      <br />
                      {p.lat.toFixed(3)}, {p.lon.toFixed(3)}
                    </Popup>
                  </Marker>
                ))}
                <Circle
                  center={[16.1, 73.8]}
                  radius={90000}
                  pathOptions={{
                    color: plan.routeRisk > 0.65 ? '#ff4d4d' : '#ffb020',
                    fillColor: plan.routeRisk > 0.65 ? '#ff4d4d' : '#ffb020',
                    fillOpacity: 0.16,
                  }}
                />
                <Circle
                  center={[12.5, 77.5]}
                  radius={75000}
                  pathOptions={{ color: '#ffb020', fillColor: '#ffb020', fillOpacity: 0.12 }}
                />
                <FitRoute route={mapRoute} />
              </>
            )}
          </MapContainer>

          <div className="maritime-glass absolute left-4 top-4 z-[500] px-3 py-2 text-[11px] text-slate-700 dark:text-[#eef2f7]">
            <div>
              <span className="mr-2 inline-block h-1.5 w-5 rounded-full bg-[#00e5c7]" />
              Optimized route
            </div>
            <div className="mt-1">
              <span className="mr-2 inline-block w-5 border-t-2 border-dashed border-[#ffb020]" />
              Alternative route
            </div>
          </div>
        </div>
      </motion.div>

      {plan && (
        <>
          <motion.div variants={staggerItem} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Metric icon={MapPinned} label="Distance" value={`${plan.distance} NM`} sub={`Alternative ${plan.alternativeDistance} NM`} live />
            <Metric icon={Clock3} label="Voyage time" value={duration(plan.hours)} sub={`ETA ${plan.eta.toLocaleString()}`} />
            <Metric icon={Gauge} label="Recommended speed" value={`${plan.speed} kn`} sub="User planning input" />
            <Metric icon={Fuel} label="Fuel estimate" value={`${plan.fuel} L`} sub="Model estimate" />
            <Metric icon={Leaf} label="CO₂ estimate" value={`${Math.round(plan.fuel * 2.68)} kg`} sub="Fuel × 2.68 kg/L" />
          </motion.div>

          <motion.div variants={staggerItem} className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <article className="maritime-card p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Optimized Voyage Plan</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-[#7a8699]">
                    {plan.originName} → {plan.destinationName}
                  </div>
                </div>
                <StatusBadge
                  status={risk(plan.routeRisk) === 'High' ? 'critical' : risk(plan.routeRisk) === 'Medium' ? 'medium' : 'low'}
                  label={`${risk(plan.routeRisk)} risk`}
                />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-[#a8b3c4]">
                The {plan.goal.toLowerCase()} plan uses the primary coastal track, saving{' '}
                {(plan.alternativeDistance - plan.distance).toFixed(1)} NM and approximately{' '}
                {(plan.alternativeHours - plan.hours).toFixed(1)} hours versus the alternative track.
              </p>
            </article>

            <article className="maritime-card p-5">
              <div className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Route Comparison</div>
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-teal-700 dark:text-[#00e5c7]">Optimized route</span>
                  <span className="font-telemetry telemetry-value">
                    {plan.distance} NM · {duration(plan.hours)} · {risk(plan.routeRisk)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-amber-600 dark:text-[#ffb020]">Alternative route</span>
                  <span className="font-telemetry text-slate-800 dark:text-[#eef2f7]">
                    {plan.alternativeDistance} NM · {duration(plan.alternativeHours)}
                  </span>
                </div>
              </div>
            </article>
          </motion.div>

          <motion.article variants={staggerItem} className="maritime-card overflow-hidden">
            <div className="font-display border-b border-slate-200/80 px-5 py-4 text-sm font-bold text-slate-900 dark:border-white/[0.06] dark:text-[#eef2f7]">
              Route Waypoints
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-100/80 text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:bg-[#07090d] dark:text-[#7a8699]">
                  <tr>
                    <th className="px-5 py-3">Waypoint</th>
                    <th className="px-3 py-3">Latitude</th>
                    <th className="px-3 py-3">Longitude</th>
                    <th className="px-3 py-3">Distance</th>
                    <th className="px-3 py-3">ETA</th>
                    <th className="px-3 py-3">Sea state</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                  {plan.waypoints.map((p) => (
                    <tr key={`${p.name}-${p.lat}`} className="text-slate-600 dark:text-[#a8b3c4]">
                      <td className="px-5 py-3 font-semibold text-slate-900 dark:text-[#eef2f7]">{p.name}</td>
                      <td className="font-telemetry telemetry-value px-3 py-3">{p.lat.toFixed(3)}</td>
                      <td className="font-telemetry telemetry-value px-3 py-3">{p.lon.toFixed(3)}</td>
                      <td className="font-telemetry px-3 py-3 text-[#eef2f7]">{p.distance} NM</td>
                      <td className="font-telemetry px-3 py-3">
                        {p.eta.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="px-3 py-3">{p.sea}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.article>
        </>
      )}

      <motion.section variants={staggerItem} className="maritime-card">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.06]">
          <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
            <ShieldCheck className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
            Recent Optimized Routes
          </div>
          <span className="cmd-label">Saved on device</span>
        </div>

        {history.length === 0 ? (
          <div className="p-5 text-xs text-slate-500 dark:text-[#7a8699]">Your optimized routes will appear here.</div>
        ) : (
          <div className="grid gap-2.5 p-4 md:grid-cols-2">
            {history.map((item) => (
              <button
                key={item.createdAt}
                type="button"
                onClick={() => {
                  setPlan({
                    ...item,
                    eta: new Date(item.eta),
                    waypoints: item.waypoints.map((p) => ({ ...p, eta: new Date(p.eta) })),
                  })
                  setOriginName(item.originName)
                  setDestinationName(item.destinationName)
                  setGoal(item.goal)
                  setConditionName(item.conditionName)
                  setSpeed(String(item.speed))
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-slate-300 dark:border-white/[0.07] dark:bg-[#07090d] dark:hover:border-white/[0.18]"
              >
                <div className="flex justify-between text-xs font-semibold text-slate-900 dark:text-[#eef2f7]">
                  <span>
                    {item.originName.split(' (')[0]} → {item.destinationName.split(' (')[0]}
                  </span>
                  <span className="font-telemetry telemetry-value">
                    {item.distance} NM
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-[#7a8699]">
                  {item.goal} · {risk(item.routeRisk)} risk · {new Date(item.createdAt).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        )}
      </motion.section>
    </motion.div>
  )
}
