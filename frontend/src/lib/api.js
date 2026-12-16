const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0'])

function readApiBaseUrl() {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : ''
  if (!configured || typeof configured !== 'string') return ''
  const trimmed = configured.trim().replace(/\/+$/, '')
  if (!trimmed) return ''

  // In local Vite development, keep relative /api requests so Vite proxy (/api -> 127.0.0.1:8000) handles them cleanly.
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return ''
  }

  // On same-origin deployments where VITE_API_BASE_URL points at localhost, use relative paths.
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (!LOCAL_HOSTNAMES.has(host) && /localhost|127\.0\.0\.1/i.test(trimmed)) {
      return ''
    }
  }

  return trimmed
}

export function getApiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`
  const base = readApiBaseUrl()
  return base ? `${base}${normalized}` : normalized
}

export async function readApiResponse(response, fallbackLabel = 'API service') {
  const raw = await response.text()
  let payload = null
  try {
    payload = raw ? JSON.parse(raw) : null
  } catch {
    throw new Error(`${fallbackLabel} returned an invalid response (HTTP ${response.status})`)
  }
  if (!response.ok) {
    throw new Error(
      payload?.detail ||
        payload?.message ||
        `${fallbackLabel} unavailable (HTTP ${response.status})`,
    )
  }
  return payload
}

export async function apiGet(path, label = 'API service') {
  const response = await fetch(getApiUrl(path))
  return readApiResponse(response, label)
}

export async function apiPost(path, body, label = 'API service') {
  const response = await fetch(getApiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return readApiResponse(response, label)
}

export async function apiPatch(path, body, label = 'API service') {
  const response = await fetch(getApiUrl(path), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return readApiResponse(response, label)
}

export async function apiUpload(path, formData, label = 'Upload service') {
  const response = await fetch(getApiUrl(path), {
    method: 'POST',
    body: formData,
  })
  return readApiResponse(response, label)
}

export const api = {
  getHealth: () => apiGet('/api/health', 'Health check'),
  getVessels: () => apiGet('/api/vessels', 'Vessels feed'),
  getEmissions: () => apiGet('/api/metrics/emissions', 'Emissions service'),
  getAlerts: () => apiGet('/api/alerts', 'Alerts service'),
  explainAlert: (alertId, body) =>
    apiPost(`/api/alerts/${alertId}/explain`, body, 'Alert explanation'),
  getAlertThread: (alertId) =>
    apiGet(`/api/alerts/${alertId}/thread`, 'Coordination thread'),
  postAlertThreadMessage: (alertId, body) =>
    apiPost(`/api/alerts/${alertId}/thread/messages`, body, 'Coordination thread'),
  getContacts: () => apiGet('/api/contacts', 'Contacts directory'),
  predictEta: (vesselId) =>
    apiPost('/api/predict/eta', { vessel_id: vesselId }, 'ETA predictor'),
  getVoyageForecast: (mmsi) =>
    apiGet(`/api/vessels/${mmsi}/voyage-forecast`, 'Voyage forecast'),
  getDemandForecast: (warehouseId) =>
    apiGet(`/api/forecast/demand/${warehouseId}`, 'Demand forecast'),
  runSimulation: (body) =>
    apiPost('/api/simulate', body, 'Scenario simulator'),
  getVesselCargo: (mmsi) =>
    apiGet(`/api/vessels/${mmsi}/cargo`, 'Cargo service'),
  addVesselCargo: (mmsi, body) =>
    apiPost(`/api/vessels/${mmsi}/cargo`, body, 'Cargo service'),
  createCargo: (body) =>
    apiPost('/api/cargo', body, 'Cargo service'),
  uploadCargoEvidence: (cargoId, file) => {
    const formData = new FormData()
    formData.append('image', file)
    return apiUpload(`/api/cargo/${cargoId}/evidence`, formData, 'Cargo evidence')
  },
  getCargoLayout: (vesselId) =>
    apiGet(`/api/vessels/${vesselId}/cargo-layout`, 'Cargo layout'),
  getCargoSummary: (vesselId) =>
    apiGet(`/api/vessels/${vesselId}/cargo-summary`, 'Cargo summary'),
  updateCargoSlot: (vesselId, slotId, body) =>
    apiPatch(`/api/vessels/${vesselId}/cargo-layout/slots/${slotId}`, body, 'Cargo layout'),
  optimizeRoute: (body) =>
    apiPost('/api/routes/optimize', body, 'Route optimizer'),
}

export default api
