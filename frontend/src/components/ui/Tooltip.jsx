import React, { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const POSITIONS = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
}

/**
 * Lightweight dark-glass tooltip triggered smoothly on hover and keyboard focus.
 */
export default function Tooltip({ content, side = 'bottom', className = '', children }) {
  const [visible, setVisible] = useState(false)
  const tooltipId = useId()

  if (!content) return children

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      aria-describedby={visible ? tooltipId : undefined}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className={`pointer-events-none absolute z-[2500] whitespace-nowrap rounded-md border border-slate-700/80 bg-[#0d1117]/95 px-2.5 py-1 text-[11px] font-medium text-[#eef2f7] shadow-elevation-2 backdrop-blur-md dark:border-white/[0.1] ${
              POSITIONS[side] || POSITIONS.bottom
            }`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
