import React, { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, Home, Menu, Moon, Search, Sun, Users } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { CoastFlowLogo } from './MaritimeIcons'
import DropdownSelect from './ui/DropdownSelect'
import Tooltip from './ui/Tooltip'
import { ROLE_OPTIONS, useCoastFlow } from '../store/CoastFlowContext'

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/vessels': 'Vessels & Map',
  '/voyage-tracker': 'Voyage Tracker',
  '/route-optimizer': 'Route Optimizer',
  '/trucks': 'Trucks Fleet',
  '/simulator': 'Scenario Simulator',
  '/alerts': 'Risk Alerts',
  '/contacts': 'Contacts',
  '/cargo': 'Cargo & 3D Bay',
  '/ports': 'Port Terminals',
  '/storage': 'Storage & Forecast',
  '/ais-simulator': 'AIS Simulator',
  '/settings': 'Settings',
}

const QUICK_ROUTES = [
  { label: 'Overview Dashboard', path: '/dashboard', category: 'Page' },
  { label: 'Live Vessels & Map', path: '/vessels', category: 'Page' },
  { label: 'Voyage Tracker', path: '/voyage-tracker', category: 'Page' },
  { label: 'Route Optimizer', path: '/route-optimizer', category: 'Page' },
  { label: 'Trucks Fleet', path: '/trucks', category: 'Page' },
  { label: 'Scenario Simulator', path: '/simulator', category: 'Page' },
  { label: 'Active Alerts & AI Explain', path: '/alerts', category: 'Page' },
  { label: 'Contacts & Coordination', path: '/contacts', category: 'Page' },
  { label: 'Cargo Evidence & 3D Layout', path: '/cargo', category: 'Page' },
  { label: 'Ports & Berth Occupancy', path: '/ports', category: 'Page' },
  { label: 'Storage & Demand Forecast', path: '/storage', category: 'Page' },
  { label: 'AIS Simulator & /ws Console', path: '/ais-simulator', category: 'Page' },
  { label: 'Settings & Connection', path: '/settings', category: 'Page' },
]

export default function Header({ onOpenMobileNav }) {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    vessels,
    ports,
    warehouses,
    connectionStatus,
    streamMode,
    role,
    setRole,
    unreadAlerts,
    alerts,
    relevantAlerts,
    markAlertsRead,
    theme,
    toggleTheme,
    setSelectedMmsi,
  } = useCoastFlow()

  const [query, setQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)

  const currentSection = ROUTE_TITLES[location.pathname] || 'Operations'

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []

    const pageHits = QUICK_ROUTES.filter((item) =>
      item.label.toLowerCase().includes(q),
    ).map((item) => ({ ...item, id: item.path }))

    const vesselHits = vessels
      .filter(
        (v) =>
          v.name?.toLowerCase().includes(q) ||
          String(v.mmsi).includes(q) ||
          (v.destination_port || '').toLowerCase().includes(q),
      )
      .map((v) => ({
        id: `vessel-${v.mmsi}`,
        label: `${v.name} (MMSI ${v.mmsi})`,
        category: 'Vessel',
        path: '/vessels',
        onSelect: () => setSelectedMmsi(v.mmsi),
      }))

    const portHits = ports
      .filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
      .map((p) => ({
        id: `port-${p.id}`,
        label: `${p.name} (${p.available_berths}/${p.total_berths} berths)`,
        category: 'Port',
        path: '/ports',
      }))

    const warehouseHits = warehouses
      .filter((w) => w.name.toLowerCase().includes(q))
      .map((w) => ({
        id: `wh-${w.id}`,
        label: w.name,
        category: 'Storage',
        path: '/storage',
      }))

    return [...vesselHits, ...portHits, ...warehouseHits, ...pageHits].slice(0, 8)
  }, [query, vessels, ports, warehouses, setSelectedMmsi])

  const visibleAlertCount = relevantAlerts.length > 0 ? relevantAlerts.length : alerts.length
  const badgeCount = unreadAlerts > 0 ? unreadAlerts : visibleAlertCount

  return (
    <header className="sticky top-0 z-[1000] flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0d1117]/90 sm:px-6">
      {/* Left: Mobile toggle + Logo */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5 lg:hidden">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors duration-150 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/dashboard" className="flex min-w-0 items-center gap-2">
          <CoastFlowLogo size={30} className="shrink-0" />
          <span className="font-display hidden min-[440px]:inline truncate font-bold text-sm tracking-tight text-slate-900 dark:text-[#eef2f7]">
            CoastFlow <span className="text-teal-600 dark:text-[#00e5c7]">AI</span>
          </span>
        </Link>
      </div>

      {/* Desktop Top Header Breadcrumb */}
      <nav aria-label="Header breadcrumb" className="hidden xl:flex items-center gap-1.5 text-xs shrink-0">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-slate-500 transition-colors duration-150 hover:text-teal-600 dark:text-[#7a8699] dark:hover:text-[#00e5c7]"
        >
          <Home className="h-3.5 w-3.5" />
          <span>CoastFlow</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-[#4e5869]" />
        <span className="font-display font-semibold text-slate-800 dark:text-[#eef2f7]">{currentSection}</span>
      </nav>

      {/* Quick Global Search */}
      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7a8699]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('')
              setSearchFocused(false)
            } else if (e.key === 'Enter' && searchResults.length > 0) {
              const first = searchResults[0]
              first.onSelect?.()
              navigate(first.path)
              setQuery('')
            }
          }}
          placeholder="Search vessels, MMSI, ports, or pages..."
          aria-label="Search vessels, ports, and pages"
          className="maritime-input w-full py-2 pl-9 pr-3"
        />

        {searchFocused && searchResults.length > 0 && (
          <div className="maritime-glass absolute left-0 right-0 top-full z-[1200] mt-1.5 overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {searchResults.map((hit) => (
                <button
                  key={hit.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    hit.onSelect?.()
                    navigate(hit.path)
                    setQuery('')
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-[#1a212b]"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-[#eef2f7]">
                    {hit.label}
                  </span>
                  <span
                    className={`font-telemetry ml-3 shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      hit.category === 'Vessel'
                        ? 'bg-[#00e5c7]/10 text-teal-700 dark:text-[#00e5c7]'
                        : 'bg-slate-100 text-slate-600 dark:bg-[#1a212b] dark:text-[#7a8699]'
                    }`}
                  >
                    {hit.category}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right controls */}
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
        {/* Animated Role Selector Dropdown */}
        <DropdownSelect
          value={role}
          options={ROLE_OPTIONS}
          onChange={setRole}
          icon={Users}
          prefix="View as:"
          ariaLabel="View as stakeholder role"
          className="hidden sm:block"
        />

        {/* Notifications bell with dark tooltip */}
        <Tooltip content={`Risk Alerts (${badgeCount})`} side="bottom">
          <Link
            to="/alerts"
            onClick={markAlertsRead}
            aria-label={`Notifications (${badgeCount} alerts)`}
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all duration-150 hover:border-slate-300 hover:text-slate-900 active:scale-[0.97] dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#7a8699] dark:hover:border-white/[0.16] dark:hover:text-[#eef2f7]"
          >
            <Bell className="h-4 w-4" />
            {badgeCount > 0 && (
              <span className="font-telemetry absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm dark:bg-[#ff4d4d]">
                {badgeCount > 99 ? '99+' : badgeCount}
              </span>
            )}
          </Link>
        </Tooltip>

        {/* Theme toggle with dark tooltip */}
        <Tooltip content={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} side="bottom">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all duration-150 hover:border-slate-300 hover:text-slate-900 active:scale-[0.97] dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#7a8699] dark:hover:border-white/[0.16] dark:hover:text-[#eef2f7]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#eef2f7]" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </Tooltip>

        {/* Properly spaced Live WebSocket status pill */}
        <Tooltip content={`Telemetry source: ${streamMode || connectionStatus}`} side="bottom">
          <Link to="/settings" className="shrink-0">
            <StatusBadge
              status={connectionStatus}
              pulse={connectionStatus === 'connected' || connectionStatus === 'connecting'}
            />
          </Link>
        </Tooltip>
      </div>
    </header>
  )
}
