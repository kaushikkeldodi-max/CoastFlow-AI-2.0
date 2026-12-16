import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'

/**
 * Animated accessible dropdown selector with accent focus ring and smooth transition.
 */
export default function DropdownSelect({
  value,
  options = [],
  onChange,
  icon: Icon,
  prefix,
  ariaLabel,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    const handleOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const normalized = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt,
  )
  const selected = normalized.find((opt) => opt.value === value) || normalized[0]

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 text-xs text-slate-700 transition-all duration-150 hover:border-slate-300 focus:border-[#00e5c7] focus:ring-2 focus:ring-[#00e5c7]/20 dark:border-white/[0.09] dark:bg-[#131920] dark:text-[#e6edf3] dark:hover:border-white/[0.18] dark:hover:bg-[#1a212b]"
      >
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-[#7a8699]" />}
        {prefix && <span className="hidden xl:inline text-slate-500 dark:text-[#7a8699]">{prefix}</span>}
        <span className="font-semibold text-slate-900 dark:text-[#eef2f7] whitespace-nowrap">
          {selected?.label}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 dark:text-[#7a8699] transition-transform duration-150 ${
            open ? 'rotate-180 text-teal-600 dark:text-[#00e5c7]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="maritime-glass absolute right-0 top-full z-[1500] mt-1.5 min-w-[11rem] overflow-hidden p-1"
          >
            {normalized.map((option) => {
              const isSelected = option.value === value
              return (
                <li key={option.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.(option.value)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150 ${
                      isSelected
                        ? 'bg-[#00e5c7]/10 text-teal-700 dark:bg-[#00e5c7]/10 dark:text-[#00e5c7]'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-[#a8b3c4] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]'
                    }`}
                  >
                    <span>{option.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-teal-600 dark:text-[#00e5c7]" />}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
