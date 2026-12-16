import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getWebSocketUrl } from '../utils/websocket'

/**
 * Shared reconnecting WebSocket client hook for CoastFlow AI streams
 * (/ws/vessels, /ws/trucks, /ws).
 * Uses a per-effect cancellation flag so React 18 StrictMode double-mounts
 * never trigger stale reconnect loops from the torn-down first socket.
 */
export function useWebSocket(path, options = {}) {
  const {
    onMessage,
    pingIntervalMs = 25000,
    sendInitialPing = false,
    enabled = true,
  } = options

  const resolvedUrl = useMemo(() => getWebSocketUrl(path), [path])
  const [connectionStatus, setConnectionStatus] = useState(enabled ? 'connecting' : 'disconnected')
  const [lastMessageAt, setLastMessageAt] = useState(null)
  const [lastError, setLastError] = useState(null)
  const [messageCount, setMessageCount] = useState(0)
  const [nonce, setNonce] = useState(0)

  const wsRef = useRef(null)
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  const sendJson = useCallback((payload) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    ws.send(JSON.stringify(payload))
    return true
  }, [])

  const reconnect = useCallback(() => {
    setNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!enabled) {
      setConnectionStatus('disconnected')
      return undefined
    }

    let cancelled = false
    let retryDelayMs = 1500
    let reconnectTimer = null
    let pingTimer = null
    let lastActivityAt = Date.now()

    const clearTimers = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }
      if (pingTimer) {
        clearInterval(pingTimer)
        pingTimer = null
      }
    }

    const connect = () => {
      if (cancelled) return
      clearTimers()
      setConnectionStatus('connecting')

      let ws
      try {
        ws = new WebSocket(resolvedUrl)
      } catch (err) {
        setLastError(err?.message || 'WebSocket initialization failed')
        setConnectionStatus('disconnected')
        return
      }

      wsRef.current = ws

      ws.onopen = () => {
        if (cancelled || wsRef.current !== ws) {
          ws.close()
          return
        }
        retryDelayMs = 1500
        lastActivityAt = Date.now()
        setLastError(null)
        setConnectionStatus('connected')

        if (sendInitialPing && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }))
        }

        if (pingIntervalMs > 0) {
          const checkEveryMs = Math.min(pingIntervalMs, 10000)
          const staleAfterMs = pingIntervalMs + 10000
          pingTimer = setInterval(() => {
            if (cancelled || wsRef.current !== ws) return
            if (Date.now() - lastActivityAt > staleAfterMs) {
              setLastError(`Heartbeat timeout on ${path}`)
              ws.close()
              return
            }
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }))
            }
          }, checkEveryMs)
        }
      }

      ws.onmessage = (event) => {
        if (cancelled || wsRef.current !== ws) return
        lastActivityAt = Date.now()
        try {
          const payload = JSON.parse(event.data)
          setLastMessageAt(new Date())
          setMessageCount((c) => c + 1)
          onMessageRef.current?.(payload)
        } catch (err) {
          console.warn(`Failed to parse message from ${path}:`, err)
        }
      }

      ws.onclose = () => {
        if (cancelled || wsRef.current !== ws) return
        clearTimers()
        setConnectionStatus('disconnected')

        reconnectTimer = setTimeout(() => {
          retryDelayMs = Math.min(retryDelayMs * 1.5, 10000)
          connect()
        }, retryDelayMs)
      }

      ws.onerror = () => {
        if (cancelled || wsRef.current !== ws) return
        setLastError(`WebSocket error on ${path}`)
        ws.close()
      }
    }

    connect()

    return () => {
      cancelled = true
      clearTimers()
      const current = wsRef.current
      if (current) {
        wsRef.current = null
        current.close()
      }
    }
  }, [resolvedUrl, path, pingIntervalMs, sendInitialPing, enabled, nonce])

  return {
    connectionStatus,
    url: resolvedUrl,
    lastMessageAt,
    lastError,
    messageCount,
    sendJson,
    reconnect,
  }
}

export default useWebSocket
