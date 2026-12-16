import React from 'react'

const STATUS_MAP = {
  connected: {
    dot: 'bg-[#00e5c7]',
    ring: 'bg-[#00e5c7]',
    badge:
      'border-[#00e5c7]/30 bg-[#00e5c7]/[0.08] text-teal-800 dark:text-[#00e5c7]',
    label: 'Live Connected',
  },
  connecting: {
    dot: 'bg-[#ffb020]',
    ring: 'bg-[#ffb020]',
    badge:
      'border-[#ffb020]/30 bg-[#ffb020]/[0.08] text-amber-800 dark:text-[#ffb020]',
    label: 'Connecting...',
  },
  disconnected: {
    dot: 'bg-[#ff4d4d]',
    ring: 'bg-[#ff4d4d]',
    badge:
      'border-[#ff4d4d]/35 bg-[#ff4d4d]/[0.08] text-rose-800 dark:text-[#ff4d4d]',
    label: 'Disconnected',
  },
  critical: {
    dot: 'bg-[#ff4d4d]',
    ring: 'bg-[#ff4d4d]',
    badge:
      'border-[#ff4d4d]/35 bg-[#ff4d4d]/[0.08] text-rose-800 dark:text-[#ff4d4d]',
    label: 'Critical',
  },
  high: {
    dot: 'bg-[#ffb020]',
    badge:
      'border-[#ffb020]/30 bg-[#ffb020]/[0.08] text-amber-800 dark:text-[#ffb020]',
    label: 'High',
  },
  medium: {
    dot: 'bg-[#ffb020]',
    badge:
      'border-[#ffb020]/25 bg-[#ffb020]/[0.06] text-amber-800 dark:text-[#ffb020]',
    label: 'Medium',
  },
  low: {
    dot: 'bg-slate-400 dark:bg-[#7a8699]',
    badge:
      'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/[0.1] dark:bg-[#1a212b] dark:text-[#b4becb]',
    label: 'Low',
  },
  underway: {
    dot: 'bg-[#00e5c7]',
    ring: 'bg-[#00e5c7]',
    badge:
      'border-[#00e5c7]/25 bg-[#00e5c7]/[0.06] text-teal-800 dark:text-[#8beee0]',
    label: 'Underway',
  },
  arrived: {
    dot: 'bg-[#00e5c7]',
    badge:
      'border-[#00e5c7]/25 bg-[#00e5c7]/[0.06] text-teal-800 dark:text-[#00e5c7]',
    label: 'Arrived',
  },
  en_route: {
    dot: 'bg-[#ffb020]',
    badge:
      'border-[#ffb020]/30 bg-[#ffb020]/[0.07] text-amber-800 dark:text-[#ffb020]',
    label: 'En Route',
  },
  delivered: {
    dot: 'bg-[#00e5c7]',
    badge:
      'border-[#00e5c7]/25 bg-[#00e5c7]/[0.06] text-teal-800 dark:text-[#00e5c7]',
    label: 'Delivered',
  },
}

export default function StatusBadge({ status = 'disconnected', label, pulse = false, className = '' }) {
  const key = String(status || 'disconnected').toLowerCase()
  const config = STATUS_MAP[key] || {
    dot: 'bg-slate-400 dark:bg-[#7a8699]',
    badge:
      'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#b4becb]',
    label: status || 'Unknown',
  }

  return (
    <span
      className={`font-telemetry inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider leading-none ${config.badge} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {pulse && config.ring && (
          <span
            className={`live-ring absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ring}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${pulse ? 'live-dot' : ''} ${config.dot}`} />
      </span>
      <span>{label || config.label}</span>
    </span>
  )
}
