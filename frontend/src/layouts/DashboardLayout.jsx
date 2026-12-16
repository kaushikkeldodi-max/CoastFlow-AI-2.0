import React, { Component, Suspense, lazy, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, Loader2, RefreshCw, Ship, X } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import TelemetryTicker from '../components/TelemetryTicker'
import { PageSkeleton, MapSkeleton } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'

const ShipCargoViewer = lazy(() => import('../components/ShipCargoViewer'))

function ShipCargoViewerSkeleton({ vessel, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[2100] flex items-center justify-center bg-[#07090d]/85 p-3 sm:p-6 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Loading 3D Cargo Viewer"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0d1117] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0d1117] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#131920] text-[#00e5c7]">
              <Ship className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold text-[#eef2f7]">
                {vessel?.name || 'Vessel'} — 3D Cargo Stowage
              </div>
              <div className="font-telemetry text-[11px] text-[#7a8699]">Preparing 3D renderer &amp; ship bay model...</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7a8699] hover:bg-[#1a212b] hover:text-[#eef2f7] transition"
            aria-label="Close 3D cargo viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="relative flex min-h-[360px] flex-1 flex-col items-center justify-center gap-3 bg-[#07090d] text-xs text-[#a8b3c4]">
            <div className="cmd-shimmer pointer-events-none absolute inset-0 opacity-60" />
            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00e5c7]/30 bg-[#131920]">
              <Loader2 className="h-6 w-6 animate-spin text-[#00e5c7]" />
            </div>
            <div className="font-display relative font-semibold text-[#eef2f7]">Loading 3D Vessel Engine...</div>
            <div className="font-telemetry relative text-[11px] text-[#7a8699]">Streaming Three.js module on demand</div>
          </div>
          <aside className="w-full border-t border-white/[0.07] bg-[#0d1117] p-4 lg:w-80 lg:border-l lg:border-t-0 space-y-3">
            <div className="cmd-shimmer h-24 rounded-xl bg-[#131920]" />
            <div className="cmd-shimmer h-32 rounded-xl bg-[#131920]" />
          </aside>
        </div>
      </div>
    </div>
  )
}

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-xl p-6">
          <div className="maritime-card border-[#ff4d4d]/40 p-6 text-xs text-slate-700 dark:text-[#e6edf3]">
            <div className="font-display flex items-center gap-2 text-sm font-bold text-rose-500 dark:text-[#ff4d4d]">
              <AlertTriangle className="h-4 w-4" />
              Unable to render this view
            </div>
            <p className="mt-2 text-slate-500 dark:text-[#7a8699]">
              {this.state.error?.message || 'An unexpected rendering issue occurred.'}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#00e5c7] px-3.5 py-2 text-xs font-bold text-[#07090d] hover:bg-[#1ff0d4]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry View
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function DashboardLayout() {
  const location = useLocation()
  const { cargoLayoutVessel, closeCargoLayout } = useCoastFlow()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const isMapFocusedRoute = location.pathname === '/vessels'

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#07090d] dark:text-[#eef2f7]">
      <TelemetryTicker />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header onOpenMobileNav={() => setMobileMenuOpen(true)} />

          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {!isMapFocusedRoute && (
              <>
                <div aria-hidden="true" className="cmd-grid-mesh pointer-events-none absolute inset-0 hidden dark:block" />
                <div aria-hidden="true" className="cmd-noise-overlay pointer-events-none absolute inset-0 hidden dark:block" />
              </>
            )}

            <main
              className={`relative z-[1] min-h-0 flex-1 ${
                isMapFocusedRoute
                  ? 'flex flex-col overflow-hidden p-0'
                  : 'overflow-y-auto px-4 py-6 sm:px-6 lg:px-8'
              }`}
            >
              <RouteErrorBoundary key={location.pathname}>
                <Suspense
                  fallback={
                    <div className={isMapFocusedRoute ? 'h-full p-4' : ''}>
                      {isMapFocusedRoute ? <MapSkeleton className="h-full" /> : <PageSkeleton />}
                    </div>
                  }
                >
                  <motion.div
                    key={location.pathname}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className={
                      isMapFocusedRoute
                        ? 'absolute inset-0 flex flex-col overflow-hidden'
                        : 'mx-auto w-full max-w-7xl'
                    }
                  >
                    <Outlet />
                  </motion.div>
                </Suspense>
              </RouteErrorBoundary>
            </main>
          </div>
        </div>
      </div>

      {cargoLayoutVessel && (
        <Suspense
          fallback={<ShipCargoViewerSkeleton vessel={cargoLayoutVessel} onClose={closeCargoLayout} />}
        >
          <ShipCargoViewer vessel={cargoLayoutVessel} onClose={closeCargoLayout} />
        </Suspense>
      )}
    </div>
  )
}
