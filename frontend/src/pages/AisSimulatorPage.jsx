import React, { useCallback, useState } from 'react'
import { Activity, Play, Radio, RefreshCw, Send, Ship } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { useWebSocket } from '../hooks/useWebSocket'
import { useCoastFlow } from '../store/CoastFlowContext'
import Button from '../components/ui/Button'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function AisSimulatorPage() {
  const {
    vessels,
    connectionStatus,
    streamMode,
    vesselMessageCount,
    vesselsLastMessageAt,
    reconnectVessels,
  } = useCoastFlow()

  const [wsLog, setWsLog] = useState([])
  const [testMmsi, setTestMmsi] = useState('368924000')
  const [testShipName, setTestShipName] = useState('PACIFIC TRACER')

  const handleWsMessage = useCallback((payload) => {
    setWsLog((prev) => [{ timestamp: new Date().toLocaleTimeString(), payload }, ...prev].slice(0, 12))
  }, [])

  const controlWs = useWebSocket('/ws', {
    onMessage: handleWsMessage,
    pingIntervalMs: 30000,
    sendInitialPing: true,
  })

  const sendPing = () => {
    controlWs.sendJson({ type: 'ping' })
  }

  const sendSimulateFeed = () => {
    controlWs.sendJson({
      type: 'simulate_feed',
      mmsi: testMmsi.trim() || '368924000',
      ship_name: testShipName.trim() || 'PACIFIC TRACER',
    })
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
          title="AIS Simulator & Stream Inspector"
          description="Inspect active AISStream.io vs. built-in fleet simulator telemetry and test the /ws packet stream."
          breadcrumbs={[{ label: 'AIS Simulator' }]}
          icon={Radio}
          actions={
            <Button variant="secondary" size="md" onClick={reconnectVessels}>
              <RefreshCw className="h-3.5 w-3.5" /> Reconnect /ws/vessels
            </Button>
          }
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Data Source"
          value={streamMode === 'aisstream' ? 'AISStream Live' : 'Built-in Simulator'}
          note={streamMode === 'aisstream' ? 'Live external AIS feed' : 'Deterministic corridor waypoints'}
          icon={Radio}
          accent="neutral"
        />
        <KpiCard label="Vessel Stream" value={connectionStatus.toUpperCase()} note="App-level /ws/vessels" icon={Activity} live={connectionStatus === 'connected'} accent={connectionStatus === 'connected' ? 'cyan' : 'amber'} />
        <KpiCard label="Frames Received" value={vesselMessageCount} note={vesselsLastMessageAt ? `Last at ${vesselsLastMessageAt.toLocaleTimeString()}` : 'Waiting for frames'} icon={Ship} accent="neutral" />
        <KpiCard label="Control Channel" value={controlWs.connectionStatus.toUpperCase()} note="Stream endpoint /ws" icon={Send} live={controlWs.connectionStatus === 'connected'} accent={controlWs.connectionStatus === 'connected' ? 'cyan' : 'amber'} />
      </motion.div>

      {/* Mode Explanation + /ws Test Harness */}
      <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-2">
        <section className="maritime-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Active AIS Stream Behavior</h2>
            <StatusBadge status={connectionStatus} pulse={connectionStatus === 'connected'} />
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-[#a8b3c4]">
            {streamMode === 'aisstream' ? (
              <>
                CoastFlow is receiving live AIS PositionReports from{' '}
                <strong className="text-teal-700 dark:text-[#00e5c7]">AISStream.io</strong> inside the
                Mumbai / JNPT bounding box.
              </>
            ) : (
              <>
                Live AISStream API key is not configured or unavailable — running on the{' '}
                <strong className="text-amber-600 dark:text-[#ffb020]">
                  built-in corridor simulator
                </strong>
                , stepping 6 vessels bidirectionally across NW, West, SW, and Southern Arabian Sea borders and port berths.
              </>
            )}
          </p>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3 dark:border-white/[0.07] dark:bg-[#07090d]">
            <div className="font-display text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
              Test <code className="font-telemetry telemetry-value">/ws</code> WebSocket Control Harness
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="cmd-label">
                Sample MMSI
                <input
                  value={testMmsi}
                  onChange={(e) => setTestMmsi(e.target.value)}
                  className="maritime-input font-telemetry mt-1.5 w-full py-1.5 text-xs font-normal"
                />
              </label>
              <label className="cmd-label">
                Sample Ship Name
                <input
                  value={testShipName}
                  onChange={(e) => setTestShipName(e.target.value)}
                  className="maritime-input mt-1.5 w-full py-1.5 text-xs font-normal"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={sendSimulateFeed}
                disabled={controlWs.connectionStatus !== 'connected'}
              >
                <Play className="h-3.5 w-3.5" /> Emit simulate_feed
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={sendPing}
                disabled={controlWs.connectionStatus !== 'connected'}
              >
                <Send className="h-3.5 w-3.5" /> Send ping
              </Button>
            </div>
          </div>
        </section>

        <section className="maritime-card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/[0.06]">
            <span className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
              /ws Packet Response Log
            </span>
            <span className="font-telemetry telemetry-value text-[11px]">{controlWs.url}</span>
          </div>
          <div className="max-h-72 flex-1 divide-y divide-slate-200/70 overflow-y-auto p-3 font-telemetry text-[11px] dark:divide-white/[0.06]">
            {wsLog.length === 0 ? (
              <div className="cmd-shimmer rounded-lg p-5 text-center text-slate-500 dark:text-[#7a8699]">
                Waiting for /ws JSON frames...
              </div>
            ) : (
              wsLog.map((entry, idx) => (
                <div key={idx} className="py-2">
                  <div className="telemetry-value text-[10px]">{entry.timestamp}</div>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-slate-700 dark:text-[#a8b3c4]">
                    {JSON.stringify(entry.payload, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </section>
      </motion.div>

      {/* Live Fleet Legs Table */}
      <motion.section variants={staggerItem} className="maritime-card overflow-hidden">
        <div className="font-display border-b border-slate-200/80 px-5 py-3.5 text-sm font-bold text-slate-900 dark:border-white/[0.06] dark:text-[#eef2f7]">
          Simulated Fleet Waypoint Progress
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/70 text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:bg-[#07090d] dark:text-[#7a8699]">
              <tr>
                <th className="px-5 py-3">Vessel</th>
                <th className="px-4 py-3">Origin → Destination</th>
                <th className="px-4 py-3">Speed</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Departure</th>
                <th className="px-4 py-3">ETA</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {vessels.map((v) => (
                <tr key={v.mmsi} className="transition hover:bg-slate-50/70 dark:hover:bg-[#1a212b]/45">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-[#eef2f7]">
                    {v.name} <span className="font-telemetry text-[10px] text-slate-500 dark:text-[#7a8699]">({v.mmsi})</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-[#a8b3c4]">
                    {v.origin_port ? `${v.origin_port} → ${v.destination_port}` : v.destination_port}
                  </td>
                  <td className="font-telemetry telemetry-value px-4 py-3">{Number(v.speed || 0).toFixed(1)} kn</td>
                  <td className="font-telemetry px-4 py-3 text-[#eef2f7]">{Math.round(v.heading || 0)}°</td>
                  <td className="font-telemetry px-4 py-3 text-slate-500 dark:text-[#7a8699]">
                    {v.departure_time ? new Date(v.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                  </td>
                  <td className="font-telemetry telemetry-value px-4 py-3">
                    {v.eta ? new Date(v.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={v.status || 'underway'} pulse={v.status !== 'arrived'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </motion.div>
  )
}
