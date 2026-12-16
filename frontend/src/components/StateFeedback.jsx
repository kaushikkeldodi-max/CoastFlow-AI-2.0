import React from 'react'
import { AlertTriangle, Compass, Inbox, RefreshCw } from 'lucide-react'

export function PageSkeleton({ cards = 4, rows = 3 }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading content">
      <div className="space-y-2 border-b border-slate-200 pb-5 dark:border-white/[0.06]">
        <div className="cmd-shimmer h-3 w-36 rounded bg-slate-200 dark:bg-[#1a212b]" />
        <div className="cmd-shimmer h-7 w-64 rounded bg-slate-200 dark:bg-[#1a212b]" />
        <div className="cmd-shimmer h-4 w-96 max-w-full rounded bg-slate-200/80 dark:bg-[#131920]" />
      </div>

      {cards > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: cards }).map((_, idx) => (
            <div key={idx} className="maritime-card relative overflow-hidden p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="cmd-shimmer h-3 w-24 rounded bg-slate-200 dark:bg-[#1a212b]" />
                <div className="cmd-shimmer h-9 w-9 rounded-lg bg-slate-200 dark:bg-[#1a212b]" />
              </div>
              <div className="cmd-shimmer h-8 w-20 rounded bg-slate-200 dark:bg-[#1a212b]" />
              <div className="cmd-shimmer h-3 w-32 rounded bg-slate-200/70 dark:bg-[#131920]" />
            </div>
          ))}
        </div>
      )}

      <div className="maritime-card p-5 space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="cmd-shimmer h-12 w-full rounded-lg bg-slate-100 dark:bg-[#131920]" />
        ))}
      </div>
    </div>
  )
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="maritime-card p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="cmd-shimmer h-10 w-10 rounded-lg bg-slate-200 dark:bg-[#1a212b]" />
            <div className="flex-1 space-y-2">
              <div className="cmd-shimmer h-4 w-2/3 rounded bg-slate-200 dark:bg-[#1a212b]" />
              <div className="cmd-shimmer h-3 w-1/2 rounded bg-slate-200/80 dark:bg-[#131920]" />
            </div>
          </div>
          <div className="cmd-shimmer h-16 w-full rounded-lg bg-slate-100 dark:bg-[#131920]" />
        </div>
      ))}
    </div>
  )
}

export function LineSkeleton({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`} aria-busy="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="cmd-shimmer h-3.5 rounded bg-slate-200 dark:bg-[#1a212b]"
          style={{ width: `${Math.max(48, 95 - idx * 14)}%` }}
        />
      ))}
    </div>
  )
}

export function ChartSkeleton({ heightClass = 'h-[280px]' }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading chart data"
      className={`maritime-card flex flex-col justify-between p-4 ${heightClass}`}
    >
      <div className="flex items-center gap-4">
        <div className="cmd-shimmer h-3 w-28 rounded bg-slate-200 dark:bg-[#1a212b]" />
        <div className="cmd-shimmer h-3 w-28 rounded bg-slate-200 dark:bg-[#1a212b]" />
      </div>
      <div className="flex flex-1 items-end gap-2 pt-6 pb-3">
        {[34, 48, 42, 60, 54, 72, 65, 82, 76, 68, 86, 78].map((pct, i) => (
          <div
            key={i}
            className="cmd-shimmer flex-1 rounded-t-md bg-slate-200/80 dark:bg-[#1a212b]"
            style={{ height: `${pct}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between">
        <div className="cmd-shimmer h-2.5 w-14 rounded bg-slate-200 dark:bg-[#1a212b]" />
        <div className="cmd-shimmer h-2.5 w-14 rounded bg-slate-200 dark:bg-[#1a212b]" />
        <div className="cmd-shimmer h-2.5 w-14 rounded bg-slate-200 dark:bg-[#1a212b]" />
      </div>
    </div>
  )
}

export function MapSkeleton({ className = 'h-full min-h-[360px]' }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading map view"
      className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-white/[0.08] dark:bg-[#07090d] ${className}`}
    >
      <div className="cmd-shimmer pointer-events-none absolute inset-0 opacity-75" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_45%,rgba(0,229,199,0.08),transparent_60%)]" />
      <div className="relative flex h-full flex-col justify-between p-4">
        <div className="flex items-center gap-2">
          <div className="cmd-shimmer h-9 w-44 rounded-lg bg-slate-200 dark:bg-[#131920]" />
          <div className="cmd-shimmer h-9 w-36 rounded-lg bg-slate-200 dark:bg-[#131920]" />
        </div>
        <div className="mx-auto flex flex-col items-center gap-2 text-xs text-slate-500 dark:text-[#7a8699]">
          <Compass className="h-7 w-7 animate-spin text-teal-600/80 dark:text-[#00e5c7]" />
          <span className="font-telemetry text-[11px] uppercase tracking-wider">Initializing corridor chart...</span>
        </div>
        <div className="cmd-shimmer h-24 w-72 rounded-xl bg-slate-200/80 dark:bg-[#131920]" />
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'No data available', description = '', action = null }) {
  return (
    <div className="maritime-card relative flex flex-col items-center justify-center overflow-hidden p-10 text-center">
      <div aria-hidden="true" className="cmd-shimmer pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.09] dark:bg-[#1a212b] dark:text-[#7a8699]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display relative text-sm font-semibold text-slate-800 dark:text-[#eef2f7]">{title}</h3>
      {description && (
        <p className="relative mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-[#7a8699]">
          {description}
        </p>
      )}
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-700 dark:border-[#ff4d4d]/35 dark:bg-[#ff4d4d]/[0.08] dark:text-[#ff9b9b] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-[#ff4d4d]" />
        <div>
          <div className="font-display font-semibold">{title}</div>
          {message && <div className="mt-0.5 opacity-90">{message}</div>}
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold transition-all duration-150 hover:bg-rose-500/15 active:scale-[0.98] dark:border-[#ff4d4d]/40 dark:hover:bg-[#ff4d4d]/15"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  )
}
