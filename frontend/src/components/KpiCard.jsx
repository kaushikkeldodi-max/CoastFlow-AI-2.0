import React, { useEffect, useRef, useState } from 'react'
import { Minus, TrendingDown, TrendingUp } from 'lucide-react'

function parseNumericFormat(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { prefix: '', target: value, suffix: '', decimals: Number.isInteger(value) ? 0 : 1 }
  }
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  const match = trimmed.match(/^([^0-9-]*)(-?[\d,]+(?:\.(\d+))?)([^0-9.]*)$/)
  if (!match) return null
  const num = Number(match[2].replace(/,/g, ''))
  if (!Number.isFinite(num)) return null
  const decimals = match[3] ? match[3].length : 0
  return { prefix: match[1] || '', target: num, suffix: match[4] || '', decimals }
}

function useAnimatedValue(rawValue) {
  const parsed = parseNumericFormat(rawValue)
  const [display, setDisplay] = useState(rawValue)
  const [changedTick, setChangedTick] = useState(0)
  const prevTargetRef = useRef(0)

  useEffect(() => {
    if (!parsed) {
      setDisplay(rawValue)
      return undefined
    }

    const from = prevTargetRef.current
    const to = parsed.target
    if (from !== to) {
      setChangedTick((c) => c + 1)
    }
    prevTargetRef.current = to

    if (from === to) {
      setDisplay(
        `${parsed.prefix}${to.toLocaleString(undefined, {
          minimumFractionDigits: parsed.decimals,
          maximumFractionDigits: parsed.decimals,
        })}${parsed.suffix}`,
      )
      return undefined
    }

    let rafId = null
    const duration = 520
    const start = performance.now()

    const tick = (now) => {
      const elapsed = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - elapsed) ** 3
      const current = from + (to - from) * eased
      const formatted = current.toLocaleString(undefined, {
        minimumFractionDigits: parsed.decimals,
        maximumFractionDigits: parsed.decimals,
      })
      setDisplay(`${parsed.prefix}${formatted}${parsed.suffix}`)
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [rawValue])

  return { display, changedTick }
}

export default function KpiCard({
  label,
  value,
  note,
  trend = null,
  icon: Icon,
  accent = 'neutral', // 'live' | 'amber' | 'crimson' | 'neutral' (backward-compatible with legacy names)
  live = false,
  onClick,
  className = '',
}) {
  const Wrapper = onClick ? 'button' : 'article'
  const { display: displayedValue, changedTick } = useAnimatedValue(value)

  // Strict accent restraint: #00e5c7 ONLY for live/active telemetry, #ffb020 warning, #ff4d4d critical.
  const normalizedTone =
    live || accent === 'live'
      ? 'live'
      : accent === 'amber'
      ? 'amber'
      : accent === 'rose' || accent === 'crimson'
      ? 'crimson'
      : 'neutral'

  const iconFrame =
    normalizedTone === 'live'
      ? 'border-[#00e5c7]/25 bg-[#00e5c7]/[0.07] text-[#00e5c7]'
      : normalizedTone === 'amber'
      ? 'border-[#ffb020]/25 bg-[#ffb020]/[0.07] text-[#ffb020]'
      : normalizedTone === 'crimson'
      ? 'border-[#ff4d4d]/30 bg-[#ff4d4d]/[0.08] text-[#ff4d4d]'
      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#8b949e]'

  const numberTone =
    normalizedTone === 'live'
      ? 'text-teal-700 dark:text-[#00e5c7]'
      : normalizedTone === 'crimson'
      ? 'text-rose-600 dark:text-[#ff4d4d]'
      : normalizedTone === 'amber'
      ? 'text-amber-600 dark:text-[#ffb020]'
      : 'text-slate-900 dark:text-[#eef2f7]'

  const trendTone =
    trend?.direction === 'up'
      ? 'border-[#00e5c7]/25 bg-[#00e5c7]/[0.07] text-teal-700 dark:text-[#00e5c7]'
      : trend?.direction === 'down'
      ? 'border-[#ff4d4d]/30 bg-[#ff4d4d]/[0.08] text-rose-700 dark:text-[#ff4d4d]'
      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.07] dark:bg-[#1a212b] dark:text-[#7a8699]'

  const TrendIcon =
    trend?.direction === 'up' ? TrendingUp : trend?.direction === 'down' ? TrendingDown : Minus

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group maritime-card maritime-card-hover p-5 text-left ${
        live ? 'maritime-card-live' : ''
      } ${onClick ? 'cursor-pointer active:scale-[0.99]' : ''} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {live && (
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-[#00e5c7]" />
              <span className="live-dot relative inline-flex h-2 w-2 rounded-full bg-[#00e5c7]" />
            </span>
          )}
          <span className="cmd-label truncate">{label}</span>
        </div>
        {Icon && (
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-transform duration-150 group-hover:scale-105 ${iconFrame}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2">
        <div
          key={changedTick > 0 ? 'num' : 'init'}
          className={`font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl transition-opacity duration-150 ${numberTone}`}
        >
          {displayedValue}
        </div>
        {trend?.label && (
          <span
            className={`font-telemetry inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${trendTone}`}
          >
            <TrendIcon className="h-3 w-3" />
            {trend.label}
          </span>
        )}
      </div>

      {note && <p className="mt-2 font-telemetry text-[11px] text-slate-500 dark:text-[#6e7b8b]">{note}</p>}
    </Wrapper>
  )
}
