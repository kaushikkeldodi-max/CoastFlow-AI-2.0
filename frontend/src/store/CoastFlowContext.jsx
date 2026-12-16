import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { PORTS } from '../data/ports'
import { WAREHOUSES } from '../data/warehouses'
import { useWebSocket } from '../hooks/useWebSocket'
import api from '../lib/api'

const SAVINGS_KEY = 'coastflow-recommendation-savings'
const ROLE_KEY = 'coastflow-stakeholder-role'
const THEME_KEY = 'coastflow-theme'
const TOAST_PREF_KEY = 'coastflow-toasts-enabled'

export const ROLE_OPTIONS = ['Port Ops', 'Shipping Line', 'Warehouse', 'Trucking']

export const ROLE_FOCUS = {
  'Port Ops': { showPorts: true, showWarehouses: true, showVessels: true, alertTerms: null },
  'Shipping Line': { showPorts: true, showWarehouses: false, showVessels: true, alertTerms: null },
  Warehouse: {
    showPorts: false,
    showWarehouses: true,
    showVessels: false,
    alertTerms: ['warehouse', 'storage', 'demand', 'cargo', 'overflow'],
  },
  Trucking: {
    showPorts: false,
    showWarehouses: true,
    showVessels: false,
    alertTerms: ['truck', 'trucking', 'gate', 'road', 'cargo', 'warehouse'],
  },
}

const CoastFlowContext = createContext(null)

export function CoastFlowProvider({ children }) {
  const [vesselsByMmsi, setVesselsByMmsi] = useState({})
  const [trucksById, setTrucksById] = useState({})
  const [streamMode, setStreamMode] = useState(null)

  const [alerts, setAlerts] = useState([])
  const [alertsLoading, setAlertsLoading] = useState(true)
  const [alertsError, setAlertsError] = useState(null)
  const [unreadAlerts, setUnreadAlerts] = useState(0)

  const [emissions, setEmissions] = useState(null)
  const [emissionsError, setEmissionsError] = useState(null)

  const [selectedMmsi, setSelectedMmsi] = useState(null)
  const [cargoLayoutMmsi, setCargoLayoutMmsi] = useState(null)

  const [role, setRoleState] = useState(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(ROLE_KEY) : null
    return ROLE_OPTIONS.includes(stored) ? stored : 'Port Ops'
  })

  const [theme, setThemeState] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'dark'
  })

  const [toastsEnabled, setToastsEnabledState] = useState(() => {
    if (typeof window === 'undefined') return true
    const stored = localStorage.getItem(TOAST_PREF_KEY)
    return stored === null ? true : stored === 'true'
  })

  const [toasts, setToasts] = useState([])
  const [savedSavings, setSavedSavings] = useState(() =>
    typeof window !== 'undefined' ? Number(localStorage.getItem(SAVINGS_KEY) || 0) : 0,
  )

  const toastTimersRef = useRef(new Map())
  const toastsEnabledRef = useRef(toastsEnabled)

  useEffect(() => {
    toastsEnabledRef.current = toastsEnabled
  }, [toastsEnabled])

  // Apply Tailwind dark class cleanly whenever theme changes
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const setTheme = useCallback((nextTheme) => {
    setThemeState((prev) => (typeof nextTheme === 'function' ? nextTheme(prev) : nextTheme))
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const setRole = useCallback((nextRole) => {
    if (ROLE_OPTIONS.includes(nextRole)) {
      setRoleState(nextRole)
      localStorage.setItem(ROLE_KEY, nextRole)
    }
  }, [])

  const setToastsEnabled = useCallback((enabled) => {
    setToastsEnabledState(Boolean(enabled))
    localStorage.setItem(TOAST_PREF_KEY, String(Boolean(enabled)))
  }, [])

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addToast = useCallback(
    ({ title, message, severity = 'info', actionPath = null, actionLabel = 'View' }) => {
      if (!toastsEnabledRef.current) return null
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const toast = { id, title, message, severity, actionPath, actionLabel, createdAt: Date.now() }
      setToasts((prev) => [toast, ...prev].slice(0, 4))
      const timer = setTimeout(() => {
        dismissToast(id)
      }, 6500)
      toastTimersRef.current.set(id, timer)
      return id
    },
    [dismissToast],
  )

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((t) => clearTimeout(t))
      toastTimersRef.current.clear()
    }
  }, [])

  const handleVesselMessage = useCallback(
    (payload) => {
      if (payload.type === 'connection_ack' || payload.type === 'pong') {
        if (payload.mode) setStreamMode(payload.mode)
        return
      }

      if (payload.type === 'risk_alert' && payload.alert) {
        const nextAlert = payload.alert
        let isNew = false
        setAlerts((prev) => {
          isNew = !prev.some((item) => item.id === nextAlert.id)
          return [nextAlert, ...prev.filter((item) => item.id !== nextAlert.id)].slice(0, 50)
        })
        if (isNew) {
          setUnreadAlerts((c) => c + 1)
          addToast({
            title: nextAlert.vessel?.name ? `Alert · ${nextAlert.vessel.name}` : 'New Risk Alert',
            message: nextAlert.description || nextAlert.reason || 'Risk threshold crossed.',
            severity: nextAlert.severity || 'high',
            actionPath: '/alerts',
            actionLabel: 'Inspect',
          })
        }
        return
      }

      if (payload.type === 'vessel_update' && payload.vessel) {
        const vessel = payload.vessel
        if (payload.source) setStreamMode(payload.source)
        setVesselsByMmsi((prev) => ({
          ...prev,
          [vessel.mmsi]: vessel,
        }))
      }
    },
    [addToast],
  )

  const handleTruckMessage = useCallback((payload) => {
    if (payload.type === 'truck_update' && payload.truck?.id) {
      setTrucksById((prev) => ({
        ...prev,
        [payload.truck.id]: payload.truck,
      }))
    }
  }, [])

  // App-level persistent WebSocket connections (never re-created across route changes)
  const vesselWs = useWebSocket('/ws/vessels', {
    onMessage: handleVesselMessage,
    pingIntervalMs: 25000,
    sendInitialPing: false,
  })

  const truckWs = useWebSocket('/ws/trucks', {
    onMessage: handleTruckMessage,
    pingIntervalMs: 25000,
    sendInitialPing: true,
  })

  const reloadAlerts = useCallback(async () => {
    setAlertsLoading(true)
    setAlertsError(null)
    try {
      const data = await api.getAlerts()
      if (Array.isArray(data)) {
        setAlerts(data)
      } else {
        throw new Error('Alerts service returned an invalid response')
      }
    } catch (error) {
      setAlertsError(error.message || 'Could not load alerts.')
    } finally {
      setAlertsLoading(false)
    }
  }, [])

  const reloadEmissions = useCallback(async () => {
    try {
      const payload = await api.getEmissions()
      setEmissions(payload)
      setEmissionsError(null)
    } catch (err) {
      setEmissionsError(err.message || 'Emissions service unavailable')
    }
  }, [])

  const reloadVessels = useCallback(async () => {
    try {
      const payload = await api.getVessels()
      const list = Array.isArray(payload?.vessels) ? payload.vessels : []
      if (list.length > 0) {
        if (payload?.source) setStreamMode((prev) => prev || payload.source)
        setVesselsByMmsi((prev) => {
          const next = { ...prev }
          for (const vessel of list) {
            if (vessel?.mmsi && !next[vessel.mmsi]) {
              next[vessel.mmsi] = vessel
            }
          }
          return next
        })
      }
    } catch {
      // Initial REST bootstrap is best-effort alongside WebSocket stream
    }
  }, [])

  useEffect(() => {
    reloadVessels()
    reloadAlerts()
    reloadEmissions()
    const timer = window.setInterval(reloadEmissions, 15000)
    return () => window.clearInterval(timer)
  }, [reloadVessels, reloadAlerts, reloadEmissions])

  // Keep savings synced across components / tabs
  useEffect(() => {
    const syncSavings = () => setSavedSavings(Number(localStorage.getItem(SAVINGS_KEY) || 0))
    window.addEventListener('coastflow:savings-updated', syncSavings)
    window.addEventListener('storage', syncSavings)
    return () => {
      window.removeEventListener('coastflow:savings-updated', syncSavings)
      window.removeEventListener('storage', syncSavings)
    }
  }, [])

  const applyRecommendation = useCallback(
    (recommendation = {}) => {
      const amount = Number(recommendation.savings ?? (recommendation.rank === 1 ? 2500 : 1000))
      const next = Number(localStorage.getItem(SAVINGS_KEY) || 0) + amount
      localStorage.setItem(SAVINGS_KEY, String(next))
      setSavedSavings(next)
      window.dispatchEvent(new CustomEvent('coastflow:savings-updated'))
      addToast({
        title: 'Recommendation Applied',
        message: `${recommendation.title || 'Mitigation option'} added $${amount.toLocaleString()} in projected savings.`,
        severity: 'success',
      })
      return next
    },
    [addToast],
  )

  const markAlertsRead = useCallback(() => {
    setUnreadAlerts(0)
  }, [])

  const vessels = useMemo(() => Object.values(vesselsByMmsi), [vesselsByMmsi])
  const trucks = useMemo(() => Object.values(trucksById), [trucksById])

  const roleFocus = ROLE_FOCUS[role] || ROLE_FOCUS['Port Ops']
  const visiblePorts = roleFocus.showPorts ? PORTS : []
  const visibleWarehouses = roleFocus.showWarehouses ? WAREHOUSES : []
  const visibleVessels = roleFocus.showVessels ? vessels : []

  const relevantAlerts = useMemo(() => {
    if (!roleFocus.alertTerms) return alerts
    return alerts.filter((alert) => {
      const text = `${alert.type || ''} ${alert.description || ''} ${alert.reason || ''}`.toLowerCase()
      return roleFocus.alertTerms.some((term) => text.includes(term))
    })
  }, [alerts, roleFocus])

  const selectedVessel = useMemo(
    () => vessels.find((v) => v.mmsi === selectedMmsi) || null,
    [vessels, selectedMmsi],
  )

  const cargoLayoutVessel = useMemo(
    () => vessels.find((v) => v.mmsi === cargoLayoutMmsi) || null,
    [vessels, cargoLayoutMmsi],
  )

  const openCargoLayout = useCallback((vesselOrMmsi) => {
    const mmsi = typeof vesselOrMmsi === 'string' ? vesselOrMmsi : vesselOrMmsi?.mmsi
    if (!mmsi) return
    setSelectedMmsi(mmsi)
    setCargoLayoutMmsi(mmsi)
  }, [])

  const closeCargoLayout = useCallback(() => {
    setCargoLayoutMmsi(null)
  }, [])

  const value = useMemo(
    () => ({
      // Live streams
      vessels,
      vesselsByMmsi,
      visibleVessels,
      trucks,
      ports: PORTS,
      visiblePorts,
      warehouses: WAREHOUSES,
      visibleWarehouses,
      connectionStatus: vesselWs.connectionStatus,
      vesselsWsUrl: vesselWs.url,
      vesselsLastMessageAt: vesselWs.lastMessageAt,
      vesselMessageCount: vesselWs.messageCount,
      reconnectVessels: vesselWs.reconnect,
      trucksConnectionStatus: truckWs.connectionStatus,
      trucksWsUrl: truckWs.url,
      trucksLastMessageAt: truckWs.lastMessageAt,
      reconnectTrucks: truckWs.reconnect,
      streamMode,

      // Alerts & emissions
      alerts,
      relevantAlerts,
      alertsLoading,
      alertsError,
      reloadAlerts,
      unreadAlerts,
      markAlertsRead,
      emissions,
      emissionsError,
      reloadEmissions,

      // Selection & 3D modal
      selectedMmsi,
      setSelectedMmsi,
      selectedVessel,
      cargoLayoutMmsi,
      cargoLayoutVessel,
      openCargoLayout,
      closeCargoLayout,

      // Role, savings, theme, toasts
      role,
      setRole,
      roleFocus,
      savedSavings,
      applyRecommendation,
      theme,
      setTheme,
      toggleTheme,
      toasts,
      addToast,
      dismissToast,
      toastsEnabled,
      setToastsEnabled,
    }),
    [
      vessels,
      vesselsByMmsi,
      visibleVessels,
      trucks,
      visiblePorts,
      visibleWarehouses,
      vesselWs.connectionStatus,
      vesselWs.url,
      vesselWs.lastMessageAt,
      vesselWs.messageCount,
      vesselWs.reconnect,
      truckWs.connectionStatus,
      truckWs.url,
      truckWs.lastMessageAt,
      truckWs.reconnect,
      streamMode,
      alerts,
      relevantAlerts,
      alertsLoading,
      alertsError,
      reloadAlerts,
      unreadAlerts,
      markAlertsRead,
      emissions,
      emissionsError,
      reloadEmissions,
      selectedMmsi,
      selectedVessel,
      cargoLayoutMmsi,
      cargoLayoutVessel,
      openCargoLayout,
      closeCargoLayout,
      role,
      setRole,
      roleFocus,
      savedSavings,
      applyRecommendation,
      theme,
      setTheme,
      toggleTheme,
      toasts,
      addToast,
      dismissToast,
      toastsEnabled,
      setToastsEnabled,
    ],
  )

  return <CoastFlowContext.Provider value={value}>{children}</CoastFlowContext.Provider>
}

export function useCoastFlow() {
  const ctx = useContext(CoastFlowContext)
  if (!ctx) {
    throw new Error('useCoastFlow must be used inside a CoastFlowProvider')
  }
  return ctx
}

export default CoastFlowContext
