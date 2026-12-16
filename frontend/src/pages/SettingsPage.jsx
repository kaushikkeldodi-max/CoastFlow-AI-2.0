import React, { useEffect, useState } from 'react'
import { Bell, CheckCircle2, Moon, RefreshCw, Server, Settings, Sun, Users, Wifi } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/ui/Button'
import { ErrorState, LineSkeleton } from '../components/StateFeedback'
import { ROLE_OPTIONS, useCoastFlow } from '../store/CoastFlowContext'
import api from '../lib/api'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function SettingsPage() {
  const {
    connectionStatus,
    vesselsWsUrl,
    vesselsLastMessageAt,
    reconnectVessels,
    trucksConnectionStatus,
    trucksWsUrl,
    trucksLastMessageAt,
    reconnectTrucks,
    streamMode,
    role,
    setRole,
    theme,
    setTheme,
    toastsEnabled,
    setToastsEnabled,
    addToast,
  } = useCoastFlow()

  const [health, setHealth] = useState(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [healthError, setHealthError] = useState(null)

  const loadHealth = async () => {
    setHealthLoading(true)
    setHealthError(null)
    try {
      const payload = await api.getHealth()
      setHealth(payload)
    } catch (err) {
      setHealthError(err.message)
    } finally {
      setHealthLoading(false)
    }
  }

  useEffect(() => {
    loadHealth()
  }, [])

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Settings & Connection Diagnostics"
          description="Inspect backend API health, WebSocket telemetry channels, display preferences, and alert notifications."
          breadcrumbs={[{ label: 'Settings' }]}
          icon={Settings}
        />
      </motion.div>

      <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-2">
        {/* WebSocket Connections */}
        <section className="maritime-card p-5 space-y-4">
          <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
            <Wifi className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" />
            WebSocket Stream Channels
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
                  Vessels &amp; Risk Alerts Stream
                </div>
                <StatusBadge status={connectionStatus} pulse={connectionStatus === 'connected' || connectionStatus === 'connecting'} />
              </div>
              <div className="font-telemetry telemetry-value mt-1.5 break-all text-[11px]">
                {vesselsWsUrl}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7a8699]">
                <span>
                  Mode: <strong className="text-slate-700 dark:text-[#eef2f7]">{streamMode || 'auto'}</strong> ·{' '}
                  Last frame: <span className="font-telemetry">{vesselsLastMessageAt ? vesselsLastMessageAt.toLocaleTimeString() : '--'}</span>
                </span>
                <Button variant="secondary" size="sm" onClick={reconnectVessels}>
                  <RefreshCw className="h-3 w-3" /> Reconnect
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
                  Inland Trucks Fleet Stream
                </div>
                <StatusBadge status={trucksConnectionStatus} pulse={trucksConnectionStatus === 'connected' || trucksConnectionStatus === 'connecting'} />
              </div>
              <div className="font-telemetry telemetry-value mt-1.5 break-all text-[11px]">
                {trucksWsUrl}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7a8699]">
                <span>
                  Last frame: <span className="font-telemetry">{trucksLastMessageAt ? trucksLastMessageAt.toLocaleTimeString() : '--'}</span>
                </span>
                <Button variant="secondary" size="sm" onClick={reconnectTrucks}>
                  <RefreshCw className="h-3 w-3" /> Reconnect
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Backend Health */}
        <section className="maritime-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
              <Server className="h-4 w-4 text-slate-500 dark:text-[#7a8699]" />
              Backend API Health (<code className="font-telemetry telemetry-value text-xs">/api/health</code>)
            </div>
            <Button variant="secondary" size="sm" onClick={loadHealth} loading={healthLoading}>
              <RefreshCw className="h-3 w-3" /> Check
            </Button>
          </div>

          {healthError && <ErrorState title="Backend health check failed" message={healthError} onRetry={loadHealth} />}

          {healthLoading && !health && (
            <div className="rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.07]">
              <LineSkeleton lines={4} />
            </div>
          )}

          {health && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="cmd-label">Service Status</div>
                <div className="font-telemetry mt-1 flex items-center gap-1.5 font-bold text-teal-600 dark:text-[#00e5c7]">
                  <CheckCircle2 className="h-4 w-4" />
                  {health.status} ({health.environment})
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="cmd-label">API Version</div>
                <div className="font-telemetry mt-1 font-bold text-slate-900 dark:text-[#eef2f7]">
                  v{health.version}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="cmd-label">PostGIS Database</div>
                <div className="mt-1 font-semibold text-slate-800 dark:text-[#eef2f7]">
                  {health.database_configured ? 'Configured' : 'Not configured'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-[#07090d]">
                <div className="cmd-label">AISStream API Key</div>
                <div className="mt-1 font-semibold text-slate-800 dark:text-[#eef2f7]">
                  {health.ais_stream_configured ? 'Configured (Live)' : 'Fallback Simulator'}
                </div>
              </div>
            </div>
          )}
        </section>
      </motion.div>

      {/* UI Preferences */}
      <motion.section variants={staggerItem} className="maritime-card p-5 space-y-5">
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">Workspace Preferences</h2>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Theme */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
            <div className="font-display text-xs font-bold text-slate-900 dark:text-[#eef2f7]">Appearance Theme</div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-[#7a8699]">Toggle maritime command-center dark or light surface.</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  theme === 'dark'
                    ? 'border-[#00e5c7]/40 bg-[#00e5c7]/10 text-[#00e5c7]'
                    : 'border-slate-300 text-slate-600 dark:border-white/[0.1] dark:text-[#7a8699] dark:hover:text-[#eef2f7]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  theme === 'light'
                    ? 'border-teal-500/40 bg-teal-500/12 text-teal-700'
                    : 'border-slate-300 text-slate-600 dark:border-white/[0.1] dark:text-[#7a8699] dark:hover:text-[#eef2f7]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
            </div>
          </div>

          {/* Stakeholder Role */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
            <div className="font-display flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
              <Users className="h-3.5 w-3.5 text-slate-500 dark:text-[#7a8699]" />
              Default Stakeholder View
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-[#7a8699]">Controls default map layers and alert relevance filtering.</p>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="maritime-input mt-3 w-full py-2 font-semibold"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {/* Toast notifications */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-[#07090d]">
            <div className="font-display flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
              <Bell className="h-3.5 w-3.5 text-amber-500 dark:text-[#ffb020]" />
              Live Alert Toasts
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-[#7a8699]">Display pop-up toast banners when new risk alerts arrive.</p>
            <div className="mt-3 flex items-center justify-between">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#eef2f7]">
                <input
                  type="checkbox"
                  checked={toastsEnabled}
                  onChange={(e) => setToastsEnabled(e.target.checked)}
                />
                {toastsEnabled ? 'Enabled' : 'Muted'}
              </label>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  addToast({
                    title: 'Test Maritime Notification',
                    message: 'Live toast banner verification from Settings.',
                    severity: 'info',
                    actionPath: '/alerts',
                  })
                }
              >
                Test Toast
              </Button>
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  )
}
