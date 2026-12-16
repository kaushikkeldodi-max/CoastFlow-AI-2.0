import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  Anchor,
  ArrowRight,
  Bell,
  Compass,
  Cpu,
  Database,
  Layers,
  Leaf,
  Moon,
  Navigation,
  PackageCheck,
  Radio,
  Route,
  Ship,
  Sun,
  Waves,
} from 'lucide-react'
import { useCoastFlow } from '../store/CoastFlowContext'
import StatusBadge from '../components/StatusBadge'
import { CoastFlowLogo } from '../components/MaritimeIcons'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] },
  }),
}

const FEATURES = [
  {
    title: 'Real-Time AIS Tracking',
    description:
      'Continuous WebSocket telemetry streaming vessel positions, heading vectors, speeds, and bidirectional sea-lane transits around Mumbai / JNPT.',
    icon: Ship,
    to: '/vessels',
  },
  {
    title: 'ML ETA Prediction',
    description:
      'XGBoost + SHAP delay inference estimating berth arrival variance against scheduled voyage legs and active coastal weather events.',
    icon: Compass,
    to: '/voyage-tracker',
  },
  {
    title: 'Coastal Route Optimization',
    description:
      'Multi-objective route planning balancing nautical distance, fuel burn, carbon output, and monsoon weather risk avoidance.',
    icon: Route,
    to: '/route-optimizer',
  },
  {
    title: 'Emissions Reduction',
    description:
      'Live modal-shift footprint comparison tracking sea vs. road CO₂ intensity and daily emissions avoided across port corridors.',
    icon: Leaf,
    to: '/dashboard',
  },
  {
    title: '3D Cargo & Port Management',
    description:
      'Interactive Three.js bay-row-tier container staging synced 1-to-quantity with manifest records, plus live terminal berth availability.',
    icon: PackageCheck,
    to: '/cargo',
  },
  {
    title: 'What-If Resilience Simulation',
    description:
      'Isolated stress testing for cyclones, berth crane outages, port closures, and inland warehouse demand spikes with ranked mitigations.',
    icon: Activity,
    to: '/simulator',
  },
]

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'AIS & Telemetry Ingest',
    detail: 'Live AISStream.io feed with deterministic multi-leg simulator fallback over WebSockets.',
    icon: Radio,
  },
  {
    step: '02',
    title: 'PostgreSQL + PostGIS',
    detail: 'Spatial GiST indexing, geofence alerts, berth ledgers, and 1-to-quantity cargo slot integrity.',
    icon: Database,
  },
  {
    step: '03',
    title: 'ML & Risk Engine',
    detail: 'XGBoost ETA predictor, Prophet 14-day warehouse demand forecasts, and weather risk scoring.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Operations Control Tower',
    detail: 'Multi-page workspace for port ops, shipping lines, cargo coordinators, and inland trucking.',
    icon: Layers,
  },
]

export default function LandingPage() {
  const { vessels, ports, alerts, trucks, connectionStatus, theme, toggleTheme } = useCoastFlow()

  const liveStats = [
    { label: 'Active Vessels Monitored', value: `${vessels.length || 6}` },
    { label: 'Mumbai / JNPT Terminals', value: `${ports.length}` },
    { label: 'Inland Fleet Dispatch', value: `${trucks.length}` },
    { label: 'Tracked Risk Alerts', value: `${alerts.length}` },
  ]

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-[#07090d] dark:text-[#eef2f7]">
      <div aria-hidden="true" className="cmd-grid-mesh pointer-events-none fixed inset-0 hidden dark:block" />
      <div aria-hidden="true" className="cmd-noise-overlay pointer-events-none fixed inset-0 hidden dark:block" />

      {/* Public top navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0d1117]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <CoastFlowLogo size={34} className="shrink-0 shadow-glow-cyan" />
            <span className="font-display truncate text-base font-bold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-lg">
              CoastFlow <span className="text-teal-600 dark:text-[#00e5c7]">AI</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-[#7a8699] md:flex">
            <a href="#features" className="transition hover:text-teal-600 dark:hover:text-[#00e5c7]">Features</a>
            <a href="#how-it-works" className="transition hover:text-teal-600 dark:hover:text-[#00e5c7]">Pipeline</a>
            <a href="#architecture" className="transition hover:text-teal-600 dark:hover:text-[#00e5c7]">Architecture</a>
            <Link to="/vessels" className="transition hover:text-teal-600 dark:hover:text-[#00e5c7]">Live Map</Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <StatusBadge
              status={connectionStatus}
              pulse={connectionStatus === 'connected'}
              className="hidden sm:inline-flex"
            />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#eef2f7] dark:hover:border-white/[0.18]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#eef2f7]" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/dashboard"
              className="font-display inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00e5c7] px-3.5 py-2 text-xs font-bold text-[#07090d] shadow-[0_0_24px_-6px_rgba(0,229,199,0.55)] transition hover:bg-[#1ff0d4] sm:px-4"
            >
              <span className="hidden min-[400px]:inline">Launch Dashboard</span>
              <span className="min-[400px]:hidden">Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 pb-20 pt-16 dark:border-white/[0.06] sm:pb-28 sm:pt-24">
        {/* Subtle animated ocean & coordinate backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-[#00e5c7]/[0.05] blur-3xl" />
          <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#1a2942]/20 blur-3xl" />
          <svg
            className="absolute bottom-0 left-0 w-full opacity-15 dark:opacity-20"
            viewBox="0 0 1440 220"
            fill="none"
            preserveAspectRatio="none"
          >
            <motion.path
              d="M0 130 C 260 65, 480 185, 760 120 C 1040 55, 1240 165, 1440 100 L1440 220 L0 220 Z"
              fill="url(#heroWaveGrad)"
              animate={{
                d: [
                  'M0 130 C 260 65, 480 185, 760 120 C 1040 55, 1240 165, 1440 100 L1440 220 L0 220 Z',
                  'M0 110 C 280 175, 520 75, 780 135 C 1060 185, 1260 75, 1440 130 L1440 220 L0 220 Z',
                  'M0 130 C 260 65, 480 185, 760 120 C 1040 55, 1240 165, 1440 100 L1440 220 L0 220 Z',
                ],
              }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            />
            <defs>
              <linearGradient id="heroWaveGrad" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#00e5c7" stopOpacity="0.22" />
                <stop offset="50%" stopColor="#1e293b" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#00e5c7" stopOpacity="0.14" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
          <motion.div initial="hidden" animate="visible" variants={fadeUp}>
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:border-white/[0.1] dark:bg-[#131920] dark:text-[#a8b3c4]">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-[#00e5c7] opacity-75" />
                <span className="live-dot relative inline-flex h-2 w-2 rounded-full bg-[#00e5c7]" />
              </span>
              Mumbai / JNPT Coastal Corridor Intelligence
            </div>
            <h1 className="font-display mt-5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-5xl lg:text-6xl">
              Autonomous Maritime Telemetry &amp;{' '}
              <span className="text-teal-600 dark:text-[#00e5c7]">
                Flow Prediction
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-[#7a8699] sm:text-lg">
              Unify real-time AIS vessel tracking, PostGIS coastal geofencing, ML ETA delay
              forecasting, 3D container bay inspection, and inland port-to-warehouse dispatch in one
              coordinated maritime control platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/dashboard"
                className="font-display inline-flex items-center gap-2 rounded-xl bg-[#00e5c7] px-6 py-3.5 text-sm font-bold text-[#07090d] shadow-[0_0_26px_-6px_rgba(0,229,199,0.55)] transition hover:bg-[#1ff0d4]"
              >
                Launch Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/vessels"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 dark:border-white/[0.1] dark:bg-[#131920] dark:text-[#eef2f7] dark:hover:border-white/[0.2] dark:hover:bg-[#1a212b]"
              >
                <Ship className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
                Explore Live Map
              </Link>
            </div>
          </motion.div>

          {/* Animated Coastal Radar & Vessel Lane Graphic */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="maritime-card maritime-card-live relative overflow-hidden p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-white/[0.07]">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#eef2f7]">
                <Navigation className="h-3.5 w-3.5 text-teal-600 dark:text-[#00e5c7]" />
                <span className="font-display">Live Corridor Snapshot</span>
                <span className="font-telemetry text-[10px] text-slate-500 dark:text-[#7a8699]">INBOM / INNSA</span>
              </div>
              <StatusBadge status={connectionStatus} pulse />
            </div>

            <div className="relative my-4 h-56 overflow-hidden rounded-xl border border-slate-200 bg-[#07090d] p-4 dark:border-white/[0.07]">
              <svg viewBox="0 0 400 200" className="h-full w-full">
                {/* Radar grid */}
                <circle cx="290" cy="100" r="85" stroke="#1a2230" strokeDasharray="4 4" fill="none" />
                <circle cx="290" cy="100" r="50" stroke="#1a2230" strokeDasharray="4 4" fill="none" />
                <line x1="20" y1="100" x2="380" y2="100" stroke="#131922" strokeWidth="1" />
                <line x1="290" y1="15" x2="290" y2="185" stroke="#131922" strokeWidth="1" />

                {/* Shipping routes */}
                <path d="M 30 38 Q 160 85 310 92" stroke="#00e5c7" strokeWidth="1.8" strokeDasharray="6 6" fill="none" opacity="0.55" />
                <path d="M 295 112 Q 165 135 45 148" stroke="#00e5c7" strokeWidth="1.5" strokeDasharray="6 6" fill="none" opacity="0.35" />
                <path d="M 75 180 L 95 45" stroke="#7a8699" strokeWidth="1.4" strokeDasharray="4 4" fill="none" opacity="0.4" />

                {/* Port terminal markers */}
                <circle cx="315" cy="92" r="4.5" fill="#eef2f7" stroke="#00e5c7" strokeWidth="1.5" />
                <text x="326" y="96" fill="#7a8699" fontSize="10" fontFamily="monospace">JNPT</text>
                <circle cx="272" cy="105" r="4.5" fill="#eef2f7" stroke="#00e5c7" strokeWidth="1.5" />
                <text x="230" y="109" fill="#7a8699" fontSize="10" fontFamily="monospace">MbPA</text>

                {/* Animated vessels moving along lanes */}
                <motion.g
                  animate={{ x: [0, 125, 0], y: [0, 26, 0] }}
                  transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <circle cx="55" cy="46" r="4.5" fill="#00e5c7" />
                  <circle cx="55" cy="46" r="10" stroke="#00e5c7" strokeOpacity="0.38" fill="none" />
                </motion.g>
                <motion.g
                  animate={{ x: [0, -110, 0], y: [0, 18, 0] }}
                  transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <circle cx="255" cy="118" r="4.5" fill="#00e5c7" />
                  <circle cx="255" cy="118" r="10" stroke="#00e5c7" strokeOpacity="0.35" fill="none" />
                </motion.g>
                <motion.g
                  animate={{ y: [0, -70, 0] }}
                  transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <circle cx="85" cy="155" r="4.2" fill="#ffb020" />
                </motion.g>
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="font-telemetry text-base font-bold text-teal-700 dark:text-[#00e5c7]">
                  {vessels.length || 6}
                </div>
                <div className="cmd-label">Live Ships</div>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="font-telemetry text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                  {ports.reduce((acc, p) => acc + (p.available_berths || 0), 0)}
                </div>
                <div className="cmd-label">Open Berths</div>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="font-telemetry text-base font-bold text-amber-600 dark:text-[#ffb020]">
                  {alerts.length}
                </div>
                <div className="cmd-label">Risk Alerts</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="relative border-b border-slate-200/70 bg-white/70 py-8 dark:border-white/[0.06] dark:bg-[#0d1117]/75">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {liveStats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={idx}
              variants={fadeUp}
              className="text-center sm:text-left"
            >
              <div className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-4xl">
                {stat.value}
              </div>
              <div className="cmd-label mt-1.5">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Key Features Grid */}
      <section id="features" className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="cmd-label">
            Capabilities
          </span>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-3xl">
            Every Maritime Domain in One Dedicated Workspace
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-[#7a8699]">
            Purpose-built tools for marine traffic controllers, terminal dispatchers, warehouse
            planners, and cargo coordinators.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={idx}
                variants={fadeUp}
              >
                <Link
                  to={feature.to}
                  className="maritime-card maritime-card-hover group flex h-full flex-col p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition-colors group-hover:border-[#00e5c7]/40 group-hover:text-teal-700 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#eef2f7] dark:group-hover:border-[#00e5c7]/35 dark:group-hover:text-[#00e5c7]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-[#7a8699]">
                    {feature.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors group-hover:text-teal-600 dark:text-[#a8b3c4] dark:group-hover:text-[#00e5c7]">
                    Open module <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative border-y border-slate-200/70 bg-white/70 py-20 dark:border-white/[0.06] dark:bg-[#0d1117]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="cmd-label">
              End-to-End Pipeline
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-3xl">
              From AIS Raw Telemetry to Operational Decisions
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  custom={idx}
                  variants={fadeUp}
                  className="maritime-card p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-telemetry telemetry-value text-xs font-bold">
                      STEP {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-[#7a8699]">
                    {item.detail}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Architecture Diagram */}
      <section id="architecture" className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="maritime-card p-6 sm:p-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="cmd-label">
                System Architecture
              </span>
              <h2 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-[#eef2f7]">
                Real-Time Full-Stack Blueprint
              </h2>
            </div>
            <Link
              to="/settings"
              className="text-xs font-semibold text-teal-600 hover:underline dark:text-[#00e5c7]"
            >
              Inspect live connections →
            </Link>
          </div>

          <div className="mt-8 grid items-center gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-[#00e5c7]/25 dark:bg-[#07090d]">
              <div className="cmd-label text-teal-700 dark:text-[#00e5c7]">
                1 · Streaming Ingestion
              </div>
              <p className="font-display mt-2 text-sm font-semibold text-slate-900 dark:text-[#eef2f7]">
                AISStream.io + Fleet Simulators
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-[#7a8699]">
                WebSocket streams at <code className="font-telemetry telemetry-value">/ws/vessels</code>,{' '}
                <code className="font-telemetry telemetry-value">/ws/trucks</code>, and <code className="font-telemetry telemetry-value">/ws</code>
              </p>
            </div>

            <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 dark:text-[#4e5869] lg:block" />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-white/[0.08] dark:bg-[#07090d]">
              <div className="cmd-label">
                2 · FastAPI + PostGIS + ML
              </div>
              <p className="font-display mt-2 text-sm font-semibold text-slate-900 dark:text-[#eef2f7]">
                Async Spatial &amp; Predictive Engine
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-[#7a8699]">
                PostgreSQL 16 + PostGIS GiST indexes, Alembic migrations, XGBoost ETA &amp; Prophet demand APIs
              </p>
            </div>

            <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 dark:text-[#4e5869] lg:block" />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-white/[0.08] dark:bg-[#07090d]">
              <div className="cmd-label">
                3 · React Multi-Page Workspace
              </div>
              <p className="font-display mt-2 text-sm font-semibold text-slate-900 dark:text-[#eef2f7]">
                Control Tower &amp; 3D Container Viewer
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-[#7a8699]">
                React Router v6 + persistent Context store, Leaflet live maps, Three.js / R3F bay viewer, Recharts
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-slate-200/80 bg-white/80 py-10 dark:border-white/[0.06] dark:bg-[#0d1117]/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 dark:text-[#7a8699] sm:flex-row sm:px-6 lg:px-8">
          <div className="font-display flex items-center gap-2 font-semibold text-slate-700 dark:text-[#eef2f7]">
            <Anchor className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" />
            <span>CoastFlow AI · Mumbai &amp; JNPT Maritime Intelligence Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/dashboard" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Overview</Link>
            <Link to="/vessels" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Vessels</Link>
            <Link to="/alerts" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Alerts</Link>
            <Link to="/ports" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Ports</Link>
            <Link to="/cargo" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Cargo</Link>
            <Link to="/settings" className="hover:text-teal-600 dark:hover:text-[#00e5c7]">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
