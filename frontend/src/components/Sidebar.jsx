import React from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  Anchor,
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  PackageCheck,
  Radio,
  Route,
  Settings,
  Ship,
  SlidersHorizontal,
  Truck,
  Users,
  Warehouse,
  Waves,
  X,
} from 'lucide-react'
import { CoastFlowLogo } from './MaritimeIcons'
import Tooltip from './ui/Tooltip'
import { useCoastFlow } from '../store/CoastFlowContext'

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { visibleVessels, visiblePorts, warehouses, trucks, alerts, relevantAlerts } = useCoastFlow()
  const alertBadgeCount = relevantAlerts.length > 0 ? relevantAlerts.length : alerts.length

  const groups = [
    {
      label: 'Operations',
      items: [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/vessels', label: 'Vessels & Map', icon: Ship, badge: visibleVessels.length },
        { to: '/voyage-tracker', label: 'Voyage Tracker', icon: Compass },
        { to: '/route-optimizer', label: 'Route Optimizer', icon: Route },
      ],
    },
    {
      label: 'Fleet & Terminals',
      items: [
        { to: '/trucks', label: 'Trucks Fleet', icon: Truck, badge: trucks.length },
        { to: '/ports', label: 'Ports', icon: Anchor, badge: visiblePorts.length || 4 },
        { to: '/storage', label: 'Storage', icon: Warehouse, badge: warehouses.length },
        { to: '/cargo', label: 'Cargo & 3D Bay', icon: PackageCheck },
      ],
    },
    {
      label: 'Intelligence',
      items: [
        {
          to: '/alerts',
          label: 'Alerts',
          icon: Bell,
          badge: alertBadgeCount,
          badgeTone: alertBadgeCount > 0 ? 'rose' : 'default',
        },
        { to: '/contacts', label: 'Contacts', icon: Users },
        { to: '/simulator', label: 'Simulator', icon: SlidersHorizontal },
        { to: '/ais-simulator', label: 'AIS Simulator', icon: Radio },
        { to: '/settings', label: 'Settings', icon: Settings },
      ],
    },
  ]

  const renderLinks = (isMobile = false) => {
    const isRailCollapsed = collapsed && !isMobile

    return (
      <div className="flex h-full flex-col">
        {/* Brand header inside sidebar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 px-3.5 dark:border-white/[0.06]">
          <Link
            to="/"
            onClick={() => isMobile && onCloseMobile()}
            className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-[#00e5c7]"
            aria-label="CoastFlow AI Home"
          >
            <CoastFlowLogo size={34} className="shrink-0 shadow-glow-cyan transition-transform duration-150 hover:scale-105" />
            {!isRailCollapsed && (
              <div className="min-w-0">
                <div className="font-display truncate text-sm font-bold tracking-tight text-slate-900 dark:text-[#eef2f7]">
                  CoastFlow <span className="text-teal-600 dark:text-[#00e5c7]">AI</span>
                </div>
                <div className="cmd-label truncate text-[9px] dark:text-[#5b6678]">
                  Mumbai / JNPT
                </div>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7]"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7] lg:inline-flex"
              >
                {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </Tooltip>
          )}
        </div>

        {/* Navigation groups with subtle section dividers */}
        <nav aria-label="Primary sidebar navigation" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-4">
          {groups.map((group, groupIndex) => (
            <div
              key={group.label}
              className={groupIndex > 0 ? 'border-t border-slate-200/70 pt-3.5 dark:border-white/[0.06]' : ''}
            >
              {!isRailCollapsed && (
                <div className="cmd-label mb-1.5 px-2.5 text-[9.5px] dark:text-[#5b6678]">
                  {group.label}
                </div>
              )}
              <ul className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, badge, badgeTone }) => {
                  const linkNode = (
                    <NavLink
                      to={to}
                      onClick={() => isMobile && onCloseMobile()}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 overflow-hidden rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-150 ${
                          isActive
                            ? 'border border-teal-500/25 bg-gradient-to-r from-teal-500/12 to-transparent text-teal-800 dark:border-white/[0.08] dark:bg-gradient-to-r dark:from-[#00e5c7]/[0.12] dark:via-[#00e5c7]/[0.04] dark:to-transparent dark:text-[#eef2f7]'
                            : 'border border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b]/80 dark:hover:text-[#eef2f7]'
                        } ${isRailCollapsed ? 'justify-center px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <>
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -left-0.5 top-1 bottom-1 w-3.5 rounded-r-full bg-teal-400/25 blur-sm dark:bg-[#00e5c7]/40"
                              />
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-teal-500 dark:bg-[#00e5c7] dark:shadow-[0_0_12px_2px_rgba(0,229,199,0.85)]"
                              />
                            </>
                          )}
                          <Icon
                            className={`relative h-4 w-4 shrink-0 transition-colors duration-150 ${
                              isActive
                                ? 'text-teal-600 dark:text-[#00e5c7]'
                                : 'text-slate-500 group-hover:text-slate-900 dark:text-[#7a8699] dark:group-hover:text-[#eef2f7]'
                            }`}
                          />
                          {!isRailCollapsed && (
                            <>
                              <span className="relative min-w-0 flex-1 truncate">{label}</span>
                              {badge !== undefined && (
                                <span
                                  className={`font-telemetry relative rounded px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                                    badgeTone === 'rose'
                                      ? 'border border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-[#ff4d4d]/30 dark:bg-[#ff4d4d]/15 dark:text-[#ff7a7a]'
                                      : 'bg-slate-200/80 text-slate-700 dark:bg-[#1a212b] dark:text-[#8fa0b5]'
                                  }`}
                                >
                                  {badge}
                                </span>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </NavLink>
                  )

                  return (
                    <li key={to}>
                      {isRailCollapsed ? (
                        <Tooltip content={label} side="right" className="w-full">
                          {linkNode}
                        </Tooltip>
                      ) : (
                        linkNode
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom landing page shortcut */}
        <div className="shrink-0 border-t border-slate-200/80 p-2.5 dark:border-white/[0.06]">
          <Link
            to="/"
            onClick={() => isMobile && onCloseMobile()}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-[#7a8699] dark:hover:bg-[#1a212b] dark:hover:text-[#eef2f7] ${
              isRailCollapsed ? 'justify-center' : ''
            }`}
            title="Public Landing Page"
          >
            <Waves className="h-4 w-4 shrink-0 text-slate-500 dark:text-[#7a8699]" />
            {!isRailCollapsed && <span>Home / Landing</span>}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop persistent collapsible rail */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 bg-white/95 backdrop-blur-md transition-[width] duration-180 ease-out dark:border-white/[0.06] dark:bg-[#0d1117]/95 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderLinks(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[2100] flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#0d1117] shadow-elevation-3">
            {renderLinks(true)}
          </aside>
        </div>
      )}
    </>
  )
}
