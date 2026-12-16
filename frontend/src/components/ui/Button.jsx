import React from 'react'
import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary:
    'bg-[#00e5c7] text-[#07090d] font-display font-bold shadow-[0_0_20px_-6px_rgba(0,229,199,0.55)] hover:bg-[#1ff0d4] border border-[#00e5c7]/60',
  secondary:
    'border border-slate-300 bg-white text-slate-700 font-semibold hover:border-slate-400 hover:bg-slate-50 dark:border-white/[0.09] dark:bg-[#131920] dark:text-[#e6edf3] dark:hover:border-white/[0.18] dark:hover:bg-[#1a212b]',
  ghost:
    'border border-transparent bg-transparent text-slate-600 font-semibold hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]',
  danger:
    'border border-rose-500/40 bg-rose-500/12 text-rose-700 font-semibold hover:bg-rose-500/20 dark:border-[#ff4d4d]/40 dark:bg-[#ff4d4d]/12 dark:text-[#ff7a7a] dark:hover:bg-[#ff4d4d]/20',
}

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-3.5 text-xs rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
}

const CONTENT_GAPS = {
  sm: 'gap-1.5',
  md: 'gap-2',
  lg: 'gap-2',
}

/**
 * Unified CoastFlow button supporting primary/secondary/ghost/danger hierarchy
 * and zero-layout-shift loading state (keeps button width identical when spinning).
 */
export default function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const isButton = Component === 'button'

  return (
    <Component
      {...(isButton ? { type, disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      className={`inline-grid place-items-center transition-all duration-150 ease-out hover:brightness-110 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      <span
        className={`[grid-area:1/1] inline-flex items-center justify-center ${
          CONTENT_GAPS[size] || CONTENT_GAPS.md
        } ${loading ? 'invisible' : 'visible'}`}
      >
        {children}
      </span>
      {loading && (
        <span className="[grid-area:1/1] inline-flex items-center justify-center">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        </span>
      )}
    </Component>
  )
}
