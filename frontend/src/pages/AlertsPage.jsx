import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Bot, Loader2, MessageSquare, RefreshCw, Search, Send } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/ui/Button'
import { CardSkeleton, EmptyState, ErrorState, LineSkeleton } from '../components/StateFeedback'
import { useCoastFlow } from '../store/CoastFlowContext'
import api from '../lib/api'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

export default function AlertsPage() {
  const { alerts, relevantAlerts, role, alertsLoading, alertsError, reloadAlerts, markAlertsRead } = useCoastFlow()

  const [scopeFilter, setScopeFilter] = useState('all') // 'all' | 'role'
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'resolved'
  const [search, setSearch] = useState('')
  const [selectedAlert, setSelectedAlert] = useState(null)

  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [explaining, setExplaining] = useState(false)
  const [explainError, setExplainError] = useState(null)

  useEffect(() => {
    markAlertsRead()
  }, [markAlertsRead])

  const baseAlerts = scopeFilter === 'role' ? relevantAlerts : alerts

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return baseAlerts.filter((alert) => {
      const sev = (alert.severity || 'high').toLowerCase()
      const isResolved = Boolean(alert.resolved)
      const matchesSeverity = severityFilter === 'all' || sev === severityFilter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && !isResolved) ||
        (statusFilter === 'resolved' && isResolved)
      const text = `${alert.type || ''} ${alert.description || ''} ${alert.reason || ''} ${alert.vessel?.name || ''}`.toLowerCase()
      return matchesSeverity && matchesStatus && (!q || text.includes(q))
    })
  }, [baseAlerts, severityFilter, statusFilter, search])

  const explainAlert = async (prompt, baseMessages = messages, targetAlert = selectedAlert) => {
    if (!targetAlert || explaining) return
    const userMessage =
      prompt.trim() || 'Explain why this alert was triggered and what the operator should consider doing.'
    const nextMessages = [...baseMessages, { role: 'user', content: userMessage }]
    setMessages(nextMessages)
    setQuestion('')
    setExplaining(true)
    setExplainError(null)
    try {
      const payload = await api.explainAlert(targetAlert.id, {
        question: userMessage,
        messages: baseMessages,
      })
      setMessages([...nextMessages, { role: 'assistant', content: payload.message }])
    } catch (err) {
      setMessages(baseMessages)
      setExplainError(err.message)
    } finally {
      setExplaining(false)
    }
  }

  const selectAlert = (alert) => {
    setSelectedAlert(alert)
    setMessages([])
    setQuestion('')
    setExplainError(null)
    explainAlert(
      'Explain why this alert was triggered and what the operator should consider doing.',
      [],
      alert,
    )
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
          title="Risk Alerts & AI Triage"
          description="Filter vessel, weather, and corridor anomalies and inspect AI-generated operational explanations."
          breadcrumbs={[{ label: 'Alerts' }]}
          icon={Bell}
          actions={
            <Button variant="secondary" size="md" onClick={reloadAlerts} loading={alertsLoading}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Alerts
            </Button>
          }
        />
      </motion.div>

      {/* Filter Bar */}
      <motion.div variants={staggerItem} className="maritime-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[13rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7a8699]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by alert type, description, or vessel..."
            aria-label="Filter alerts"
            className="maritime-input w-full py-2 pl-9 pr-3"
          />
        </div>

        <label className="cmd-label flex items-center gap-2">
          Scope:
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            aria-label="Filter by alert scope"
            className="maritime-input font-semibold"
          >
            <option value="all">All Corridor ({alerts.length})</option>
            <option value="role">{role} Focus ({relevantAlerts.length})</option>
          </select>
        </label>

        <label className="cmd-label flex items-center gap-2">
          Severity:
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
            className="maritime-input font-semibold"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>

        <label className="cmd-label flex items-center gap-2">
          Status:
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by resolution status"
            className="maritime-input font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active / Unresolved</option>
            <option value="resolved">Resolved</option>
          </select>
        </label>
      </motion.div>

      {alertsError && <ErrorState title="Could not fetch alerts" message={alertsError} onRetry={reloadAlerts} />}

      {alertsLoading ? (
        <CardSkeleton count={3} />
      ) : (
        <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Alerts List */}
          <section className="maritime-card flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/[0.06]">
              <span className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                {filteredAlerts.length > 0 && (
                  <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                    <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-[#ff4d4d] opacity-75" />
                    <span className="live-dot relative inline-flex h-2 w-2 rounded-full bg-[#ff4d4d]" />
                  </span>
                )}
                Alerts Queue
              </span>
              <span className="font-telemetry text-xs text-slate-500 dark:text-[#7a8699]">
                {filteredAlerts.length} shown
              </span>
            </div>

            {filteredAlerts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Bell}
                  title="No alerts match the current filters"
                  description="Adjust severity/status filters or check back when new AIS risk checks execute."
                />
              </div>
            ) : (
              <div className="max-h-[34rem] divide-y divide-slate-200/70 overflow-y-auto dark:divide-white/[0.06]">
                {filteredAlerts.map((alert) => {
                  const isSelected = selectedAlert?.id === alert.id
                  return (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => selectAlert(alert)}
                      className={`w-full px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-[#1a212b]/60 ${
                        isSelected
                          ? 'border-l-2 border-l-teal-500 bg-teal-500/10 dark:border-l-[#00e5c7] dark:bg-[#00e5c7]/[0.07]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-[#eef2f7]">
                          {alert.type || 'Risk Alert'}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={alert.severity || 'high'} pulse={(alert.severity || '').toLowerCase() === 'critical' && !alert.resolved} />
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#a8b3c4]">
                        {alert.description || alert.reason || 'Risk threshold crossed for a vessel.'}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#7a8699]">
                        <span className="font-telemetry">{alert.vessel?.name ? `Vessel: ${alert.vessel.name}` : 'Corridor event'}</span>
                        <span className="font-medium text-teal-600 dark:text-[#00e5c7]">
                          {alert.resolved ? 'Resolved' : 'Click for AI analysis →'}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* AI Explainer Panel */}
          <section className="maritime-card flex h-[38rem] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/[0.06]">
              <div className="font-display flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                <Bot className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" />
                CoastFlow AI Alert Explainer
              </div>
              {selectedAlert && (
                <Link
                  to="/contacts"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline dark:text-[#00e5c7]"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Coordinate
                </Link>
              )}
            </div>

            {!selectedAlert ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  icon={Bot}
                  title="Select an alert to analyze"
                  description="Choose any alert from the queue to review vessel telemetry, weather risk factors, and recommended operational safeguards."
                />
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200/80 bg-slate-50/70 px-5 py-3 text-xs dark:border-white/[0.06] dark:bg-[#07090d]">
                  <div className="font-display font-bold text-slate-900 dark:text-[#eef2f7]">
                    {selectedAlert.vessel?.name || selectedAlert.type || 'Vessel risk alert'}
                  </div>
                  <div className="mt-1 text-slate-600 dark:text-[#a8b3c4]">
                    {selectedAlert.description || selectedAlert.reason}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.map((msg, idx) => (
                    <div
                      key={`${msg.role}-${idx}`}
                      className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'ml-8 bg-slate-200/80 text-slate-900 dark:bg-[#1a212b] dark:text-[#eef2f7]'
                          : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800 dark:border-white/[0.08] dark:bg-[#07090d] dark:text-[#e6edf3]'
                      }`}
                    >
                      <div className="cmd-label mb-1">
                        {msg.role === 'user' ? 'Operator' : 'CoastFlow AI'}
                      </div>
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  ))}
                  {explaining && (
                    <div className="mr-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.08] dark:bg-[#07090d]">
                      <LineSkeleton lines={3} />
                    </div>
                  )}
                  {explainError && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:border-[#ffb020]/35 dark:bg-[#ffb020]/10 dark:text-[#ffd27d]">
                      {explainError}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    explainAlert(question)
                  }}
                  className="flex gap-2 border-t border-slate-200/80 p-3 dark:border-white/[0.06]"
                >
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask a follow-up question about this alert..."
                    aria-label="Ask follow-up question"
                    className="maritime-input min-w-0 flex-1 py-2 px-3.5"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    loading={explaining}
                    aria-label="Send question"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            )}
          </section>
        </motion.div>
      )}
    </motion.div>
  )
}
