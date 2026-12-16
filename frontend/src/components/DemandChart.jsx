import React, { useEffect, useId, useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '../lib/api'
import { useCoastFlow } from '../store/CoastFlowContext'
import { ChartSkeleton, ErrorState } from './StateFeedback'

export function useDemandForecast(warehouseId) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (warehouseId == null) return undefined
    let cancelled = false
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const json = await api.getDemandForecast(warehouseId)
        if (!cancelled) setData(json)
      } catch (e) {
        if (!cancelled) setError(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [warehouseId, reloadTick])

  return { data, loading, error, reload: () => setReloadTick((t) => t + 1) }
}

function generateHistorical(warehouseId, days = 30) {
  const rng = (() => {
    const seed = 42 + Number(warehouseId || 1)
    let x = Math.sin(seed) * 10000
    return () => {
      x = Math.sin(x) * 10000
      return x - Math.floor(x)
    }
  })()
  const today = new Date()
  const result = []
  for (let i = days; i > 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const base = 100 + rng() * 20
    const weekly = d.getDay() >= 1 && d.getDay() <= 5 ? 1.2 : 0.8
    const dayOfMonth = d.getDate()
    const monthly = dayOfMonth <= 5 ? 1.15 : dayOfMonth >= 15 && dayOfMonth <= 20 ? 0.85 : 1
    const noise = (rng() - 0.5) * 10
    const value = Math.max(0, base * weekly * monthly + noise)
    result.push({ ds: d.toISOString().split('T')[0], y: Math.round(value * 100) / 100 })
  }
  return result
}

function DemandTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0]?.payload || {}

  return (
    <div className="maritime-glass px-3.5 py-2.5 text-xs">
      <div className="cmd-label mb-1.5">
        {label}
      </div>
      {point.historical !== undefined && (
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-[#a8b3c4]">
            <span className="h-2 w-2 rounded-full bg-[#00e5c7]" />
            Observed Volume
          </span>
          <span className="font-telemetry font-bold text-teal-600 dark:text-[#00e5c7]">
            {Number(point.historical).toFixed(1)} units
          </span>
        </div>
      )}
      {point.forecast !== undefined && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-[#a8b3c4]">
              <span className="h-2 w-2 rounded-full bg-[#ffb020]" />
              Prophet Forecast
            </span>
            <span className="font-telemetry font-bold text-amber-600 dark:text-[#ffb020]">
              {Number(point.forecast).toFixed(1)} units
            </span>
          </div>
          {point.lower !== undefined && point.upper !== undefined && (
            <div className="font-telemetry text-[10px] text-slate-500 dark:text-[#7a8699]">
              CI Band: {Number(point.lower).toFixed(1)} – {Number(point.upper).toFixed(1)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function DemandChart({ warehouseId }) {
  const { theme } = useCoastFlow()
  const { data: forecast, loading, error, reload } = useDemandForecast(warehouseId)
  const [historical, setHistorical] = useState([])
  const rawUid = useId()
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '')

  useEffect(() => {
    if (warehouseId != null) {
      setHistorical(generateHistorical(warehouseId))
    }
  }, [warehouseId])

  if (loading) {
    return <ChartSkeleton heightClass="h-[296px]" />
  }

  if (error) {
    return <ErrorState title="Demand forecast unavailable" message={error} onRetry={reload} />
  }

  const chartData = []
  if (historical) {
    historical.forEach((h) => {
      chartData.push({
        date: h.ds,
        historical: h.y,
        type: 'historical',
      })
    })
  }
  if (forecast) {
    forecast.forEach((f) => {
      chartData.push({
        date: f.ds,
        forecast: f.yhat,
        lower: f.yhat_lower,
        upper: f.yhat_upper,
        type: 'forecast',
      })
    })
  }

  const histGradId = `hist-area-${uid}`
  const bandGradId = `band-area-${uid}`

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600 dark:text-[#7a8699]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-sm bg-[#00e5c7]" /> Historical (30d)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-sm bg-[#ffb020]" /> Prophet Forecast (14d)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm border border-[#ffb020]/40 bg-[#ffb020]/20" /> 95% Confidence Band
        </span>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData} margin={{ top: 12, right: 20, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={histGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00e5c7" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#00e5c7" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id={bandGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ffb020" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#ffb020" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(122, 134, 153, 0.14)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => d.slice(5)}
            interval="preserveStartEnd"
            minTickGap={28}
            stroke="#7a8699"
            tick={{ fontSize: 11, fill: '#7a8699' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#7a8699"
            tick={{ fontSize: 11, fill: '#7a8699' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<DemandTooltip />} cursor={{ stroke: '#00e5c7', strokeWidth: 1, strokeDasharray: '4 4' }} />
          <Area
            type="monotone"
            dataKey="upper"
            stroke="none"
            fill={`url(#${bandGradId})`}
            isAnimationActive
            animationDuration={650}
          />
          <Area
            type="monotone"
            dataKey="lower"
            stroke="none"
            fill={theme === 'dark' ? 'rgba(13, 17, 23, 0.85)' : 'rgba(255, 255, 255, 0.72)'}
            isAnimationActive
            animationDuration={650}
          />
          <Area
            type="monotone"
            dataKey="historical"
            name="Historical"
            stroke="#00e5c7"
            strokeWidth={2.2}
            fill={`url(#${histGradId})`}
            dot={false}
            isAnimationActive
            animationDuration={650}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            name="14d Forecast"
            stroke="#ffb020"
            dot={false}
            isAnimationActive
            animationDuration={750}
            connectNulls
            strokeWidth={2.5}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
