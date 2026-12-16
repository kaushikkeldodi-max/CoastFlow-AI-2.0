import { useCallback, useEffect, useState } from 'react'
import { useWebSocket } from './useWebSocket'
import api from '../lib/api'

/**
 * Connects to the backend /ws/vessels WebSocket endpoint and maintains
 * a live dictionary of vessels keyed by MMSI.
 */
export function useVesselStream() {
  const [vesselsByMmsi, setVesselsByMmsi] = useState({})
  const [streamMode, setStreamMode] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [alertsLoading, setAlertsLoading] = useState(true)
  const [alertsError, setAlertsError] = useState(null)

  const handleMessage = useCallback((payload) => {
    if (payload.type === 'connection_ack' || payload.type === 'pong') {
      if (payload.mode) setStreamMode(payload.mode)
      return
    }

    if (payload.type === 'risk_alert' && payload.alert) {
      setAlerts((previous) => [
        payload.alert,
        ...previous.filter((item) => item.id !== payload.alert.id),
      ].slice(0, 50))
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
  }, [])

  const { connectionStatus, lastMessageAt } = useWebSocket('/ws/vessels', {
    onMessage: handleMessage,
    pingIntervalMs: 25000,
  })

  const reloadAlerts = useCallback(async () => {
    setAlertsLoading(true)
    setAlertsError(null)
    try {
      const data = await api.getAlerts()
      if (Array.isArray(data)) setAlerts(data)
      else throw new Error('Alerts service returned an invalid response')
    } catch (error) {
      setAlertsError(error.message || 'Could not load alerts.')
    } finally {
      setAlertsLoading(false)
    }
  }, [])

  useEffect(() => {
    reloadAlerts()
  }, [reloadAlerts])

  return {
    vessels: Object.values(vesselsByMmsi),
    connectionStatus,
    streamMode,
    lastMessageAt,
    alerts,
    alertsLoading,
    alertsError,
    reloadAlerts,
  }
}
