import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Mail,
  Phone,
  Search,
  Send,
  ShieldAlert,
  Users,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { CardSkeleton, EmptyState, ErrorState } from '../components/StateFeedback'
import api from '../lib/api'
import Button from '../components/ui/Button'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

const severityStyles = {
  critical: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:border-[#ff4d4d]/40 dark:bg-[#ff4d4d]/10 dark:text-[#ff7a7a]',
  high: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:border-[#ffb020]/40 dark:bg-[#ffb020]/10 dark:text-[#ffb020]',
  medium: 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:border-[#ffb020]/30 dark:bg-[#ffb020]/[0.08] dark:text-[#ffb020]',
  low: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-white/[0.1] dark:bg-[#1a212b] dark:text-[#a8b3c4]',
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [role, setRole] = useState('all')
  const [organization, setOrganization] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [thread, setThread] = useState(null)
  const [selectedContact, setSelectedContact] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const loadDirectory = async () => {
    setLoading(true)
    setError(null)
    try {
      const [contactData, alertData] = await Promise.all([
        api.getContacts(),
        api.getAlerts(),
      ])
      setContacts(Array.isArray(contactData) ? contactData : [])
      setAlerts(Array.isArray(alertData) ? alertData.slice(0, 20) : [])
    } catch (err) {
      setError(err.message || 'Could not load contacts directory.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDirectory()
  }, [])

  const roles = useMemo(() => [...new Set(contacts.map((c) => c.role))].sort(), [contacts])
  const organizations = useMemo(() => [...new Set(contacts.map((c) => c.organization))].sort(), [contacts])

  const filteredContacts = contacts.filter((contact) => {
    const matchesRole = role === 'all' || contact.role === role
    const matchesOrg = organization === 'all' || contact.organization === organization
    const query = search.trim().toLowerCase()
    return (
      matchesRole &&
      matchesOrg &&
      (!query || [contact.name, contact.role, contact.organization].join(' ').toLowerCase().includes(query))
    )
  })

  const openThread = async (alert) => {
    setSelectedAlert(alert)
    setThread(null)
    try {
      const payload = await api.getAlertThread(alert.id)
      setThread(payload)
      setSelectedContact(payload.contacts?.[0]?.id || '')
    } catch (_) {}
  }

  const postMessage = async (event) => {
    event.preventDefault()
    if (!draft.trim() || !selectedAlert || !selectedContact || sending) return
    setSending(true)
    try {
      const message = await api.postAlertThreadMessage(selectedAlert.id, {
        contact_id: selectedContact,
        message_text: draft.trim(),
      })
      setThread((current) => ({ ...current, messages: [...(current?.messages || []), message] }))
      setDraft('')
    } catch (_) {}
    finally {
      setSending(false)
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
          title="Contacts & Coordination"
          description="Operational harbour master directory and incident response coordination threads."
          breadcrumbs={[{ label: 'Contacts' }]}
          icon={Users}
        />
      </motion.div>

      {error && <ErrorState title="Directory load issue" message={error} onRetry={loadDirectory} />}

      {loading ? (
        <CardSkeleton count={6} />
      ) : (
        <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          {/* Directory */}
          <section className="space-y-4">
            <div className="maritime-card flex flex-wrap items-center gap-2.5 p-4">
              <div className="relative min-w-[13rem] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7a8699]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search contacts..."
                  aria-label="Search contacts"
                  className="maritime-input w-full py-2 pl-9 pr-3"
                />
              </div>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                aria-label="Filter by role"
                className="maritime-input"
              >
                <option value="all">All roles</option>
                {roles.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                aria-label="Filter by organization"
                className="maritime-input max-w-[14rem]"
              >
                <option value="all">All organizations</option>
                {organizations.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#7a8699]">
              <span className="cmd-label">Directory</span>
              <span className="font-telemetry">{filteredContacts.length} contacts</span>
            </div>

            {filteredContacts.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No contacts match these filters"
                description="Reset search filters or verify backend seed data."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredContacts.map((contact) => (
                  <article key={contact.id} className="maritime-card maritime-card-hover p-4">
                    <div className="flex items-start gap-3">
                      <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-800 dark:border-white/[0.1] dark:bg-[#1a212b] dark:text-[#eef2f7]">
                        {contact.name
                          .split(' ')
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display truncate text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                          {contact.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-[#a8b3c4]">
                          {contact.role}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-1.5 text-[11px] text-slate-600 dark:text-[#7a8699]">
                      <p className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-[#5b6678]" />
                        <span className="truncate">{contact.organization}</span>
                      </p>
                      <p className="font-telemetry telemetry-value flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-[#5b6678]" />
                        {contact.phone}
                      </p>
                      <p className="flex items-center gap-2 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-[#5b6678]" />
                        <span className="truncate">{contact.email}</span>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Coordination Thread Inbox */}
          <aside className="maritime-card flex min-h-[28rem] max-h-[42rem] flex-col overflow-hidden">
            {!selectedAlert ? (
              <>
                <div className="border-b border-slate-200/80 p-4 dark:border-white/[0.06]">
                  <p className="cmd-label">
                    Coordination Inbox
                  </p>
                  <h3 className="font-display mt-1 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                    Latest Alert Threads
                  </h3>
                </div>
                <div className="flex-1 divide-y divide-slate-200/70 overflow-y-auto dark:divide-white/[0.06]">
                  {alerts.length === 0 ? (
                    <p className="p-5 text-xs text-slate-500 dark:text-[#7a8699]">No active alerts available.</p>
                  ) : (
                    alerts.map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => openThread(alert)}
                        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-[#1a212b]/60"
                      >
                        <div className={`rounded-lg border p-2 ${severityStyles[alert.severity] || severityStyles.low}`}>
                          <ShieldAlert className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display truncate text-xs font-bold text-slate-900 dark:text-[#eef2f7]">
                            {alert.type || 'Risk alert'}
                          </div>
                          <div className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-[#7a8699]">
                            {alert.description || alert.reason}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 dark:text-[#5b6678]" />
                      </button>
                    ))
                  )}
                </div>
              </>
            ) : (
              <ThreadPanel
                alert={selectedAlert}
                thread={thread}
                selectedContact={selectedContact}
                setSelectedContact={setSelectedContact}
                draft={draft}
                setDraft={setDraft}
                sending={sending}
                onBack={() => setSelectedAlert(null)}
                onSubmit={postMessage}
              />
            )}
          </aside>
        </motion.div>
      )}
    </motion.div>
  )
}

function ThreadPanel({
  alert,
  thread,
  selectedContact,
  setSelectedContact,
  draft,
  setDraft,
  sending,
  onBack,
  onSubmit,
}) {
  return (
    <>
      <div className="flex items-center gap-2 border-b border-slate-200/80 p-4 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to alerts"
          className="rounded p-1 text-slate-400 hover:text-slate-900 dark:hover:text-[#eef2f7]"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="font-display truncate text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
            {alert.type || 'Alert thread'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-[#7a8699]">
            {alert.severity} severity · coordination thread
          </p>
        </div>
      </div>

      <div className="border-b border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-[#07090d]">
        {thread?.role_tags?.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {thread.role_tags.map((tag) => (
              <span
                key={tag}
                className="font-telemetry rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-[#ffb020]/30 dark:bg-[#ffb020]/10 dark:text-[#ffb020]"
              >
                @{tag}
              </span>
            ))}
          </div>
        )}
        <p className="text-xs leading-relaxed text-slate-600 dark:text-[#a8b3c4]">
          {alert.description || alert.reason}
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {thread?.messages?.length ? (
          thread.messages.map((message) => (
            <div
              key={message.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-[#07090d]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-telemetry telemetry-value text-[11px] font-semibold">
                  {message.contact?.name}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-[#7a8699]">{message.contact?.role}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-[#e6edf3]">
                {message.message_text}
              </p>
            </div>
          ))
        ) : (
          <div className="cmd-shimmer rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 dark:border-white/[0.1] dark:text-[#7a8699]">
            No updates yet. Post the first operational note.
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-2 border-t border-slate-200/80 p-3 dark:border-white/[0.06]">
        <select
          value={selectedContact}
          onChange={(e) => setSelectedContact(e.target.value)}
          className="maritime-input w-full py-2"
        >
          <option value="">Post as...</option>
          {thread?.contacts?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.role}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Share an operational update..."
            className="maritime-input min-w-0 flex-1 py-2 px-3"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={sending}
            disabled={!selectedContact}
            aria-label="Post update"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </>
  )
}
