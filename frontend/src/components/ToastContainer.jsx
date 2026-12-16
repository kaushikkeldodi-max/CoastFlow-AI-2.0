import React from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Bell, CheckCircle2, Info, X } from 'lucide-react'
import { useCoastFlow } from '../store/CoastFlowContext'

const TONE_MAP = {
  critical: {
    border: 'border-rose-500/45 dark:border-[#ff4d4d]/40',
    badgeBg: 'bg-rose-500/15 text-rose-500 dark:bg-[#ff4d4d]/15 dark:text-[#ff7a7a]',
    progress: 'bg-rose-500 dark:bg-[#ff4d4d]',
    accentRail: 'bg-rose-500 dark:bg-[#ff4d4d]',
    icon: AlertTriangle,
  },
  high: {
    border: 'border-amber-500/45 dark:border-[#ffb020]/40',
    badgeBg: 'bg-amber-500/15 text-amber-600 dark:bg-[#ffb020]/15 dark:text-[#ffc75c]',
    progress: 'bg-amber-400 dark:bg-[#ffb020]',
    accentRail: 'bg-amber-400 dark:bg-[#ffb020]',
    icon: Bell,
  },
  success: {
    border: 'border-teal-500/45 dark:border-[#00e5c7]/35',
    badgeBg: 'bg-teal-500/15 text-teal-600 dark:bg-[#00e5c7]/15 dark:text-[#00e5c7]',
    progress: 'bg-teal-500 dark:bg-[#00e5c7]',
    accentRail: 'bg-teal-500 dark:bg-[#00e5c7]',
    icon: CheckCircle2,
  },
  info: {
    border: 'border-slate-300 dark:border-white/[0.12]',
    badgeBg: 'bg-slate-100 text-slate-700 dark:bg-[#1a212b] dark:text-[#eef2f7]',
    progress: 'bg-teal-500 dark:bg-[#00e5c7]',
    accentRail: 'bg-teal-500 dark:bg-[#00e5c7]',
    icon: Info,
  },
}

export default function ToastContainer() {
  const { toasts, dismissToast } = useCoastFlow()
  const navigate = useNavigate()

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[3000] flex w-[min(92vw,25rem)] flex-col gap-2.5"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const tone = TONE_MAP[toast.severity] || TONE_MAP.info
          const Icon = tone.icon
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`pointer-events-auto maritime-glass relative overflow-hidden ${tone.border} p-3.5 pl-4`}
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1 ${tone.accentRail}`} aria-hidden="true" />
              <div className="flex items-start gap-3">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.badgeBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xs font-semibold text-slate-900 dark:text-[#eef2f7]">
                    {toast.title}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-[#7a8699]">
                    {toast.message}
                  </div>
                  {toast.actionPath && (
                    <button
                      type="button"
                      onClick={() => {
                        dismissToast(toast.id)
                        navigate(toast.actionPath)
                      }}
                      className="mt-2 text-[11px] font-semibold text-teal-600 transition hover:underline dark:text-[#00e5c7]"
                    >
                      {toast.actionLabel || 'Inspect →'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="rounded-md p-1 text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 6.5, ease: 'linear' }}
                className={`absolute bottom-0 left-0 right-0 h-0.5 origin-left opacity-80 ${tone.progress}`}
              />
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
