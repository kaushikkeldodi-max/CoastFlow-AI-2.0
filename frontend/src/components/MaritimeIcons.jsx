import React, { useId } from 'react'
import { resolveVesselHullProfile } from './ship3d/hullProfiles'

function sanitizeId(raw) {
  return String(raw || 'id').replace(/[^a-zA-Z0-9_-]/g, '')
}

/**
 * CoastFlow AI primary maritime crest: sonar arc, compass crosshairs, faceted vessel prow, and dual coastal waves.
 */
export function CoastFlowLogo({ size = 36, className = '' }) {
  const uid = sanitizeId(useId())
  const bgId = `cf-bg-${uid}`
  const rimId = `cf-rim-${uid}`
  const prowRId = `cf-prow-r-${uid}`
  const waveId = `cf-wave-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={bgId} cx="32" cy="18" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#13335F" />
          <stop offset="65%" stopColor="#091B36" />
          <stop offset="100%" stopColor="#040B18" />
        </radialGradient>
        <linearGradient id={rimId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id={prowRId} x1="32" y1="14" x2="45" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={waveId} x1="10" y1="42" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
      </defs>

      <rect x="2.5" y="2.5" width="59" height="59" rx="16" fill={`url(#${bgId})`} stroke={`url(#${rimId})`} strokeWidth="2.2" />
      <rect x="4.8" y="4.8" width="54.4" height="54.4" rx="14" stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />

      {/* Sonar ring & cardinal compass ticks */}
      <circle cx="32" cy="30" r="20" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 4" opacity="0.35" />
      <path d="M15 24 A19 19 0 0 1 49 24" stroke="#22d3ee" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" />
      <line x1="32" y1="7.5" x2="32" y2="11" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
      <line x1="9" y1="30" x2="12.5" y2="30" stroke="#38bdf8" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />
      <line x1="51.5" y1="30" x2="55" y2="30" stroke="#38bdf8" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />

      {/* Navigation masthead beacon */}
      <circle cx="32" cy="13.5" r="2.2" fill="#22d3ee" />
      <circle cx="32" cy="13.5" r="4.5" stroke="#22d3ee" strokeWidth="0.9" opacity="0.4" />

      {/* Sculpted dual-faceted vessel bow */}
      <path d="M32 16.5 L44.5 34.5 L32 39.2 L19.5 34.5 Z" fill="#f1f5f9" />
      <path d="M32 16.5 L44.5 34.5 L32 39.2 Z" fill={`url(#${prowRId})`} />
      <line x1="32" y1="16.8" x2="32" y2="39" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.65" />

      {/* Bridge visor & running sidelights */}
      <path d="M27.2 25.5 H36.8 L38.2 29.2 H25.8 Z" fill="#071326" />
      <circle cx="23.5" cy="32.5" r="1.1" fill="#f43f5e" />
      <circle cx="40.5" cy="32.5" r="1.1" fill="#10b981" />

      {/* Coastal swell ribbons */}
      <path
        d="M11 43.2 C18.5 38.8, 25.5 46.2, 32 42 C38.5 37.8, 45.5 45.2, 53 40.8"
        stroke={`url(#${waveId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M15.5 50.2 C21.5 47, 27 52, 32 49 C37 46, 42.5 51, 48.5 47.8"
        stroke="#38bdf8"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  )
}

/**
 * Class-matched architectural naval crest (Deep-Sea Container, Coastal Feeder, Product Tanker, Harbour Tug).
 */
export function ShipClassLogo({ vessel, size = 36, className = '' }) {
  const uid = sanitizeId(useId())
  const profile = resolveVesselHullProfile(vessel)
  const hullKey = profile.key
  const bgId = `ship-bg-${uid}`

  const palette = {
    container: { ring: '#0ea5e9', topBg: '#102A4C', botBg: '#061121', hull: '#1e3a5f', stripe: '#38bdf8', badgeText: 'CONT' },
    coaster: { ring: '#14b8a6', topBg: '#0F3338', botBg: '#051518', hull: '#115e59', stripe: '#2dd4bf', badgeText: 'FEED' },
    tanker: { ring: '#f97316', topBg: '#36161B', botBg: '#14080B', hull: '#7f1d1d', stripe: '#fb923c', badgeText: 'TANK' },
    tug: { ring: '#f59e0b', topBg: '#2C2312', botBg: '#0E121D', hull: '#1e3a5f', stripe: '#fbbf24', badgeText: 'TUG' },
  }[hullKey] || { ring: '#0ea5e9', topBg: '#102A4C', botBg: '#061121', hull: '#1e3a5f', stripe: '#38bdf8', badgeText: 'AIS' }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.topBg} />
          <stop offset="100%" stopColor={palette.botBg} />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="52" height="52" rx="14" fill={`url(#${bgId})`} stroke={palette.ring} strokeWidth="1.8" strokeOpacity="0.8" />
      <rect x="4" y="4" width="48" height="48" rx="12" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />

      {/* Nautical chart grid hairlines */}
      <line x1="28" y1="6" x2="28" y2="50" stroke={palette.stripe} strokeWidth="0.6" strokeOpacity="0.16" strokeDasharray="2 3" />
      <line x1="6" y1="28" x2="50" y2="28" stroke={palette.stripe} strokeWidth="0.6" strokeOpacity="0.16" strokeDasharray="2 3" />

      {/* Top-right class pip */}
      <circle cx="46" cy="10" r="2.2" fill={palette.ring} />

      {hullKey === 'tug' ? (
        <>
          {/* Broad Harbour Push-Tug with panoramic wheelhouse, twin funnels & bow rubber fender */}
          <path d="M10 31.5 L13.5 38.5 H41.5 L47 30 L44.5 27.5 H12.5 Z" fill={palette.hull} stroke="#94a3b8" strokeWidth="1" />
          <path d="M13 36.2 H42.5" stroke={palette.stripe} strokeWidth="1.8" strokeLinecap="round" />
          {/* Heavy black push-bow rubber fender */}
          <path d="M44.2 28.2 C48.2 29.2 48.2 34.5 44 36.2" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44.2 28.2 C48.2 29.2 48.2 34.5 44 36.2" stroke="#64748b" strokeWidth="0.8" strokeLinecap="round" />
          {/* Twin angled exhaust stacks */}
          <path d="M16 20 L14.5 13.5 H17.8 L19.2 20 Z" fill={palette.stripe} />
          <path d="M20.2 20 L19.2 15 H21.8 L22.8 20 Z" fill="#64748b" />
          {/* 360-degree glass wheelhouse */}
          <rect x="20.5" y="18" width="15" height="9.5" rx="2" fill="#f1f5f9" />
          <rect x="22.5" y="19.8" width="11" height="3.6" rx="0.8" fill="#0c4a6e" />
          <rect x="23" y="20.2" width="4" height="2.8" rx="0.4" fill="#38bdf8" opacity="0.85" />
          {/* Roof radar & fire monitor */}
          <line x1="28" y1="12.5" x2="28" y2="18" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="24.5" y1="14" x2="31.5" y2="14" stroke={palette.stripe} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M35.5 22 L40 20" stroke="#38bdf8" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ) : hullKey === 'tanker' ? (
        <>
          {/* Oil / Chemical Product Tanker with forecastle, deck piping manifold & aft house */}
          <path d="M7.5 32.5 L11.2 38.5 H43.5 L48.8 29.8 L42.5 28.5 L40.5 30.2 H15 L10 28.2 Z" fill={palette.hull} stroke="#fda4af" strokeWidth="0.9" />
          <path d="M11 36.2 H44.8" stroke={palette.stripe} strokeWidth="1.6" strokeLinecap="round" />
          {/* Longitudinal deck cargo pipes & pump domes */}
          <line x1="18.5" y1="29" x2="41.5" y2="29" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <rect x="23" y="25.2" width="3.5" height="4.5" rx="0.8" fill={palette.stripe} />
          <rect x="29.5" y="26" width="3.2" height="3.8" rx="0.8" fill="#e2e8f0" />
          <rect x="35.5" y="26.2" width="2.8" height="3.5" rx="0.7" fill={palette.stripe} />
          {/* White aft accommodation tower + oxide stack */}
          <rect x="9.5" y="19" width="7.8" height="11.2" rx="1.2" fill="#f8fafc" />
          <rect x="11" y="21" width="4.8" height="2.4" rx="0.5" fill="#0f172a" />
          <rect x="11.5" y="25" width="3.8" height="1.5" rx="0.4" fill="#64748b" />
          <rect x="8.8" y="14.2" width="2.8" height="5" rx="0.6" fill={palette.stripe} />
          <line x1="14" y1="14.5" x2="14" y2="19" stroke="#94a3b8" strokeWidth="1.1" />
        </>
      ) : hullKey === 'coaster' ? (
        <>
          {/* Agile Coastal Feeder with forward crane, cargo hold covers & TEU stacks */}
          <path d="M8 32.5 L11.5 38.5 H42.5 L47.8 30.2 H40.5 L39 32 H15.5 L10.5 29.8 Z" fill={palette.hull} stroke="#5eead4" strokeWidth="0.9" />
          <path d="M11.2 36.2 H44" stroke={palette.stripe} strokeWidth="1.6" strokeLinecap="round" />
          {/* Two container bays */}
          <rect x="20" y="27.2" width="6.2" height="4.4" rx="0.6" fill="#0284c7" />
          <rect x="26.8" y="27.2" width="6.2" height="4.4" rx="0.6" fill="#14b8a6" />
          <rect x="21.8" y="22.4" width="6" height="4.2" rx="0.6" fill="#38bdf8" />
          {/* Forward cargo crane jib */}
          <line x1="36.2" y1="31.5" x2="36.2" y2="20" stroke="#e2e8f0" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="36.2" y1="20" x2="43.5" y2="17" stroke={palette.stripe} strokeWidth="1.5" strokeLinecap="round" />
          {/* Aft wheelhouse */}
          <rect x="10.5" y="19" width="7.2" height="12.5" rx="1.2" fill="#f8fafc" />
          <rect x="11.8" y="21" width="4.8" height="2.4" rx="0.5" fill="#0f172a" />
          <line x1="14" y1="14.5" x2="14" y2="19" stroke="#cbd5e1" strokeWidth="1.2" />
        </>
      ) : (
        <>
          {/* Deep-Sea Container Carrier with bulbous bow & stacked multi-tier TEU bays */}
          <path d="M7.5 32.8 L11.2 38.5 H43.5 C46.8 38.5 48.2 36.2 46.8 34.5 L48.5 30 H41 L39.5 31.8 H15 L10.5 29.5 Z" fill={palette.hull} stroke="#7dd3fc" strokeWidth="0.9" />
          <path d="M11 36.2 H44.5" stroke={palette.stripe} strokeWidth="1.6" strokeLinecap="round" />
          {/* Bottom & top ISO TEU container stacks */}
          <rect x="19" y="27.2" width="6" height="4.2" rx="0.6" fill="#2563eb" />
          <rect x="25.6" y="27.2" width="6" height="4.2" rx="0.6" fill="#06b6d4" />
          <rect x="32.2" y="27.2" width="6" height="4.2" rx="0.6" fill="#14b8a6" />
          <rect x="20.4" y="22.4" width="6" height="4.2" rx="0.6" fill="#38bdf8" />
          <rect x="27" y="22.4" width="6" height="4.2" rx="0.6" fill="#f59e0b" />
          <rect x="33.6" y="22.4" width="4.6" height="4.2" rx="0.6" fill="#0ea5e9" />
          <rect x="23" y="17.8" width="5.5" height="4" rx="0.6" fill="#0284c7" />
          <rect x="29.2" y="17.8" width="5.5" height="4" rx="0.6" fill="#22d3ee" />
          {/* Tall bridge superstructure & radar tower */}
          <rect x="10.2" y="17.5" width="7.2" height="14" rx="1.2" fill="#f8fafc" />
          <rect x="11.4" y="19.5" width="4.8" height="2.4" rx="0.5" fill="#0f172a" />
          <rect x="9.5" y="13.5" width="2.4" height="4.2" rx="0.5" fill="#f97316" />
          <line x1="14.5" y1="12.5" x2="14.5" y2="17.5" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="12.2" y1="14.2" x2="16.8" y2="14.2" stroke={palette.stripe} strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}

      {/* Animated-look wake ripple */}
      <path d="M10 43.2 Q20 40.5 28 43.2 T46 43.2" stroke={palette.stripe} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

/**
 * Port Terminal Architectural Emblem — adapts to specific port terminals (JNPT/INNSA, Mumbai Port/INBOM, NSICT, BMCT).
 */
export function PortTerminalLogo({ port = null, occupancyPct, size = 44, className = '' }) {
  const uid = sanitizeId(useId())
  const bgId = `port-bg-${uid}`

  const total = port?.total_berths || 1
  const avail = port?.available_berths ?? 0
  const computedPct = occupancyPct ?? Math.round(((total - avail) / total) * 100)
  const ring = computedPct >= 80 ? '#ef4444' : computedPct >= 60 ? '#f59e0b' : '#22d3ee'
  const portKey = `${port?.id || ''} ${port?.code || ''} ${port?.name || ''}`.toLowerCase()

  const variant = portKey.includes('inbom') || portKey.includes('mbpa') || portKey.includes('indira')
    ? 'lighthouse'
    : portKey.includes('nsict')
    ? 'automated'
    : portKey.includes('bmct')
    ? 'railport'
    : 'megacranes'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E2547" />
          <stop offset="100%" stopColor="#051022" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="52" height="52" rx="14" fill={`url(#${bgId})`} stroke={ring} strokeWidth="1.8" strokeOpacity="0.82" />
      <rect x="4" y="4" width="48" height="48" rx="12" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <circle cx="46" cy="10" r="2.3" fill={ring} />

      {variant === 'lighthouse' ? (
        <>
          {/* Mumbai Port Heritage Breakwater & Coastal Signal Lighthouse */}
          <path d="M22 15 L45 10 V22 L22 17 Z" fill="#fbbf24" fillOpacity="0.18" />
          <path d="M13 39 L15 19 H20 L22 39 Z" fill="#f1f5f9" />
          <rect x="14.2" y="24" width="6.6" height="4" fill="#ef4444" />
          <rect x="14.5" y="14" width="6" height="4" rx="1" fill="#fbbf24" />
          <path d="M13.5 14 L17.5 10 L21.5 14 Z" fill="#38bdf8" />
          {/* Secondary dock crane */}
          <path d="M28 39 L33 24 L42 20" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="36" y="32" width="8" height="6.5" rx="1" fill="#0284c7" />
        </>
      ) : variant === 'automated' ? (
        <>
          {/* NSICT Automated Gantry Yard */}
          <path d="M10 19 H46" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14 39 L17 16 L22 39" stroke="#14b8a6" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 39 L35 16 L40 39" stroke="#38bdf8" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="23" y="33" width="8" height="5.5" rx="0.8" fill="#2dd4bf" />
          <rect x="23" y="27" width="8" height="5.2" rx="0.8" fill="#0284c7" />
          <line x1="27" y1="19" x2="27" y2="26" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 1.5" />
        </>
      ) : variant === 'railport' ? (
        <>
          {/* BMCT High-Throughput Intermodal Crane */}
          <path d="M9 17 L45 14" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 39 L18 14 L25 39" stroke={ring} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M18 16 L30 15 L25 39" stroke="#64748b" strokeWidth="1.3" />
          <line x1="38" y1="15" x2="38" y2="24" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="2 1.5" />
          <rect x="33.5" y="24" width="9" height="5" rx="0.8" fill={ring} />
          {/* Yard stacks */}
          <rect x="9" y="33" width="5.5" height="5" rx="0.6" fill="#0ea5e9" />
          <rect x="15.5" y="33" width="5.5" height="5" rx="0.6" fill="#14b8a6" />
        </>
      ) : (
        <>
          {/* JNPT Twin Post-Panamax Container Gantries */}
          <path d="M8 20 L34 15.5" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 14 L46 11" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M13 39 L15 17 L21 39" stroke="#f43f5e" strokeWidth="2" strokeLinejoin="round" />
          <path d="M25 39 L28 13 L34 39" stroke={ring} strokeWidth="2.3" strokeLinejoin="round" />
          <line x1="40" y1="12" x2="40" y2="24" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="2 1.5" />
          <rect x="35.5" y="24" width="9" height="5" rx="0.8" fill={ring} />
          <rect x="35.5" y="33.5" width="9" height="5" rx="0.8" fill="#0284c7" />
        </>
      )}

      {/* Concrete quay wall + water line */}
      <rect x="8" y="39" width="40" height="4" rx="1.4" fill="#1e3a5f" stroke={ring} strokeWidth="0.9" />
      <path d="M10 46 Q20 44 28 46 T46 46" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
    </svg>
  )
}

/**
 * Architectural Distribution & Cold-Chain Warehouse Crest — distinct roof trusses, loading bays & live capacity bar.
 */
export function WarehouseHubLogo({ warehouse = null, utilizationPct, size = 42, className = '' }) {
  const uid = sanitizeId(useId())
  const bgId = `wh-bg-${uid}`

  const cap = warehouse?.capacity || 0
  const used = warehouse?.current_utilization || 0
  const pct = utilizationPct ?? (cap > 0 ? Math.round((used / cap) * 100) : 60)
  const accent = pct >= 85 ? '#ef4444' : pct >= 65 ? '#f59e0b' : '#a855f7'

  const whKey = `${warehouse?.id || ''} ${warehouse?.name || ''}`.toLowerCase()
  const trim = whKey.includes('a') || whKey.includes('1')
    ? '#22d3ee'
    : whKey.includes('b') || whKey.includes('2')
    ? '#c084fc'
    : '#34d399'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D1640" />
          <stop offset="100%" stopColor="#09081B" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="52" height="52" rx="14" fill={`url(#${bgId})`} stroke={accent} strokeWidth="1.8" strokeOpacity="0.82" />
      <rect x="4" y="4" width="48" height="48" rx="12" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <circle cx="46" cy="10" r="2.2" fill={accent} />

      {/* Industrial sawtooth logistics roof & facade */}
      <path
        d="M8.5 23 L19.5 14 L19.5 19 L30 14 L30 19 L40.5 14 L47.5 21 V40 H8.5 V23 Z"
        fill="#1e1b4b"
        stroke="#ddd6fe"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Roofline trim & clerestory windows */}
      <path d="M12 24.5 H44" stroke={trim} strokeWidth="2" strokeLinecap="round" />
      <rect x="13" y="20.5" width="4" height="2" rx="0.5" fill={trim} opacity="0.85" />
      <rect x="23.5" y="20.5" width="4" height="2" rx="0.5" fill={trim} opacity="0.85" />
      <rect x="34" y="20.5" width="4" height="2" rx="0.5" fill={trim} opacity="0.85" />

      {/* Three automated freight dock doors */}
      <rect x="12" y="28.5" width="8.5" height="11.5" rx="1" fill="#090E23" stroke="#8b5cf6" strokeWidth="1" />
      <line x1="14" y1="31.5" x2="18.5" y2="31.5" stroke="#64748b" strokeWidth="1" />
      <line x1="14" y1="34.5" x2="18.5" y2="34.5" stroke="#64748b" strokeWidth="1" />

      <rect x="23.8" y="28.5" width="8.5" height="11.5" rx="1" fill="#090E23" stroke="#8b5cf6" strokeWidth="1" />
      <rect x="25.5" y="34.5" width="5" height="4.5" rx="0.6" fill={trim} opacity="0.85" />

      <rect x="35.5" y="28.5" width="8.5" height="11.5" rx="1" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
      <rect x="37.2" y="32" width="5" height="7" rx="0.6" fill={accent} />

      {/* Integrated depot capacity bar */}
      <rect x="10" y="43.5" width="36" height="3.2" rx="1.6" fill="#0f172a" />
      <rect x="10" y="43.5" width={Math.max(5, Math.min(36, Math.round((pct / 100) * 36)))} height="3.2" rx="1.6" fill={accent} />
    </svg>
  )
}

/**
 * Intermodal Highway Container Rig Crest.
 */
export function ContainerTruckLogo({ status = 'en_route', size = 38, className = '' }) {
  const uid = sanitizeId(useId())
  const bgId = `trk-bg-${uid}`
  const isDelivered = status === 'delivered'
  const accent = isDelivered ? '#10b981' : '#f59e0b'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDelivered ? '#0A2922' : '#2C1D09'} />
          <stop offset="100%" stopColor="#090D18" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="52" height="52" rx="14" fill={`url(#${bgId})`} stroke={accent} strokeWidth="1.8" strokeOpacity="0.82" />
      <rect x="4" y="4" width="48" height="48" rx="12" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />

      {/* Speed streaks */}
      <line x1="6.5" y1="21" x2="10" y2="21" stroke={accent} strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      <line x1="5.5" y1="25.5" x2="9.5" y2="25.5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" opacity="0.4" />

      {/* 40ft corrugated ISO container trailer */}
      <rect x="9" y="17.5" width="24.5" height="15" rx="2.2" fill={accent} />
      <line x1="14" y1="19.8" x2="14" y2="30.2" stroke="#0f172a" strokeWidth="1.5" opacity="0.35" />
      <line x1="19" y1="19.8" x2="19" y2="30.2" stroke="#0f172a" strokeWidth="1.5" opacity="0.35" />
      <line x1="24" y1="19.8" x2="24" y2="30.2" stroke="#0f172a" strokeWidth="1.5" opacity="0.35" />
      <line x1="29" y1="19.8" x2="29" y2="30.2" stroke="#0f172a" strokeWidth="1.5" opacity="0.35" />
      {/* Chassis rail */}
      <rect x="9" y="32.5" width="38.5" height="2.4" rx="1" fill="#475569" />

      {/* Aerodynamic prime-mover tractor cab */}
      <path d="M35 20.5 H42 L47.5 26.5 V33.5 H35 V20.5 Z" fill="#f8fafc" />
      <path d="M37.5 22.5 H41.5 L45 26.2 H37.5 V22.5 Z" fill="#0f172a" />
      <rect x="45.2" y="29" width="2.3" height="2.2" rx="0.6" fill="#38bdf8" />

      {/* Heavy dual rear & steer wheels with rims */}
      <circle cx="15" cy="36.5" r="3.6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.6" />
      <circle cx="15" cy="36.5" r="1.2" fill={accent} />
      <circle cx="24" cy="36.5" r="3.6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.6" />
      <circle cx="24" cy="36.5" r="1.2" fill={accent} />
      <circle cx="40.5" cy="36.5" r="3.6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.6" />
      <circle cx="40.5" cy="36.5" r="1.2" fill="#38bdf8" />

      {/* Highway horizon bar */}
      <line x1="8" y1="42.5" x2="48" y2="42.5" stroke="#64748b" strokeWidth="1.2" strokeDasharray="5 3" opacity="0.55" />
    </svg>
  )
}

/**
 * ISO Cargo Container Manifest Emblem (Standard Dry, Refrigerated Reefer, Hazardous IMO).
 */
export function CargoContainerLogo({ containerType = 'standard', highValue = false, size = 40, className = '' }) {
  const uid = sanitizeId(useId())
  const bgId = `cg-bg-${uid}`
  const type = String(containerType || 'standard').toLowerCase()

  const theme = type === 'refrigerated'
    ? { ring: '#22d3ee', top: '#0D2F3F', bot: '#06151E', box: '#0891b2', rib: '#67e8f9' }
    : type === 'hazardous'
    ? { ring: '#f97316', top: '#3B180E', bot: '#140808', box: '#dc2626', rib: '#fbbf24' }
    : { ring: '#3b82f6', top: '#112649', bot: '#071122', box: '#2563eb', rib: '#93c5fd' }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.top} />
          <stop offset="100%" stopColor={theme.bot} />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="12" fill={`url(#${bgId})`} stroke={theme.ring} strokeWidth="1.6" strokeOpacity="0.82" />
      <rect x="4" y="4" width="40" height="40" rx="10" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />

      {/* 3D ISO Box Silhouette */}
      <rect x="9" y="15" width="30" height="19" rx="2.2" fill={theme.box} stroke="#e2e8f0" strokeWidth="1" />
      <line x1="15" y1="18" x2="15" y2="31" stroke="#0f172a" strokeWidth="1.6" opacity="0.35" />
      <line x1="21" y1="18" x2="21" y2="31" stroke="#0f172a" strokeWidth="1.6" opacity="0.35" />
      <line x1="27" y1="18" x2="27" y2="31" stroke="#0f172a" strokeWidth="1.6" opacity="0.35" />
      <line x1="33" y1="18" x2="33" y2="31" stroke="#0f172a" strokeWidth="1.6" opacity="0.35" />

      {type === 'refrigerated' && (
        <>
          {/* Cooling unit bulkhead + crisp snowflake mark */}
          <rect x="10.2" y="16.5" width="6.5" height="16" rx="1" fill="#0f172a" />
          <circle cx="13.5" cy="21" r="2" stroke="#22d3ee" strokeWidth="1.1" />
          <path d="M28 20.5 V28.5 M24.5 22.5 L31.5 26.5 M31.5 22.5 L24.5 26.5" stroke="#ecfeff" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {type === 'hazardous' && (
        <>
          {/* IMO Hazmat diamond placard */}
          <path d="M24 18.5 L29.5 24.5 L24 30.5 L18.5 24.5 Z" fill="#fef08a" stroke="#0f172a" strokeWidth="1.1" />
          <line x1="24" y1="21.5" x2="24" y2="25" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24" cy="27.2" r="0.9" fill="#0f172a" />
        </>
      )}

      {highValue && (
        <circle cx="38" cy="10" r="3.2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
      )}
    </svg>
  )
}

/**
 * Leaflet HTML string builders for crisp aerial top-down map markers.
 */
export function buildShipMarkerHtml(vessel, isSelected = false, compact = false) {
  const profile = resolveVesselHullProfile(vessel)
  const hullKey = profile.key
  const sizePx = compact ? 22 : 34
  const isLiveUnderway = !compact && vessel?.status !== 'arrived'
  const halo = isSelected
    ? '<circle cx="18" cy="18" r="16" stroke="#00e5c7" stroke-width="1.5" stroke-dasharray="3.5 2.5" fill="rgba(0,229,199,0.14)" />'
    : ''
  const glow = isSelected
    ? 'drop-shadow(0 0 10px rgba(0,229,199,0.85))'
    : 'drop-shadow(0 2px 5px rgba(2,6,23,0.9))'

  let shipBody = ''
  if (hullKey === 'tug') {
    shipBody = `
      <path d="M18 4 C22.5 5.5 24.5 11.5 23.8 28 L21.5 31.2 H14.5 L12.2 28 C11.5 11.5 13.5 5.5 18 4 Z" fill="#131920" stroke="#ffb020" stroke-width="1.5"/>
      <path d="M14 7.5 Q18 5 22 7.5" stroke="#07090d" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="14" y="11.5" width="8" height="8" rx="1.6" fill="#ffb020" stroke="#07090d" stroke-width="0.8"/>
      <circle cx="16" cy="22.5" r="1.4" fill="#eef2f7"/>
      <circle cx="20" cy="22.5" r="1.4" fill="#eef2f7"/>
    `
  } else if (hullKey === 'tanker') {
    shipBody = `
      <path d="M18 2.5 C22 5.5 23.2 11.5 22.8 30 L20.8 33 H15.2 L13.2 30 C12.8 11.5 14 5.5 18 2.5 Z" fill="#2d161b" stroke="#ff7a7a" stroke-width="1.25"/>
      <line x1="18" y1="8" x2="18" y2="25.5" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="14.5" y1="14" x2="21.5" y2="14" stroke="#ffb020" stroke-width="1.4"/>
      <line x1="14.5" y1="20" x2="21.5" y2="20" stroke="#ffb020" stroke-width="1.4"/>
      <rect x="14.5" y="26.5" width="7" height="4.2" rx="0.9" fill="#eef2f7"/>
      <circle cx="13.5" cy="12" r="1" fill="#ff4d4d"/>
      <circle cx="22.5" cy="12" r="1" fill="#00e5c7"/>
    `
  } else if (hullKey === 'coaster') {
    shipBody = `
      <path d="M18 2.5 L23 10.5 V29.5 L20.8 33 H15.2 L13 29.5 V10.5 Z" fill="#131920" stroke="#00e5c7" stroke-width="1.25"/>
      <rect x="14.6" y="11" width="6.8" height="5.5" rx="0.8" fill="#1f2c3a" stroke="#7a8699" stroke-width="0.6"/>
      <rect x="14.6" y="17.5" width="6.8" height="6" rx="0.8" fill="#00e5c7" fill-opacity="0.75"/>
      <rect x="14" y="25.8" width="8" height="4.2" rx="0.9" fill="#eef2f7"/>
      <circle cx="13.2" cy="12" r="0.9" fill="#ff4d4d"/>
      <circle cx="22.8" cy="12" r="0.9" fill="#00e5c7"/>
    `
  } else {
    shipBody = `
      <path d="M18 2 L23.5 10 V30 L21.2 33.5 H14.8 L12.5 30 V10 Z" fill="#131920" stroke="#00e5c7" stroke-width="1.25"/>
      <rect x="14.3" y="9.5" width="3.4" height="4.4" rx="0.5" fill="#475569"/>
      <rect x="18.3" y="9.5" width="3.4" height="4.4" rx="0.5" fill="#00e5c7" fill-opacity="0.85"/>
      <rect x="14.3" y="14.8" width="3.4" height="4.4" rx="0.5" fill="#ffb020"/>
      <rect x="18.3" y="14.8" width="3.4" height="4.4" rx="0.5" fill="#64748b"/>
      <rect x="14.3" y="20.2" width="7.4" height="4" rx="0.5" fill="#00e5c7" fill-opacity="0.65"/>
      <rect x="14" y="25.8" width="8" height="4.4" rx="0.9" fill="#eef2f7"/>
      <circle cx="12.8" cy="11.5" r="0.95" fill="#ff4d4d"/>
      <circle cx="23.2" cy="11.5" r="0.95" fill="#00e5c7"/>
    `
  }

  return `
    <div class="${isLiveUnderway ? 'vessel-radar-pulse' : ''}" style="width:${sizePx}px;height:${sizePx}px;position:relative;display:flex;align-items:center;justify-content:center;">
      <div class="vessel-rotator" style="width:${sizePx}px;height:${sizePx}px;display:flex;align-items:center;justify-content:center;filter:${glow};transition:transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);will-change:transform;">
        <svg width="${sizePx}" height="${sizePx}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          ${halo}
          ${shipBody}
        </svg>
      </div>
    </div>
  `
}

export function buildPortMarkerHtml(port, compact = false) {
  const total = port.total_berths || 1
  const avail = port.available_berths ?? 0
  const occPct = ((total - avail) / total) * 100
  const ring = occPct >= 80 ? '#ff4d4d' : occPct >= 60 ? '#ffb020' : '#00e5c7'
  const portKey = `${port?.id || ''} ${port?.code || ''}`.toLowerCase()
  const isLighthouse = portKey.includes('inbom') || portKey.includes('mbpa')
  const boxPx = compact ? 22 : 30
  const svgPx = compact ? 13 : 18

  const emblemSvg = isLighthouse
    ? `
      <svg width="${svgPx}" height="${svgPx}" viewBox="0 0 24 24" fill="none">
        <path d="M11 8 L21 5 V12 L11 9 Z" fill="#ffb020" fill-opacity="0.35"/>
        <path d="M6.5 19 L7.5 10 H10.5 L11.5 19 Z" fill="#eef2f7"/>
        <rect x="7.5" y="7" width="3" height="2.5" rx="0.6" fill="#ffb020"/>
        <rect x="4" y="19" width="16" height="2.2" rx="0.9" fill="#334155"/>
      </svg>
    `
    : `
      <svg width="${svgPx}" height="${svgPx}" viewBox="0 0 24 24" fill="none">
        <path d="M3.5 9 L20.5 6" stroke="#eef2f7" stroke-width="2" stroke-linecap="round"/>
        <path d="M7 19 L9.5 8 L13.5 19" stroke="${ring}" stroke-width="1.9" stroke-linejoin="round"/>
        <line x1="17.5" y1="6.8" x2="17.5" y2="12.5" stroke="#94a3b8" stroke-width="1.3"/>
        <rect x="14.5" y="12.5" width="6" height="3.2" rx="0.7" fill="${ring}"/>
        <rect x="4" y="19" width="16" height="2.2" rx="0.9" fill="#334155"/>
      </svg>
    `

  return `
    <div style="width:${boxPx}px;height:${boxPx}px;border-radius:9px;background:linear-gradient(145deg,#131920,#07090d);border:1.5px solid ${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.85);">
      ${emblemSvg}
    </div>
  `
}

export function buildWarehouseMarkerHtml(warehouse, isSelected = false, compact = false) {
  const pct = warehouse.capacity > 0 ? Math.round((warehouse.current_utilization / warehouse.capacity) * 100) : 0
  const ring = isSelected ? '#00e5c7' : pct >= 85 ? '#ff4d4d' : pct >= 70 ? '#ffb020' : '#8fa0b5'
  const boxPx = compact ? 20 : 28
  const svgPx = compact ? 12 : 17

  return `
    <div style="width:${boxPx}px;height:${boxPx}px;border-radius:8px;background:linear-gradient(145deg,#131920,#07090d);border:1.5px solid ${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.85);">
      <svg width="${svgPx}" height="${svgPx}" viewBox="0 0 24 24" fill="none">
        <path d="M3.5 10.5 L9 6.5 L9 9 L14.5 6.5 L14.5 9 L20.5 10.5 V19 H3.5 V10.5 Z" fill="#1a212b" stroke="#cbd5e1" stroke-width="1.4" stroke-linejoin="round"/>
        <rect x="6.5" y="13.5" width="4" height="5.5" fill="${ring}" rx="0.6"/>
        <rect x="13" y="13.5" width="4" height="5.5" fill="#475569" rx="0.6"/>
      </svg>
    </div>
  `
}

export function buildTruckMarkerHtml(truck, compact = false) {
  const isDelivered = truck?.status === 'delivered'
  const ring = isDelivered ? '#00e5c7' : '#ffb020'
  const boxPx = compact ? 20 : 28
  const svgPx = compact ? 13 : 18

  return `
    <div style="width:${boxPx}px;height:${boxPx}px;border-radius:8px;background:linear-gradient(145deg,#131920,#07090d);border:1.5px solid ${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.85);">
      <svg width="${svgPx}" height="${svgPx}" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="7" width="12.5" height="9" rx="1.5" fill="${ring}"/>
        <line x1="6" y1="8.5" x2="6" y2="14.5" stroke="#07090d" stroke-width="1" opacity="0.4"/>
        <line x1="10" y1="8.5" x2="10" y2="14.5" stroke="#07090d" stroke-width="1" opacity="0.4"/>
        <path d="M15 9.5 H19 L22 13 V16 H15 V9.5 Z" fill="#eef2f7"/>
        <circle cx="7" cy="17.8" r="2" fill="#07090d" stroke="#eef2f7" stroke-width="1.3"/>
        <circle cx="18" cy="17.8" r="2" fill="#07090d" stroke="#eef2f7" stroke-width="1.3"/>
      </svg>
    </div>
  `
}
