import { useCallback, useState } from 'react'
import { useWebSocket } from './useWebSocket'

/**
 * Connects to the backend /ws/trucks WebSocket endpoint and maintains
 * a live dictionary of inland trucks keyed by truck ID.
 */
export default function useTruckStream() {
  const [trucksById, setTrucksById] = useState({})

  const handleMessage = useCallback((payload) => {
    if (payload.type === 'truck_update' && payload.truck?.id) {
      setTrucksById((current) => ({ ...current, [payload.truck.id]: payload.truck }))
    }
  }, [])

  const { connectionStatus } = useWebSocket('/ws/trucks', {
    onMessage: handleMessage,
    pingIntervalMs: 25000,
    sendInitialPing: true,
  })

  return { trucks: Object.values(trucksById), connectionStatus }
}
