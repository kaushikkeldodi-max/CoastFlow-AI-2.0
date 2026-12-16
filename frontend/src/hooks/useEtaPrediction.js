import { useState, useEffect } from 'react'
import api from '../lib/api'

const ETA_CACHE = new Map()

/**
 * Hook to fetch ETA delay prediction for a given vessel ID/MMSI.
 * Uses an in-memory cache so repeated ship selections render immediately.
 */
export default function useEtaPrediction(vesselId) {
  const cacheKey = vesselId != null ? String(vesselId) : null
  const [data, setData] = useState(() => (cacheKey ? ETA_CACHE.get(cacheKey) || null : null))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!cacheKey) {
      setData(null)
      setError(null)
      setLoading(false)
      return undefined
    }

    const cached = ETA_CACHE.get(cacheKey)
    if (cached) {
      setData(cached)
      setError(null)
      setLoading(false)
      return undefined
    }

    let cancelled = false
    const fetchPrediction = async () => {
      setLoading(true)
      setError(null)
      try {
        const json = await api.predictEta(vesselId)
        ETA_CACHE.set(cacheKey, json)
        if (!cancelled) setData(json)
      } catch (e) {
        if (!cancelled) setError(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchPrediction()
    return () => {
      cancelled = true
    }
  }, [cacheKey, vesselId])

  return { data, loading, error }
}
