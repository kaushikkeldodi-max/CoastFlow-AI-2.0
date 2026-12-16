import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  PackagePlus,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Ship,
  Snowflake,
  X,
} from 'lucide-react'
import { ShipHullModel, SkyAndOcean, resolveVesselHullProfile } from './ship3d/shipModels'
import Button from './ui/Button'
import Tooltip from './ui/Tooltip'
import { EmptyState } from './StateFeedback'

const CONTAINER_TYPE_META = {
  standard: {
    label: 'Standard',
    colorHex: '#3b82f6',
    selectedHex: '#60a5fa',
    badgeClass: 'bg-blue-950/90 border-blue-700/80 text-blue-300',
    dotClass: 'bg-blue-500',
  },
  refrigerated: {
    label: 'Refrigerated',
    colorHex: '#06b6d4',
    selectedHex: '#22d3ee',
    badgeClass: 'bg-cyan-950/90 border-cyan-700/80 text-cyan-300',
    dotClass: 'bg-cyan-400',
  },
  hazardous: {
    label: 'Hazardous',
    colorHex: '#ef4444',
    selectedHex: '#fb923c',
    badgeClass: 'bg-rose-950/90 border-rose-700/80 text-rose-300',
    dotClass: 'bg-rose-500',
  },
}

function slotWorldPosition(slot, dimensions, profile) {
  const bays = dimensions?.bays || 6
  const rows = dimensions?.rows || 4
  const { centerX, deckY, bayStep, rowStep, tierStep, slotH } = profile.grid
  const x = centerX + (slot.bay - (bays + 1) / 2) * bayStep
  const z = (slot.row - (rows + 1) / 2) * rowStep
  const y = deckY + slotH / 2 + (slot.tier - 1) * tierStep
  return [x, y, z]
}

const SLOT_ASSET_CACHE = new Map()
let SLOT_SHARED_MATERIALS = null

function getSlotSharedAssets(slotL, slotH, slotD) {
  if (!SLOT_SHARED_MATERIALS) {
    const size = 64
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2)
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.62)')
      grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.28)')
      grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, size, size)
    }
    const softShadowTex = new THREE.CanvasTexture(canvas)
    softShadowTex.needsUpdate = true

    SLOT_SHARED_MATERIALS = {
      emptyWireStdMat: new THREE.MeshBasicMaterial({
        color: '#7c8ea6',
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      }),
      emptyWireTankerMat: new THREE.MeshBasicMaterial({
        color: '#7c8ea6',
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      }),
      emptyHitMat: new THREE.MeshStandardMaterial({
        color: '#475569',
        transparent: true,
        opacity: 0.05,
        depthWrite: false,
      }),
      dropShadowMat: new THREE.MeshBasicMaterial({
        map: softShadowTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
      loadedMat: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.36,
        metalness: 0.22,
      }),
      edgeHighlightMat: new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        wireframe: true,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
      selectionSelectedMat: new THREE.MeshBasicMaterial({
        color: '#f8fafc',
        wireframe: true,
        transparent: true,
        opacity: 0.95,
      }),
      selectionHoverMat: new THREE.MeshBasicMaterial({
        color: '#93c5fd',
        wireframe: true,
        transparent: true,
        opacity: 0.95,
      }),
      dummy: new THREE.Object3D(),
      tempColor: new THREE.Color(),
    }
  }

  const geoKey = `${slotL}:${slotH}:${slotD}`
  if (!SLOT_ASSET_CACHE.has(geoKey)) {
    const dropShadowGeo = new THREE.PlaneGeometry(slotL * 1.18, slotD * 1.18)
    dropShadowGeo.rotateX(-Math.PI / 2)
    SLOT_ASSET_CACHE.set(geoKey, {
      bevelGeo: new RoundedBoxGeometry(slotL, slotH, slotD, 2, Math.min(slotL, slotH, slotD) * 0.075),
      edgeGeo: new THREE.BoxGeometry(slotL * 1.004, slotH * 1.004, slotD * 1.004),
      emptyBoxGeo: new THREE.BoxGeometry(slotL * 0.96, slotH * 0.96, slotD * 0.96),
      selectionGeo: new THREE.BoxGeometry(slotL + 0.06, slotH + 0.06, slotD + 0.06),
      dropShadowGeo,
    })
  }

  return {
    ...SLOT_ASSET_CACHE.get(geoKey),
    ...SLOT_SHARED_MATERIALS,
  }
}

function CargoGridInstanced({
  loadedSlots,
  emptySlots,
  dimensions,
  profile,
  selectedSlotId,
  hoveredSlotId,
  onSelectSlot,
  onHoverSlot,
}) {
  const emptyWireRef = useRef(null)
  const emptyHitRef = useRef(null)
  const loadedRef = useRef(null)
  const edgeHighlightRef = useRef(null)
  const dropShadowRef = useRef(null)

  const prevLoadedIdsRef = useRef(null)
  const dropAnimsRef = useRef(new Map())

  const { slotL, slotH, slotD } = profile.grid
  const capacity = Math.max(loadedSlots.length + emptySlots.length, 72)

  const assets = getSlotSharedAssets(slotL, slotH, slotD)
  const { dummy, tempColor } = assets

  // Sync empty slot wireframe outlines
  useLayoutEffect(() => {
    const wireMesh = emptyWireRef.current
    const hitMesh = emptyHitRef.current
    if (!wireMesh || !hitMesh) return

    emptySlots.forEach((slot, index) => {
      const [x, y, z] = slotWorldPosition(slot, dimensions, profile)
      dummy.position.set(x, y, z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      wireMesh.setMatrixAt(index, dummy.matrix)
      hitMesh.setMatrixAt(index, dummy.matrix)
    })

    wireMesh.count = emptySlots.length
    hitMesh.count = emptySlots.length
    wireMesh.instanceMatrix.needsUpdate = true
    hitMesh.instanceMatrix.needsUpdate = true
    hitMesh.computeBoundingBox()
    hitMesh.computeBoundingSphere()
  }, [emptySlots, dimensions, profile, dummy])

  // Sync loaded beveled containers, subtle edge highlights, and drop shadows
  useLayoutEffect(() => {
    const mesh = loadedRef.current
    const edgeMesh = edgeHighlightRef.current
    const shadowMesh = dropShadowRef.current
    if (!mesh || !edgeMesh || !shadowMesh) return

    const prevIds = prevLoadedIdsRef.current
    const nextIds = new Set(loadedSlots.map((slot) => slot.id))

    for (let i = 0; i < capacity; i += 1) {
      if (i < loadedSlots.length) {
        const slot = loadedSlots[i]
        if (prevIds !== null && !prevIds.has(slot.id)) {
          dropAnimsRef.current.set(slot.id, {
            startTime: null,
            duration: 0.68,
            startOffsetY: 3.2,
          })
        }

        const [x, y, z] = slotWorldPosition(slot, dimensions, profile)
        const activeAnim = dropAnimsRef.current.get(slot.id)
        const initialY = activeAnim ? y + activeAnim.startOffsetY : y

        dummy.position.set(x, initialY, z)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        edgeMesh.setMatrixAt(i, dummy.matrix)

        const shadowScale = activeAnim ? 0.35 : 1.0
        dummy.position.set(x, y - slotH / 2 + 0.008, z)
        dummy.scale.set(shadowScale, 1, shadowScale)
        dummy.updateMatrix()
        shadowMesh.setMatrixAt(i, dummy.matrix)
      } else {
        dummy.position.set(0, -100, 0)
        dummy.scale.set(0.001, 0.001, 0.001)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        edgeMesh.setMatrixAt(i, dummy.matrix)
        shadowMesh.setMatrixAt(i, dummy.matrix)
      }
    }

    prevLoadedIdsRef.current = nextIds
    mesh.count = loadedSlots.length
    edgeMesh.count = loadedSlots.length
    shadowMesh.count = loadedSlots.length
    mesh.instanceMatrix.needsUpdate = true
    edgeMesh.instanceMatrix.needsUpdate = true
    shadowMesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  }, [loadedSlots, dimensions, profile, capacity, slotH, dummy])

  // Update per-instance container colors independently from position animations
  useLayoutEffect(() => {
    const mesh = loadedRef.current
    if (!mesh) return

    for (let i = 0; i < capacity; i += 1) {
      if (i < loadedSlots.length) {
        const slot = loadedSlots[i]
        const meta = CONTAINER_TYPE_META[slot.container_type] || CONTAINER_TYPE_META.standard
        const isHighlighted = slot.id === selectedSlotId || slot.id === hoveredSlotId
        tempColor.set(isHighlighted ? meta.selectedHex : meta.colorHex)
      } else {
        tempColor.set('#3b82f6')
      }
      mesh.setColorAt(i, tempColor)
    }

    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [loadedSlots, selectedSlotId, hoveredSlotId, capacity, tempColor])

  // Ease-out drop animation for newly loaded containers + growing drop shadows
  useFrame((state) => {
    const mesh = loadedRef.current
    const edgeMesh = edgeHighlightRef.current
    const shadowMesh = dropShadowRef.current
    if (!mesh || !edgeMesh || !shadowMesh || dropAnimsRef.current.size === 0) return

    let updated = false
    let finishedAny = false

    for (let i = 0; i < loadedSlots.length; i += 1) {
      const slot = loadedSlots[i]
      const anim = dropAnimsRef.current.get(slot.id)
      if (!anim) continue

      if (anim.startTime === null) {
        anim.startTime = state.clock.elapsedTime
      }

      const elapsed = Math.max(0, state.clock.elapsedTime - anim.startTime)
      const progress = Math.min(1, elapsed / anim.duration)
      const easeOut = 1 - (1 - progress) ** 3
      const yOffset = anim.startOffsetY * (1 - easeOut)

      const [x, y, z] = slotWorldPosition(slot, dimensions, profile)
      dummy.position.set(x, y + yOffset, z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      edgeMesh.setMatrixAt(i, dummy.matrix)

      const shadowScale = 0.35 + 0.65 * easeOut
      dummy.position.set(x, y - slotH / 2 + 0.008, z)
      dummy.scale.set(shadowScale, 1, shadowScale)
      dummy.updateMatrix()
      shadowMesh.setMatrixAt(i, dummy.matrix)

      updated = true

      if (progress >= 1) {
        dropAnimsRef.current.delete(slot.id)
        finishedAny = true
      }
    }

    if (updated) {
      mesh.instanceMatrix.needsUpdate = true
      edgeMesh.instanceMatrix.needsUpdate = true
      shadowMesh.instanceMatrix.needsUpdate = true
      if (finishedAny) {
        mesh.computeBoundingBox()
        mesh.computeBoundingSphere()
      }
    }
  })

  const highlightedSlot = useMemo(
    () =>
      loadedSlots.find((slot) => slot.id === selectedSlotId) ||
      emptySlots.find((slot) => slot.id === selectedSlotId) ||
      loadedSlots.find((slot) => slot.id === hoveredSlotId) ||
      emptySlots.find((slot) => slot.id === hoveredSlotId) ||
      null,
    [loadedSlots, emptySlots, selectedSlotId, hoveredSlotId],
  )
  const highlightedPos = highlightedSlot
    ? slotWorldPosition(highlightedSlot, dimensions, profile)
    : null

  return (
    <group dispose={null}>
      {/* Empty slot outlines (wireframe instanced mesh) */}
      <instancedMesh
        ref={emptyWireRef}
        args={[assets.emptyBoxGeo, profile.key === 'tanker' ? assets.emptyWireTankerMat : assets.emptyWireStdMat, capacity]}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Empty slot translucent fill & click hit target */}
      <instancedMesh
        ref={emptyHitRef}
        args={[assets.emptyBoxGeo, assets.emptyHitMat, capacity]}
        frustumCulled={false}
        onClick={(event) => {
          event.stopPropagation()
          if (event.delta > 5) return
          const slot = emptySlots[event.instanceId]
          if (slot) onSelectSlot(slot)
        }}
        onPointerMove={(event) => {
          event.stopPropagation()
          const slot = emptySlots[event.instanceId]
          if (slot) onHoverSlot(slot.id)
        }}
        onPointerOut={() => onHoverSlot(null)}
      />

      {/* Soft contact drop shadow directly beneath every loaded container */}
      <instancedMesh
        ref={dropShadowRef}
        args={[assets.dropShadowGeo, assets.dropShadowMat, capacity]}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Beveled loaded containers with real 3-point shading & cast shadows */}
      <instancedMesh
        ref={loadedRef}
        args={[assets.bevelGeo, assets.loadedMat, capacity]}
        castShadow
        receiveShadow
        frustumCulled={false}
        onClick={(event) => {
          event.stopPropagation()
          if (event.delta > 5) return
          const slot = loadedSlots[event.instanceId]
          if (slot) onSelectSlot(slot)
        }}
        onPointerMove={(event) => {
          event.stopPropagation()
          const slot = loadedSlots[event.instanceId]
          if (slot) onHoverSlot(slot.id)
        }}
        onPointerOut={() => onHoverSlot(null)}
      />

      {/* Crisp subtle bevel-edge highlight overlay on loaded containers */}
      <instancedMesh
        ref={edgeHighlightRef}
        args={[assets.edgeGeo, assets.edgeHighlightMat, capacity]}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Active hover/selection wireframe highlight cage */}
      {highlightedPos && (
        <mesh
          position={highlightedPos}
          geometry={assets.selectionGeo}
          material={highlightedSlot.id === selectedSlotId ? assets.selectionSelectedMat : assets.selectionHoverMat}
          raycast={() => null}
        />
      )}
    </group>
  )
}

function TypeIcon({ containerType, className = 'h-3.5 w-3.5' }) {
  if (containerType === 'refrigerated') return <Snowflake className={className} />
  if (containerType === 'hazardous') return <ShieldAlert className={className} />
  return <Box className={className} />
}

function pickNextLoadableSlot(slots) {
  const loadedSet = new Set(
    slots.filter((item) => item.status === 'loaded').map((item) => `${item.bay}:${item.row}:${item.tier}`),
  )
  const candidates = slots
    .filter((item) => item.status === 'empty')
    .filter((item) => item.tier === 1 || loadedSet.has(`${item.bay}:${item.row}:${item.tier - 1}`))
    .sort((a, b) => a.tier - b.tier || a.bay - b.bay || a.row - b.row)
  return candidates[0] || slots.find((item) => item.status === 'empty') || null
}

/**
 * Derive authoritative loaded container slots strictly from GET /api/vessels/{id}/cargo-summary
 * so the 3D scene always equals the vessel's verified cargo inputs (no extra or missing containers).
 */
function buildAuthoritativeSlotViews(cargoSummary, layout) {
  const layoutSlots = layout?.slots || []
  const records = cargoSummary?.cargo_records || []

  if (!cargoSummary) {
    const loaded = layoutSlots.filter((slot) => slot.status === 'loaded')
    const empty = layoutSlots.filter((slot) => slot.status !== 'loaded')
    return { loadedSlots: loaded, emptySlots: empty }
  }

  const authoritativeLoaded = []
  const occupiedKeys = new Set()

  records.forEach((record) => {
    const slotsForRecord = (record.assigned_slots || []).slice(0, record.quantity)
    slotsForRecord.forEach((slot) => {
      const coordKey = `${slot.bay}:${slot.row}:${slot.tier}`
      if (occupiedKeys.has(coordKey)) return
      occupiedKeys.add(coordKey)
      authoritativeLoaded.push({
        id: slot.id,
        vessel_id: cargoSummary.vessel?.id,
        bay: slot.bay,
        row: slot.row,
        tier: slot.tier,
        status: 'loaded',
        cargo_id: record.cargo_id,
        container_type: slot.container_type || record.container_type || 'standard',
        loaded_at: slot.loaded_at,
        cargo: {
          id: record.cargo_id,
          vessel_id: record.vessel_id,
          type: record.type,
          description: record.description,
          quantity: record.quantity,
          unit: record.unit,
          weight: record.weight,
          container_id: record.container_id,
          seal_number: record.seal_number,
          high_value: record.high_value,
          container_type: record.container_type,
          status: record.status,
        },
      })
    })
  })

  const empty = layoutSlots
    .filter((slot) => !occupiedKeys.has(`${slot.bay}:${slot.row}:${slot.tier}`))
    .map((slot) => ({ ...slot, status: 'empty', cargo_id: null, cargo: null }))

  return { loadedSlots: authoritativeLoaded, emptySlots: empty }
}

const VIEWER_DATA_CACHE = new Map()

if (typeof window !== 'undefined') {
  window.addEventListener('coastflow:cargo-updated', (event) => {
    if (event?.detail?.source === 'viewer') return
    const keys = event?.detail?.keys || (event?.detail?.vesselKey ? [event.detail.vesselKey] : [])
    if (keys.length > 0) {
      keys.forEach((k) => VIEWER_DATA_CACHE.delete(String(k)))
    } else {
      VIEWER_DATA_CACHE.clear()
    }
  })
}

export default function ShipCargoViewer({ vessel, onClose }) {
  const vesselKey = vessel?.id || vessel?.mmsi
  const cachedEntry = vesselKey ? VIEWER_DATA_CACHE.get(String(vesselKey)) : null

  const [layout, setLayout] = useState(() => cachedEntry?.layout || null)
  const [cargoSummary, setCargoSummary] = useState(() => cachedEntry?.cargoSummary || null)
  const [loading, setLoading] = useState(() => !cachedEntry)
  const [mutatingSlotId, setMutatingSlotId] = useState(null)
  const [error, setError] = useState(null)
  const [selectedSlotId, setSelectedSlotId] = useState(null)
  const [hoveredSlotId, setHoveredSlotId] = useState(null)
  const [autoRotateEnabled, setAutoRotateEnabled] = useState(true)
  const [isUserInteracting, setIsUserInteracting] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)

  const controlsRef = useRef(null)
  const idleTimerRef = useRef(null)

  const fetchCargoData = useCallback(
    async ({ silent = false } = {}) => {
      if (!vesselKey) return
      if (!silent) setLoading(true)
      setError(null)
      try {
        const encodedKey = encodeURIComponent(vesselKey)
        // Fetch cargo-summary first so any server-side slot reconciliation completes before loading layout
        const summaryResponse = await fetch(`/api/vessels/${encodedKey}/cargo-summary`)
        const summaryRaw = await summaryResponse.text()
        let summaryPayload = null
        try {
          summaryPayload = summaryRaw ? JSON.parse(summaryRaw) : null
        } catch {
          throw new Error(`Cargo summary returned invalid data (HTTP ${summaryResponse.status})`)
        }
        if (!summaryResponse.ok) {
          throw new Error(summaryPayload?.detail || `Cargo summary unavailable (HTTP ${summaryResponse.status})`)
        }

        const layoutResponse = await fetch(`/api/vessels/${encodedKey}/cargo-layout`)
        const layoutRaw = await layoutResponse.text()
        let layoutPayload = null
        try {
          layoutPayload = layoutRaw ? JSON.parse(layoutRaw) : null
        } catch {
          layoutPayload = null
        }

        setCargoSummary(summaryPayload)
        if (layoutResponse.ok && layoutPayload) {
          setLayout(layoutPayload)
          VIEWER_DATA_CACHE.set(String(vesselKey), {
            cargoSummary: summaryPayload,
            layout: layoutPayload,
          })
        }
      } catch (err) {
        if (!VIEWER_DATA_CACHE.has(String(vesselKey))) {
          setError(err.message || 'Could not load vessel cargo data.')
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [vesselKey],
  )

  useEffect(() => {
    const cached = vesselKey ? VIEWER_DATA_CACHE.get(String(vesselKey)) : null
    if (cached) {
      setCargoSummary(cached.cargoSummary)
      setLayout(cached.layout)
      setLoading(false)
      fetchCargoData({ silent: true })
    } else {
      fetchCargoData()
    }
  }, [vesselKey, fetchCargoData])

  useEffect(() => {
    if (!vesselKey) return undefined
    const timer = setInterval(() => {
      fetchCargoData({ silent: true })
    }, 10000)
    return () => clearInterval(timer)
  }, [vesselKey, fetchCargoData])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    }
  }, [onClose])

  const handleOrbitStart = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    setIsUserInteracting(true)
  }

  const handleOrbitEnd = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    idleTimerRef.current = setTimeout(() => {
      setIsUserInteracting(false)
    }, 4000)
  }

  const updateSlot = async (slot, nextStatus, nextType = 'standard') => {
    if (!vesselKey || !slot || mutatingSlotId) return
    setMutatingSlotId(slot.id)
    setError(null)
    try {
      const encodedKey = encodeURIComponent(vesselKey)
      const response = await fetch(
        `/api/vessels/${encodedKey}/cargo-layout/slots/${encodeURIComponent(slot.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: nextStatus,
            container_type: nextStatus === 'loaded' ? nextType : null,
          }),
        },
      )
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.detail || `Failed to update slot (HTTP ${response.status})`)
      }
      setLayout(payload)
      const summaryResponse = await fetch(`/api/vessels/${encodedKey}/cargo-summary`)
      if (summaryResponse.ok) {
        const nextSummary = await summaryResponse.json()
        setCargoSummary(nextSummary)
        VIEWER_DATA_CACHE.set(String(vesselKey), {
          cargoSummary: nextSummary,
          layout: payload,
        })
        window.dispatchEvent(
          new CustomEvent('coastflow:cargo-updated', {
            detail: { source: 'viewer', keys: [vessel?.id, vessel?.mmsi, vesselKey].filter(Boolean) },
          }),
        )
      }
      setSelectedSlotId(slot.id)
    } catch (err) {
      setError(err.message || 'Failed to update slot status.')
    } finally {
      setMutatingSlotId(null)
    }
  }

  const hullProfile = useMemo(
    () => resolveVesselHullProfile(cargoSummary?.vessel || layout?.vessel || vessel),
    [cargoSummary, layout, vessel],
  )

  const dimensions = cargoSummary?.dimensions || layout?.dimensions || { bays: 6, rows: 4, tiers: 3 }
  const { loadedSlots, emptySlots } = useMemo(
    () => buildAuthoritativeSlotViews(cargoSummary, layout),
    [cargoSummary, layout],
  )

  const allViewSlots = useMemo(
    () => [...loadedSlots, ...emptySlots],
    [loadedSlots, emptySlots],
  )

  const handleSimulateLoad = () => {
    const target = pickNextLoadableSlot(allViewSlots)
    if (!target) return
    const typeCycle = ['standard', 'refrigerated', 'hazardous']
    const nextType = typeCycle[(target.bay + target.row + target.tier) % typeCycle.length]
    updateSlot(target, 'loaded', nextType)
  }

  const totalSlots = loadedSlots.length + emptySlots.length
  const utilizationPct = totalSlots > 0 ? Math.round((loadedSlots.length / totalSlots) * 1000) / 10 : 0
  const byTypeCounts = useMemo(() => {
    const counts = { standard: 0, refrigerated: 0, hazardous: 0 }
    loadedSlots.forEach((slot) => {
      if (slot.container_type in counts) counts[slot.container_type] += 1
    })
    return counts
  }, [loadedSlots])

  const selectedSlot = useMemo(
    () => allViewSlots.find((slot) => slot.id === selectedSlotId) || null,
    [allViewSlots, selectedSlotId],
  )
  const selectedMeta = selectedSlot?.container_type
    ? CONTAINER_TYPE_META[selectedSlot.container_type] || CONTAINER_TYPE_META.standard
    : null

  return (
    <div
      className="fixed inset-0 z-[2100] flex items-center justify-center bg-[#07090d]/85 p-3 sm:p-6 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`3D Cargo Layout for ${vessel?.name || vesselKey}`}
      onClick={onClose}
    >
      <div
        className="maritime-glass flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-white/[0.09] bg-[#0d1117]/95"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top Modal Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0d1117] px-5 py-3.5">
          <div className="flex min-w-[240px] flex-1 items-center gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#131920] text-[#00e5c7]">
              <Ship className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display truncate text-base font-bold text-[#eef2f7]">
                  {cargoSummary?.vessel?.name || vessel?.name || 'Vessel'} — 3D Cargo Stowage
                </h2>
                <span className="font-telemetry rounded border border-white/[0.08] bg-[#1a212b] px-2 py-0.5 text-[10px] text-[#a8b3c4]">
                  {hullProfile.label}
                </span>
                <span className="font-telemetry telemetry-value rounded border border-white/[0.08] bg-[#07090d] px-2 py-0.5 text-[10px]">
                  MMSI {cargoSummary?.vessel?.mmsi || vessel?.mmsi}
                </span>
                {cargoSummary?.verification && (
                  <span
                    className={`font-telemetry inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                      cargoSummary.verification.is_consistent
                        ? 'border-[#00e5c7]/30 bg-[#00e5c7]/10 text-[#00e5c7]'
                        : 'border-[#ff4d4d]/40 bg-[#ff4d4d]/10 text-[#ff7a7a]'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {cargoSummary.verification.is_consistent
                      ? `Verified ${loadedSlots.length}/${cargoSummary.totals.raw_input_quantity}`
                      : 'Count mismatch'}
                  </span>
                )}
              </div>
              <p className="font-telemetry text-[11px] text-[#7a8699]">
                {dimensions.bays} Bays × {dimensions.rows} Rows × {dimensions.tiers} Tiers ·{' '}
                <span className="font-medium text-[#eef2f7]">
                  {loadedSlots.length}/{totalSlots} slots loaded ({utilizationPct}%)
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={Boolean(mutatingSlotId)}
              onClick={handleSimulateLoad}
              disabled={loading || emptySlots.length === 0}
              title="Load a container into the next available bay slot"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              <span>Load Container</span>
            </Button>

            <Tooltip content={autoRotateEnabled ? 'Pause idle rotation' : 'Resume idle rotation'} side="bottom">
              <button
                type="button"
                onClick={() => setAutoRotateEnabled((prev) => !prev)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                  autoRotateEnabled
                    ? 'border-[#00e5c7]/40 bg-[#00e5c7]/12 text-[#00e5c7]'
                    : 'border-white/[0.09] bg-[#131920] text-[#7a8699] hover:text-[#eef2f7]'
                }`}
              >
                {autoRotateEnabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">Orbit</span>
              </button>
            </Tooltip>

            <Tooltip content="Reset camera angle" side="bottom">
              <button
                type="button"
                onClick={() => controlsRef.current?.reset()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#131920] px-2.5 text-xs font-medium text-[#a8b3c4] transition-all duration-150 hover:border-white/[0.2] hover:text-[#eef2f7] active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset View</span>
              </button>
            </Tooltip>

            <Tooltip content="Refresh cargo data" side="bottom">
              <button
                type="button"
                onClick={() => fetchCargoData({ silent: true })}
                aria-label="Refresh layout from server"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#131920] text-[#a8b3c4] transition-all duration-150 hover:border-white/[0.2] hover:text-[#eef2f7] active:scale-[0.98]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </Tooltip>

            <Tooltip content="Close (Esc)" side="bottom">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7a8699] transition-colors duration-150 hover:bg-[#1a212b] hover:text-[#eef2f7]"
                aria-label="Close 3D cargo viewer"
              >
                <X className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        </header>

        {/* Main 3D Viewport + Side Inspector */}
        <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="relative min-h-[360px] flex-1 bg-[#07090d]">
            {(loading || !sceneReady) && (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#07090d]/85 backdrop-blur-sm text-xs text-[#a8b3c4]">
                <div className="cmd-shimmer pointer-events-none absolute inset-0 opacity-60" />
                <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-[#00e5c7]/30 bg-[#131920]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#00e5c7]" />
                </div>
                <div className="relative text-center">
                  <div className="font-display font-semibold text-[#eef2f7]">
                    {!sceneReady ? 'Initializing 3D Ship & Bay Scene...' : 'Loading vessel cargo manifest...'}
                  </div>
                  <div className="font-telemetry mt-0.5 text-[11px] text-[#7a8699]">
                    Preparing hull template &amp; instanced container bay grid
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-3 rounded-xl border border-[#ff4d4d]/40 bg-[#ff4d4d]/15 px-4 py-2.5 text-xs text-[#ff9b9b] backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0 text-[#ff4d4d]" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchCargoData()}
                  className="rounded bg-[#ff4d4d]/25 px-2.5 py-1 text-[11px] font-semibold text-[#eef2f7] hover:bg-[#ff4d4d]/40"
                >
                  Retry
                </button>
              </div>
            )}

            <Canvas
              shadows
              dpr={Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)}
              camera={{ position: hullProfile.cameraPos, fov: 40, near: 0.1, far: 160 }}
              onCreated={() => setSceneReady(true)}
              onPointerMissed={() => setSelectedSlotId(null)}
            >
              <fog attach="fog" args={['#234970', 28, 72]} />

              {/* Three-point maritime lighting setup (Key, Soft Fill, Subtle Rim) */}
              <ambientLight intensity={0.14} />
              <hemisphereLight args={['#bae6fd', '#081b30', 0.36]} />
              <directionalLight
                position={[12, 16, 11]}
                intensity={1.85}
                color="#fff7ed"
                castShadow
                shadow-mapSize={[1024, 1024]}
                shadow-bias={-0.0004}
                shadow-normalBias={0.02}
                shadow-camera-near={1}
                shadow-camera-far={48}
                shadow-camera-left={-11}
                shadow-camera-right={11}
                shadow-camera-top={11}
                shadow-camera-bottom={-11}
              />
              <directionalLight position={[-11, 7, 9]} intensity={0.62} color="#93c5fd" />
              <directionalLight position={[-10, 9, -13]} intensity={1.05} color="#38bdf8" />

              <SkyAndOcean profileKey={hullProfile.key} />
              <ShipHullModel
                profile={hullProfile}
                dimensions={dimensions}
                vesselName={cargoSummary?.vessel?.name || vessel?.name}
                vesselMmsi={cargoSummary?.vessel?.mmsi || vessel?.mmsi}
              />

              {allViewSlots.length > 0 && (
                <CargoGridInstanced
                  loadedSlots={loadedSlots}
                  emptySlots={emptySlots}
                  dimensions={dimensions}
                  profile={hullProfile}
                  selectedSlotId={selectedSlotId}
                  hoveredSlotId={hoveredSlotId}
                  onSelectSlot={(slot) => setSelectedSlotId(slot.id)}
                  onHoverSlot={setHoveredSlotId}
                />
              )}

              <OrbitControls
                ref={controlsRef}
                autoRotate={autoRotateEnabled && !isUserInteracting}
                autoRotateSpeed={0.55}
                enableDamping
                dampingFactor={0.07}
                minDistance={5.0}
                maxDistance={28}
                maxPolarAngle={Math.PI / 2 - 0.05}
                target={hullProfile.cameraTarget}
                onStart={handleOrbitStart}
                onEnd={handleOrbitEnd}
              />
            </Canvas>

            {/* Color Legend Overlay */}
            <div className="pointer-events-none maritime-glass absolute bottom-3 left-3 z-10 px-3.5 py-2.5 text-[11px] text-[#a8b3c4]">
              <div className="cmd-label mb-1.5 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#00e5c7]" />
                <span>Container Legend</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {Object.entries(CONTAINER_TYPE_META).map(([key, meta]) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-sm ${meta.dotClass}`} />
                    <span>
                      {meta.label}{' '}
                      <span className="font-telemetry text-[#7a8699]">({byTypeCounts[key] ?? 0})</span>
                    </span>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#7a8699]/70 bg-transparent" />
                  <span>
                    Empty <span className="font-telemetry text-[#7a8699]">({emptySlots.length})</span>
                  </span>
                </div>
              </div>
              <div className="mt-2 border-t border-white/[0.07] pt-1.5 text-[10px] text-[#7a8699]">
                Drag to orbit · Scroll to zoom · Click any slot to inspect
              </div>
            </div>
          </div>

          {/* Slot Detail Panel / Vessel Summary Sidebar */}
          <aside className="w-full lg:w-80 flex-shrink-0 border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0d1117] p-4 overflow-y-auto">
            {!selectedSlot ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-white/[0.07] bg-[#131920] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="cmd-label">
                      Vessel Manifest Summary
                    </span>
                    {cargoSummary?.verification && (
                      <span
                        className={`font-telemetry text-[10px] font-semibold ${
                          cargoSummary.verification.is_consistent ? 'text-[#00e5c7]' : 'text-[#ff4d4d]'
                        }`}
                      >
                        {cargoSummary.verification.is_consistent ? 'Input Verified' : 'Mismatch'}
                      </span>
                    )}
                  </div>
                  {cargoSummary?.by_cargo_type?.length > 0 ? (
                    <div className="mt-2.5 divide-y divide-white/[0.06]">
                      {cargoSummary.by_cargo_type.map((row) => (
                        <div key={row.type} className="flex items-center justify-between py-2 text-xs">
                          <div className="min-w-0 pr-2">
                            <div className="truncate font-medium text-[#eef2f7]">{row.type}</div>
                            <div className="text-[10px] text-[#7a8699]">
                              {row.record_count} manifest record(s)
                            </div>
                          </div>
                          <div className="flex-shrink-0 text-right font-telemetry text-[11px]">
                            <span className={row.quantity_matches_slots ? 'telemetry-value' : 'text-[#ff4d4d]'}>
                              {row.assigned_slots}/{row.input_quantity} slots
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2.5">
                      <EmptyState
                        icon={Box}
                        title="No manifest records"
                        description="No cargo items recorded for this vessel yet."
                      />
                    </div>
                  )}
                </div>

                <div className="cmd-shimmer flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#07090d]/70 p-5 text-center">
                  <Box className="h-7 w-7 text-[#7a8699]" />
                  <div className="font-display mt-2.5 text-sm font-semibold text-[#eef2f7]">
                    Select a Container Slot
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#7a8699]">
                    Click any container or wireframe slot in the 3D bay grid to inspect bay/row/tier
                    details or load cargo into that exact position.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-telemetry telemetry-value text-[10px] uppercase tracking-wider">
                      Bay Slot Position
                    </div>
                    <h3 className="font-display mt-0.5 text-base font-bold text-[#eef2f7]">
                      Bay {selectedSlot.bay} · Row {selectedSlot.row} · Tier {selectedSlot.tier}
                    </h3>
                  </div>
                  <span
                    className={`font-telemetry rounded border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      selectedSlot.status === 'loaded'
                        ? 'border-[#00e5c7]/35 bg-[#00e5c7]/10 text-[#00e5c7]'
                        : 'border-white/[0.1] bg-[#131920] text-[#7a8699]'
                    }`}
                  >
                    {selectedSlot.status}
                  </span>
                </div>

                {selectedSlot.status === 'loaded' ? (
                  <>
                    <div className="rounded-xl border border-white/[0.07] bg-[#131920] p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[#7a8699]">Container Type</span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${selectedMeta.badgeClass}`}
                        >
                          <TypeIcon
                            containerType={selectedSlot.container_type}
                            className="h-3 w-3"
                          />
                          {selectedMeta.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                        <span className="inline-flex items-center gap-1 text-[#7a8699]">
                          <Clock className="h-3.5 w-3.5 text-[#5b6678]" />
                          Loaded At
                        </span>
                        <span className="font-telemetry text-right text-[11px] text-[#eef2f7]">
                          {selectedSlot.loaded_at
                            ? new Date(selectedSlot.loaded_at).toLocaleString([], {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/[0.07] bg-[#131920] p-3 space-y-2">
                      <div className="cmd-label">
                        Linked Cargo Manifest
                      </div>
                      {selectedSlot.cargo ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-[#eef2f7]">
                              {selectedSlot.cargo.type}
                            </span>
                            {selectedSlot.cargo.high_value && (
                              <span className="font-telemetry rounded border border-[#ffb020]/40 bg-[#ffb020]/10 px-2 py-0.5 text-[9px] font-bold text-[#ffb020]">
                                HIGH VALUE
                              </span>
                            )}
                          </div>
                          {selectedSlot.cargo.description && (
                            <p className="text-[11px] leading-relaxed text-[#7a8699]">
                              {selectedSlot.cargo.description}
                            </p>
                          )}
                          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                            <div className="rounded-lg border border-white/[0.06] bg-[#07090d] px-2.5 py-1.5">
                              <div className="text-[10px] text-[#7a8699]">Container ID</div>
                              <div className="font-telemetry truncate text-[#eef2f7]">
                                {selectedSlot.cargo.container_id || 'Unassigned'}
                              </div>
                            </div>
                            <div className="rounded-lg border border-white/[0.06] bg-[#07090d] px-2.5 py-1.5">
                              <div className="text-[10px] text-[#7a8699]">Seal #</div>
                              <div className="font-telemetry truncate text-[#eef2f7]">
                                {selectedSlot.cargo.seal_number || 'N/A'}
                              </div>
                            </div>
                            <div className="rounded-lg border border-white/[0.06] bg-[#07090d] px-2.5 py-1.5">
                              <div className="text-[10px] text-[#7a8699]">Quantity</div>
                              <div className="font-telemetry text-[#eef2f7]">
                                {selectedSlot.cargo.quantity} {selectedSlot.cargo.unit}
                              </div>
                            </div>
                            <div className="rounded-lg border border-white/[0.06] bg-[#07090d] px-2.5 py-1.5">
                              <div className="text-[10px] text-[#7a8699]">Gross Weight</div>
                              <div className="font-telemetry text-[#eef2f7]">
                                {Number(selectedSlot.cargo.weight).toLocaleString()} kg
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[#7a8699]">No cargo manifest linked to this slot.</div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!!mutatingSlotId}
                      onClick={() => updateSlot(selectedSlot, 'empty')}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#131920] px-3 py-2 text-xs font-medium text-[#a8b3c4] hover:bg-[#1a212b] hover:text-[#eef2f7] disabled:opacity-50 transition"
                    >
                      Clear / Unload Slot
                    </button>
                  </>
                ) : (
                  <div className="rounded-xl border border-white/[0.07] bg-[#131920] p-3.5 space-y-3">
                    <p className="text-[#7a8699] leading-relaxed">
                      This slot is currently available. Load a container below to watch it drop into
                      place in 3D:
                    </p>
                    <div className="grid gap-2">
                      {Object.entries(CONTAINER_TYPE_META).map(([key, meta]) => (
                        <button
                          key={key}
                          type="button"
                          disabled={!!mutatingSlotId}
                          onClick={() => updateSlot(selectedSlot, 'loaded', key)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition hover:brightness-110 disabled:opacity-50 ${meta.badgeClass}`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <TypeIcon containerType={key} className="h-3.5 w-3.5" />
                            Load {meta.label}
                          </span>
                          <PackagePlus className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
