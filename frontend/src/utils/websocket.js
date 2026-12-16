const LOCAL_DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0'])
const DEFAULT_LOCAL_WS_BASE = 'ws://localhost:8000'

function readEnvWsBaseUrl() {
  // Access import.meta.env.VITE_WS_BASE_URL directly so Vite inlines it at build time.
  return typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_WS_BASE_URL
    : undefined
}

function readIsDevMode() {
  return typeof import.meta !== 'undefined' && import.meta.env
    ? Boolean(import.meta.env.DEV)
    : false
}

/**
 * Resolve a WebSocket URL for a backend stream path (e.g. '/ws/vessels').
 *
 * - Reads `VITE_WS_BASE_URL` when set, upgrading `ws://` / `http://` to `wss://`
 *   whenever the page itself is loaded over `https:`.
 * - Falls back to `wss://<current-host><path>` when loaded over `https:` with no env var.
 * - Falls back to `ws://localhost:8000<path>` in local development when no env var is set.
 * - Falls back to `ws://<current-host><path>` on non-local HTTP deployments.
 */
export function getWebSocketUrl(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const rawBase = options.baseUrl !== undefined ? options.baseUrl : readEnvWsBaseUrl()
  const trimmedBase = typeof rawBase === 'string' ? rawBase.trim() : ''

  const locationObj =
    options.location !== undefined
      ? options.location
      : typeof window !== 'undefined'
        ? window.location
        : null

  const isHttps = locationObj?.protocol === 'https:'
  const targetProtocol = isHttps ? 'wss:' : 'ws:'

  if (trimmedBase) {
    let base = trimmedBase.replace(/\/+$/, '')

    if (base.startsWith('/')) {
      const host = locationObj?.host || 'localhost:8000'
      const relativeBase = base === '/' ? '' : base
      return `${targetProtocol}//${host}${relativeBase}${normalizedPath}`
    }

    if (/^https:\/\//i.test(base)) {
      base = `wss://${base.slice('https://'.length)}`
    } else if (/^http:\/\//i.test(base)) {
      base = `${targetProtocol}//${base.slice('http://'.length)}`
    } else if (/^ws:\/\//i.test(base)) {
      base = `${targetProtocol}//${base.slice('ws://'.length)}`
    } else if (/^wss:\/\//i.test(base)) {
      base = `wss://${base.slice('wss://'.length)}`
    } else if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(base)) {
      base = `${targetProtocol}//${base}`
    }

    return `${base}${normalizedPath}`
  }

  if (isHttps && locationObj?.host) {
    return `wss://${locationObj.host}${normalizedPath}`
  }

  const isDev = options.isDev !== undefined ? options.isDev : readIsDevMode()
  const hostname = locationObj?.hostname || ''
  const isLocalHost = !hostname || LOCAL_DEV_HOSTNAMES.has(hostname)

  if (isDev || isLocalHost || !locationObj?.host) {
    return `${DEFAULT_LOCAL_WS_BASE}${normalizedPath}`
  }

  return `${targetProtocol}//${locationObj.host}${normalizedPath}`
}
