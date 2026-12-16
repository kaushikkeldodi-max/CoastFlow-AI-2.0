import React, { useEffect, useRef, useState } from 'react'
import { Box, List, Map as MapIcon, Maximize2, Minimize2, Navigation, Ship } from 'lucide-react'
import MapView from '../components/MapView'
import VesselFeed from '../components/VesselFeed'
import VesselDetailDrawer from '../components/VesselDetailDrawer'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { EmptyState } from '../components/StateFeedback'
import { ShipClassLogo } from '../components/MaritimeIcons'
import Tooltip from '../components/ui/Tooltip'
import { useCoastFlow } from '../store/CoastFlowContext'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function VesselsPage() {
  const {
    vessels,
    ports,
    visibleWarehouses,
    trucks,
    connectionStatus,
    selectedMmsi,
    setSelectedMmsi,
    selectedVessel,
    openCargoLayout,
    role,
  } = useCoastFlow()

  const [viewMode, setViewMode] = useState('map') // 'map' | 'list'
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = async () => {
    if (!containerRef.current) return
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen permission errors in restricted contexts
    }
  }

  const handleViewCargoLayout = (vessel) => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
    openCargoLayout(vessel)
  }

  return (
    <div
      ref={containerRef}
      className="relative min-h-0 h-full w-full flex-1 overflow-hidden bg-slate-100 dark:bg-[#07090d]"
    >
      {viewMode === 'map' ? (
        <>
          <div className="absolute inset-0 h-full w-full">
            <MapView
              ports={ports}
              warehouses={visibleWarehouses}
              vessels={vessels}
              trucks={trucks}
              selectedMmsi={selectedMmsi}
              onSelectVessel={setSelectedMmsi}
              onViewCargoLayout={handleViewCargoLayout}
              className="h-full w-full z-0"
            />
          </div>

          {/* Coordinated non-overlapping map HUD */}
          <div className="pointer-events-none absolute inset-3 sm:inset-4 z-[900] flex flex-col justify-between gap-3 overflow-hidden">
            {/* Row 1: Top toolbar & subtle legend */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="pointer-events-auto maritime-glass flex items-center gap-2 px-3 py-2">
                  <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                    {connectionStatus === 'connected' && (
                      <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-[#00e5c7] opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${
                        connectionStatus === 'connected'
                          ? 'live-dot bg-[#00e5c7]'
                          : connectionStatus === 'connecting'
                            ? 'live-dot bg-[#ffb020]'
                            : 'bg-[#ff4d4d]'
                      }`}
                    />
                  </span>
                  <span className="font-display text-xs font-bold text-slate-900 dark:text-[#eef2f7] whitespace-nowrap">
                    Live Vessel Traffic
                  </span>
                  <span className="font-telemetry telemetry-value rounded bg-[#00e5c7]/10 px-1.5 py-0.5 text-[10px] font-bold">
                    {vessels.length}
                  </span>
                  {role !== 'Port Ops' && role !== 'Shipping Line' && (
                    <span className="hidden sm:inline text-[10px] text-slate-500 dark:text-[#7a8699]">
                      (all fleet)
                    </span>
                  )}
                </div>

                <div className="pointer-events-auto maritime-glass inline-flex p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('map')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#00e5c7]/12 px-2.5 py-1 text-xs font-semibold text-teal-700 transition-colors duration-150 dark:text-[#00e5c7]"
                  >
                    <MapIcon className="h-3.5 w-3.5" /> Map
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:text-slate-900 dark:text-[#7a8699] dark:hover:text-[#eef2f7]"
                  >
                    <List className="h-3.5 w-3.5" /> Fleet List
                  </button>
                </div>

                <Tooltip content={isFullscreen ? 'Exit browser fullscreen' : 'Expand map fullscreen'} side="bottom">
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen map' : 'Open map in fullscreen'}
                    className="pointer-events-auto maritime-glass inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-150 hover:border-slate-400 hover:text-slate-900 active:scale-[0.98] dark:text-[#eef2f7] dark:hover:border-white/[0.18]"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" /> Exit Fullscreen
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" /> Fullscreen
                      </>
                    )}
                  </button>
                </Tooltip>
              </div>

              {!selectedVessel && (
                <div className="pointer-events-auto maritime-glass hidden xl:flex items-center gap-3 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:text-[#a8b3c4]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00e5c7]" /> Vessel
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#8fa0b5]" /> Port / Depot
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#ffb020]" /> Truck
                  </span>
                </div>
              )}
            </div>

            {/* Row 2: Left-bottom feed & Right-aligned drawer (cleared above bottom-right zoom controls) */}
            <div className="flex min-h-0 flex-1 items-end justify-between gap-3">
              <div className={`pointer-events-auto min-h-0 max-h-full ${selectedVessel ? 'hidden md:block' : 'block'}`}>
                <VesselFeed
                  vessels={vessels}
                  selectedMmsi={selectedMmsi}
                  connectionStatus={connectionStatus}
                  onSelectVessel={setSelectedMmsi}
                />
              </div>

              {selectedVessel && (
                <div className="pointer-events-auto ml-auto flex min-h-0 max-h-full self-stretch flex-col justify-start pb-16">
                  <VesselDetailDrawer
                    vessel={selectedVessel}
                    onClose={() => setSelectedMmsi(null)}
                    onViewCargoLayout={handleViewCargoLayout}
                  />
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="relative h-full overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div aria-hidden="true" className="cmd-grid-mesh pointer-events-none fixed inset-0 hidden dark:block" />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="relative z-[1] mx-auto max-w-7xl space-y-6"
          >
            <motion.div variants={staggerItem}>
              <PageHeader
                title="Tracked Vessels Fleet"
                description="Real-time headings, speeds, voyage legs, and stored departure/arrival estimates."
                breadcrumbs={[{ label: 'Vessels & Fleet' }]}
                icon={Ship}
                actions={
                  <div className="maritime-card inline-flex p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('map')}
                      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:text-slate-900 dark:text-[#7a8699] dark:hover:text-[#eef2f7]"
                    >
                      <MapIcon className="h-3.5 w-3.5" /> Map View
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#00e5c7]/12 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-[#00e5c7]"
                    >
                      <List className="h-3.5 w-3.5" /> Fleet List
                    </button>
                  </div>
                }
              />
            </motion.div>

            {vessels.length === 0 ? (
              <motion.div variants={staggerItem}>
                <EmptyState
                  icon={Ship}
                  title="Waiting for live vessel telemetry"
                  description="Connecting to /ws/vessels stream and /api/vessels snapshot."
                />
              </motion.div>
            ) : (
              <motion.div variants={staggerContainer} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {vessels.map((vessel) => (
                  <motion.article
                    variants={staggerItem}
                    key={vessel.mmsi}
                    className={`maritime-card maritime-card-hover flex flex-col justify-between p-5 ${
                      vessel.status !== 'arrived' ? 'maritime-card-live' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <ShipClassLogo vessel={vessel} size={42} className="shrink-0" />
                          <div className="min-w-0">
                            <div className="font-telemetry telemetry-value text-[11px] font-semibold">
                              MMSI {vessel.mmsi}
                            </div>
                            <h2 className="font-display mt-0.5 truncate text-base font-bold text-slate-900 dark:text-[#eef2f7]">
                              {vessel.name}
                            </h2>
                          </div>
                        </div>
                        <StatusBadge status={vessel.status || 'underway'} pulse={vessel.status !== 'arrived'} />
                      </div>

                      <div className="mt-3 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 text-xs dark:border-white/[0.07] dark:bg-[#07090d]">
                        <div className="cmd-label">Voyage Route</div>
                        <div className="mt-0.5 font-medium text-slate-800 dark:text-[#eef2f7]">
                          {vessel.origin_port
                            ? `${vessel.origin_port} → ${vessel.destination_port || ''}`
                            : (vessel.destination_port || 'Not Reported')}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="cmd-label">Speed</div>
                          <div className="font-telemetry telemetry-value mt-0.5 font-semibold">
                            {vessel.speed != null ? `${Number(vessel.speed).toFixed(1)} kn` : '--'}
                          </div>
                        </div>
                        <div>
                          <div className="cmd-label">Heading</div>
                          <div className="font-telemetry mt-0.5 flex items-center gap-1 font-semibold text-slate-900 dark:text-[#eef2f7]">
                            <Navigation
                              className="h-3 w-3 text-teal-600 dark:text-[#00e5c7]"
                              style={{ transform: `rotate(${vessel.heading || 0}deg)` }}
                            />
                            {vessel.heading != null ? `${Math.round(vessel.heading)}°` : '--'}
                          </div>
                        </div>
                        <div>
                          <div className="cmd-label">ETA</div>
                          <div className="font-telemetry telemetry-value mt-0.5 font-semibold">
                            {vessel.eta
                              ? new Date(vessel.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : '--'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-slate-200/80 pt-3 dark:border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMmsi(vessel.mmsi)
                          setViewMode('map')
                        }}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 dark:border-white/[0.1] dark:bg-[#1a212b] dark:text-[#eef2f7] dark:hover:border-white/[0.2]"
                      >
                        Focus on Map
                      </button>
                      <button
                        type="button"
                        onClick={() => openCargoLayout(vessel)}
                        className="font-display inline-flex items-center gap-1.5 rounded-lg bg-[#00e5c7] px-3 py-1.5 text-xs font-bold text-[#07090d] transition hover:bg-[#1ff0d4]"
                      >
                        <Box className="h-3.5 w-3.5" />
                        3D Cargo
                      </button>
                    </div>
                  </motion.article>
                ))}
              </motion.div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  )
}
