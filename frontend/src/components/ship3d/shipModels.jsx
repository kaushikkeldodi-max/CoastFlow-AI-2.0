import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { HULL_PROFILES, resolveVesselHullProfile } from './hullProfiles'

export { HULL_PROFILES, resolveVesselHullProfile }

/**
 * Loft three clean hull bands (lower anti-fouling hull, waterline stripe, upper topside hull)
 * from ordered longitudinal station cross-sections with zero z-fighting.
 */
function buildLoftedHullParts(stations, rounded = false) {
  const waterlineY = -0.05
  const trimTopY = 0.02

  const upperPositions = []
  const trimPositions = []
  const lowerPositions = []

  const pushQuad = (arr, a, b, c, d) => {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    arr.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2])
  }

  for (let i = 0; i < stations.length - 1; i += 1) {
    const s0 = stations[i]
    const s1 = stations[i + 1]

    for (const side of [1, -1]) {
      const p0Deck = [s0.x, s0.deckY, side * s0.hwDeck]
      const p1Deck = [s1.x, s1.deckY, side * s1.hwDeck]
      const p0Trim = [s0.x, trimTopY, side * s0.hwChine]
      const p1Trim = [s1.x, trimTopY, side * s1.hwChine]
      const p0Water = [s0.x, waterlineY, side * s0.hwChine]
      const p1Water = [s1.x, waterlineY, side * s1.hwChine]
      const p0Keel = [s0.x, s0.keelY, side * s0.hwKeel]
      const p1Keel = [s1.x, s1.keelY, side * s1.hwKeel]

      if (rounded) {
        const p0Mid = [s0.x, (s0.deckY + trimTopY) * 0.5, side * ((s0.hwDeck + s0.hwChine) * 0.525)]
        const p1Mid = [s1.x, (s1.deckY + trimTopY) * 0.5, side * ((s1.hwDeck + s1.hwChine) * 0.525)]
        const p0LowMid = [s0.x, (waterlineY + s0.keelY) * 0.5, side * ((s0.hwChine + s0.hwKeel) * 0.56)]
        const p1LowMid = [s1.x, (waterlineY + s1.keelY) * 0.5, side * ((s1.hwChine + s1.hwKeel) * 0.56)]

        if (side === 1) {
          pushQuad(upperPositions, p0Deck, p0Mid, p1Mid, p1Deck)
          pushQuad(upperPositions, p0Mid, p0Trim, p1Trim, p1Mid)
          pushQuad(trimPositions, p0Trim, p0Water, p1Water, p1Trim)
          pushQuad(lowerPositions, p0Water, p0LowMid, p1LowMid, p1Water)
          pushQuad(lowerPositions, p0LowMid, p0Keel, p1Keel, p1LowMid)
        } else {
          pushQuad(upperPositions, p0Deck, p1Deck, p1Mid, p0Mid)
          pushQuad(upperPositions, p0Mid, p1Mid, p1Trim, p0Trim)
          pushQuad(trimPositions, p0Trim, p1Trim, p1Water, p0Water)
          pushQuad(lowerPositions, p0Water, p1Water, p1LowMid, p0LowMid)
          pushQuad(lowerPositions, p0LowMid, p1LowMid, p1Keel, p0Keel)
        }
      } else if (side === 1) {
        pushQuad(upperPositions, p0Deck, p0Trim, p1Trim, p1Deck)
        pushQuad(trimPositions, p0Trim, p0Water, p1Water, p1Trim)
        pushQuad(lowerPositions, p0Water, p0Keel, p1Keel, p1Water)
      } else {
        pushQuad(upperPositions, p0Deck, p1Deck, p1Trim, p0Trim)
        pushQuad(trimPositions, p0Trim, p1Trim, p1Water, p0Water)
        pushQuad(lowerPositions, p0Water, p1Water, p1Keel, p0Keel)
      }
    }

    pushQuad(
      upperPositions,
      [s0.x, s0.deckY, -s0.hwDeck],
      [s0.x, s0.deckY, s0.hwDeck],
      [s1.x, s1.deckY, s1.hwDeck],
      [s1.x, s1.deckY, -s1.hwDeck],
    )

    pushQuad(
      lowerPositions,
      [s0.x, s0.keelY, -s0.hwKeel],
      [s1.x, s1.keelY, -s1.hwKeel],
      [s1.x, s1.keelY, s1.hwKeel],
      [s0.x, s0.keelY, s0.hwKeel],
    )
  }

  // Cap stern transom (-X) and tapered bow stem (+X)
  const stern = stations[0]
  pushQuad(
    upperPositions,
    [stern.x, stern.deckY, -stern.hwDeck],
    [stern.x, trimTopY, -stern.hwChine],
    [stern.x, trimTopY, stern.hwChine],
    [stern.x, stern.deckY, stern.hwDeck],
  )
  pushQuad(
    trimPositions,
    [stern.x, trimTopY, -stern.hwChine],
    [stern.x, waterlineY, -stern.hwChine],
    [stern.x, waterlineY, stern.hwChine],
    [stern.x, trimTopY, stern.hwChine],
  )
  pushQuad(
    lowerPositions,
    [stern.x, waterlineY, -stern.hwChine],
    [stern.x, stern.keelY, -stern.hwKeel],
    [stern.x, stern.keelY, stern.hwKeel],
    [stern.x, waterlineY, stern.hwChine],
  )

  const bow = stations[stations.length - 1]
  pushQuad(
    upperPositions,
    [bow.x, bow.deckY, -bow.hwDeck],
    [bow.x, bow.deckY, bow.hwDeck],
    [bow.x, trimTopY, bow.hwChine],
    [bow.x, trimTopY, -bow.hwChine],
  )
  pushQuad(
    trimPositions,
    [bow.x, trimTopY, -bow.hwChine],
    [bow.x, trimTopY, bow.hwChine],
    [bow.x, waterlineY, bow.hwChine],
    [bow.x, waterlineY, -bow.hwChine],
  )
  pushQuad(
    lowerPositions,
    [bow.x, waterlineY, -bow.hwChine],
    [bow.x, waterlineY, bow.hwChine],
    [bow.x, bow.keelY, bow.hwKeel],
    [bow.x, bow.keelY, -bow.hwKeel],
  )

  const makeGeo = (verts) => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geo.computeVertexNormals()
    return geo
  }

  return {
    upperGeo: makeGeo(upperPositions),
    trimGeo: makeGeo(trimPositions),
    lowerGeo: makeGeo(lowerPositions),
  }
}

function getStationsForProfile(profileKey) {
  if (profileKey === 'tug') {
    return [
      { x: -4.65, hwDeck: 1.44, hwChine: 1.48, hwKeel: 0.90, deckY: 0.48, keelY: -0.68 },
      { x: -3.70, hwDeck: 1.74, hwChine: 1.76, hwKeel: 1.12, deckY: 0.42, keelY: -0.78 },
      { x: 0.80, hwDeck: 1.76, hwChine: 1.78, hwKeel: 1.15, deckY: 0.44, keelY: -0.80 },
      { x: 2.95, hwDeck: 1.62, hwChine: 1.66, hwKeel: 0.95, deckY: 0.62, keelY: -0.74 },
      { x: 4.18, hwDeck: 1.02, hwChine: 1.04, hwKeel: 0.45, deckY: 0.84, keelY: -0.58 },
      { x: 4.95, hwDeck: 0.24, hwChine: 0.22, hwKeel: 0.08, deckY: 0.96, keelY: -0.38 },
    ]
  }
  if (profileKey === 'tanker') {
    return [
      { x: -6.22, hwDeck: 1.62, hwChine: 1.72, hwKeel: 1.10, deckY: 0.56, keelY: -0.84 },
      { x: -4.95, hwDeck: 2.16, hwChine: 2.26, hwKeel: 1.60, deckY: 0.48, keelY: -0.92 },
      { x: -3.20, hwDeck: 2.34, hwChine: 2.38, hwKeel: 1.78, deckY: 0.48, keelY: -0.94 },
      { x: 3.90, hwDeck: 2.34, hwChine: 2.38, hwKeel: 1.78, deckY: 0.48, keelY: -0.94 },
      { x: 5.45, hwDeck: 1.94, hwChine: 2.04, hwKeel: 1.32, deckY: 0.56, keelY: -0.88 },
      { x: 6.58, hwDeck: 1.12, hwChine: 1.18, hwKeel: 0.64, deckY: 0.68, keelY: -0.74 },
      { x: 7.36, hwDeck: 0.28, hwChine: 0.34, hwKeel: 0.16, deckY: 0.78, keelY: -0.54 },
    ]
  }
  if (profileKey === 'coaster') {
    return [
      { x: -6.10, hwDeck: 1.44, hwChine: 1.50, hwKeel: 0.88, deckY: 0.54, keelY: -0.70 },
      { x: -4.95, hwDeck: 1.94, hwChine: 2.02, hwKeel: 1.24, deckY: 0.45, keelY: -0.80 },
      { x: -3.40, hwDeck: 2.18, hwChine: 2.20, hwKeel: 1.38, deckY: 0.44, keelY: -0.84 },
      { x: 4.15, hwDeck: 2.14, hwChine: 2.16, hwKeel: 1.34, deckY: 0.46, keelY: -0.84 },
      { x: 5.28, hwDeck: 1.56, hwChine: 1.60, hwKeel: 0.84, deckY: 0.64, keelY: -0.74 },
      { x: 6.38, hwDeck: 0.72, hwChine: 0.72, hwKeel: 0.30, deckY: 0.82, keelY: -0.56 },
      { x: 7.22, hwDeck: 0.03, hwChine: 0.025, hwKeel: 0.015, deckY: 0.96, keelY: -0.36 },
    ]
  }
  // Long sharp-prow container ship
  return [
    { x: -6.38, hwDeck: 1.52, hwChine: 1.58, hwKeel: 0.92, deckY: 0.56, keelY: -0.72 },
    { x: -5.30, hwDeck: 2.10, hwChine: 2.16, hwKeel: 1.36, deckY: 0.44, keelY: -0.84 },
    { x: -3.70, hwDeck: 2.34, hwChine: 2.36, hwKeel: 1.52, deckY: 0.42, keelY: -0.88 },
    { x: 4.55, hwDeck: 2.30, hwChine: 2.32, hwKeel: 1.48, deckY: 0.44, keelY: -0.88 },
    { x: 5.72, hwDeck: 1.68, hwChine: 1.70, hwKeel: 0.92, deckY: 0.60, keelY: -0.78 },
    { x: 6.82, hwDeck: 0.76, hwChine: 0.76, hwKeel: 0.34, deckY: 0.76, keelY: -0.62 },
    { x: 7.82, hwDeck: 0.025, hwChine: 0.02, hwKeel: 0.01, deckY: 0.92, keelY: -0.40 },
  ]
}

// ---------------------------------------------------------------------------
// Module-level shared 3D geometry & material caches (built ONCE per template)
// ---------------------------------------------------------------------------
let SHARED_PRIMS = null
function getSharedPrimitives() {
  if (SHARED_PRIMS) return SHARED_PRIMS

  const bulbGeo = new THREE.SphereGeometry(0.32, 14, 10)
  bulbGeo.scale(2.15, 0.72, 0.68)

  SHARED_PRIMS = {
    unitBoxGeo: new THREE.BoxGeometry(1, 1, 1),
    unitCylGeo: new THREE.CylinderGeometry(1, 1, 1, 8),
    taperCylGeo: new THREE.CylinderGeometry(0.62, 1, 1, 8),
    railCylGeo: new THREE.CylinderGeometry(0.016, 0.016, 1, 6),
    funnelOuterGeo: new THREE.CylinderGeometry(0.28, 0.40, 0.92, 12),
    funnelBandGeo: new THREE.CylinderGeometry(0.31, 0.35, 0.22, 12),
    funnelInnerGeo: new THREE.CylinderGeometry(0.22, 0.26, 0.16, 12),
    anchorPocketGeo: new THREE.BoxGeometry(0.28, 0.22, 0.06),
    anchorShankGeo: new THREE.BoxGeometry(0.055, 0.34, 0.055),
    anchorFlukeGeo: new THREE.BoxGeometry(0.28, 0.13, 0.075),
    windowPlaneGeo: new THREE.PlaneGeometry(1, 1),
    decalPlaneGeo: new THREE.PlaneGeometry(3.8, 0.42),
    bulbGeo,

    litWindowMat: new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: '#fde68a',
      emissiveIntensity: 0.75,
      roughness: 0.14,
      metalness: 0.72,
    }),
    cabinWindowMat: new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: '#7dd3fc',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.55,
    }),
    bridgeWhiteMat: new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.46,
      metalness: 0.12,
      flatShading: true,
    }),
    railMat: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.36,
      metalness: 0.62,
    }),
    anchorMat: new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.48,
      metalness: 0.72,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.56,
      metalness: 0.42,
      flatShading: true,
    }),
    bulwarkMat: new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.55,
      metalness: 0.28,
      flatShading: true,
    }),
    mastMat: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.42,
      metalness: 0.45,
      flatShading: true,
    }),
    pipeMat: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.32,
      metalness: 0.62,
    }),
    headerPipeMat: new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.34,
      metalness: 0.6,
    }),
    valveRedMat: new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.42,
      metalness: 0.25,
    }),
    fenderMat: new THREE.MeshStandardMaterial({
      color: '#18181b',
      roughness: 0.88,
      metalness: 0.05,
      flatShading: true,
    }),
    sootMat: new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.85,
      metalness: 0.15,
    }),
  }

  return SHARED_PRIMS
}

const TEMPLATE_ASSET_CACHE = new Map()

function getTemplateAssets(profile) {
  const key = profile.key
  if (TEMPLATE_ASSET_CACHE.has(key)) {
    return TEMPLATE_ASSET_CACHE.get(key)
  }

  const stations = getStationsForProfile(key)
  const hullParts = buildLoftedHullParts(stations, key === 'tanker')

  const mats = {
    upperMat: new THREE.MeshStandardMaterial({
      color: profile.upperColor,
      roughness: 0.32, // Slightly glossy painted steel topsides
      metalness: 0.28,
      flatShading: true,
    }),
    trimMat: new THREE.MeshStandardMaterial({
      color: profile.trimColor,
      roughness: 0.26,
      metalness: 0.22,
      flatShading: true,
    }),
    lowerMat: new THREE.MeshStandardMaterial({
      color: profile.lowerColor,
      roughness: 0.62,
      metalness: 0.14,
      flatShading: true,
    }),
    deckMat: new THREE.MeshStandardMaterial({
      color: profile.deckColor,
      roughness: 0.90, // Matte non-slip steel deck
      metalness: 0.06,
      flatShading: true,
    }),
    bridgeMat: new THREE.MeshStandardMaterial({
      color: profile.bridgeColor,
      roughness: 0.50,
      metalness: 0.12,
      flatShading: true,
    }),
    accentMat: new THREE.MeshStandardMaterial({
      color: profile.accentColor,
      roughness: 0.36,
      metalness: 0.30,
      flatShading: true,
    }),
  }

  const bundle = { ...hullParts, mats }
  TEMPLATE_ASSET_CACHE.set(key, bundle)
  return bundle
}

// Cached canvas-texture registration lettering per vessel (bounded LRU)
const HULL_DECAL_CACHE = new Map()

function getHullDecalMaterial(vesselName, mmsi, accentHex) {
  const label = `${(vesselName || 'COASTFLOW').toString().toUpperCase().slice(0, 22)}`
  const regCode = `IMO ${String(mmsi || '419000000').slice(-7)}`
  const cacheKey = `${label}|${regCode}|${accentHex}`

  if (HULL_DECAL_CACHE.has(cacheKey)) {
    return HULL_DECAL_CACHE.get(cacheKey)
  }

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 72
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(241, 245, 249, 0.92)'
    ctx.font = '700 26px Inter, system-ui, sans-serif'
    ctx.fillText(label, 14, 24, canvas.width - 28)
    ctx.fillStyle = accentHex || '#38bdf8'
    ctx.font = '600 18px "JetBrains Mono", monospace'
    ctx.fillText(regCode, 14, 52, canvas.width - 28)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 4
  texture.needsUpdate = true

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    roughness: 0.38,
    metalness: 0.1,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })

  if (HULL_DECAL_CACHE.size >= 24) {
    const oldestKey = HULL_DECAL_CACHE.keys().next().value
    const oldest = HULL_DECAL_CACHE.get(oldestKey)
    HULL_DECAL_CACHE.delete(oldestKey)
    oldest?.material?.dispose()
    oldest?.texture?.dispose()
  }

  const entry = { texture, material }
  HULL_DECAL_CACHE.set(cacheKey, entry)
  return entry
}

// Singleton sky & water shader assets (compiled once for whole session)
let SKY_OCEAN_CACHE = null
function getSkyAndOceanAssets() {
  if (SKY_OCEAN_CACHE) return SKY_OCEAN_CACHE

  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#071324') },
      uMidSky: { value: new THREE.Color('#132c4c') },
      uHorizon: { value: new THREE.Color('#234970') },
      uNadir: { value: new THREE.Color('#06111e') },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uNadir;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, max(h, 0.0)));
        sky = mix(sky, uZenith, smoothstep(0.22, 0.85, max(h, 0.0)));
        vec3 col = mix(uNadir, sky, smoothstep(-0.08, 0.04, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })

  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#081b30') },
      uShallowColor: { value: new THREE.Color('#0f3050') },
      uReflectColor: { value: new THREE.Color('#4d88b8') },
      uFogColor: { value: new THREE.Color('#234970') },
      uLightDir: { value: new THREE.Vector3(12, 16, 11).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uReflectColor;
      uniform vec3 uFogColor;
      uniform vec3 uLightDir;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 1.45 + uTime * 1.15 + p.y * 0.65);
        float w2 = cos(p.y * 1.85 - uTime * 0.95 + p.x * 0.45);
        float w3 = sin((p.x - p.y) * 2.6 + uTime * 1.45);
        vec3 normal = normalize(vec3(
          -(w1 * 0.045 + w3 * 0.03),
          1.0,
          -(w2 * 0.045 - w3 * 0.03)
        ));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);

        vec3 halfVec = normalize(uLightDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 72.0);

        float hullDist = length(vec2(p.x * 0.65, p.y));
        vec3 base = mix(uShallowColor, uDeepColor, smoothstep(2.0, 18.0, hullDist));
        vec3 water = mix(base, uReflectColor, clamp(fresnel * 0.62, 0.0, 0.62));
        water += vec3(0.72, 0.86, 0.98) * spec * 0.45;

        float distFade = smoothstep(24.0, 62.0, length(p));
        water = mix(water, uFogColor, distFade);

        gl_FragColor = vec4(water, 1.0);
      }
    `,
  })

  SKY_OCEAN_CACHE = {
    skyGeo: new THREE.SphereGeometry(82, 24, 16),
    skyMaterial,
    waterGeo: new THREE.CircleGeometry(68, 48),
    waterMaterial,
    shadowGeo: new THREE.CircleGeometry(18, 32),
    shadowMat: new THREE.ShadowMaterial({ transparent: true, opacity: 0.34 }),
  }
  return SKY_OCEAN_CACHE
}

function DeckRailingSpan({ startX, endX, y, z, posts = 7, prims }) {
  const length = Math.abs(endX - startX)
  const midX = (startX + endX) / 2
  const postPositions = useMemo(() => {
    const arr = []
    for (let i = 0; i < posts; i += 1) {
      arr.push(startX + (i / Math.max(1, posts - 1)) * (endX - startX))
    }
    return arr
  }, [startX, endX, posts])

  return (
    <group>
      {/* Top & mid safety rails */}
      <mesh
        geometry={prims.railCylGeo}
        material={prims.railMat}
        position={[midX, y + 0.17, z]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[1, length, 1]}
      />
      <mesh
        geometry={prims.railCylGeo}
        material={prims.railMat}
        position={[midX, y + 0.09, z]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[1, length, 1]}
      />
      {postPositions.map((px, idx) => (
        <mesh
          key={idx}
          geometry={prims.railCylGeo}
          material={prims.railMat}
          position={[px, y + 0.085, z]}
          scale={[0.85, 0.17, 0.85]}
        />
      ))}
    </group>
  )
}

function BowAnchors({ x, y, z, yaw, prims }) {
  return (
    <group>
      {[1, -1].map((side) => (
        <group
          key={side}
          position={[x, y, side * z]}
          rotation={[0, side * -yaw, 0]}
        >
          {/* Hawsepipe anchor pocket */}
          <mesh geometry={prims.anchorPocketGeo} material={prims.darkMetalMat} />
          {/* Stockless anchor shank + heavy flukes */}
          <mesh
            geometry={prims.anchorShankGeo}
            material={prims.anchorMat}
            position={[0, -0.10, 0.04]}
          />
          <mesh
            geometry={prims.anchorFlukeGeo}
            material={prims.anchorMat}
            position={[0, -0.24, 0.05]}
          />
        </group>
      ))}
    </group>
  )
}

function AftBridgeSuperstructure({ position, tiers = 3, assets, accentMat, prims }) {
  const width = 3.45
  const depthX = 1.55
  const bodyH = tiers * 0.46

  return (
    <group position={position}>
      {/* Main white-slate accommodation tiers */}
      <mesh
        geometry={prims.unitBoxGeo}
        material={assets.mats.bridgeMat}
        position={[0, bodyH / 2, 0]}
        scale={[depthX, bodyH, width]}
        castShadow
        receiveShadow
      />

      {/* Emissive cabin window strips across accommodation tiers */}
      {Array.from({ length: Math.max(1, tiers - 1) }).map((_, idx) => {
        const wy = 0.36 + idx * 0.44
        return (
          <mesh
            key={idx}
            geometry={prims.windowPlaneGeo}
            material={prims.cabinWindowMat}
            position={[depthX / 2 + 0.012, wy, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[width * 0.82, 0.10, 1]}
          />
        )
      })}

      {/* Navigation bridge wing overhang */}
      <mesh
        geometry={prims.unitBoxGeo}
        material={prims.bridgeWhiteMat}
        position={[0.14, bodyH + 0.22, 0]}
        scale={[depthX * 0.84, 0.44, width + 0.56]}
        castShadow
        receiveShadow
      />

      {/* Emissive lit bridge observation window strips (fore, port wing, starboard wing) */}
      <mesh
        geometry={prims.windowPlaneGeo}
        material={prims.litWindowMat}
        position={[0.14 + (depthX * 0.84) / 2 + 0.012, bodyH + 0.24, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[width + 0.42, 0.16, 1]}
      />
      <mesh
        geometry={prims.windowPlaneGeo}
        material={prims.litWindowMat}
        position={[0.14, bodyH + 0.24, (width + 0.56) / 2 + 0.012]}
        scale={[depthX * 0.72, 0.15, 1]}
      />
      <mesh
        geometry={prims.windowPlaneGeo}
        material={prims.litWindowMat}
        position={[0.14, bodyH + 0.24, -((width + 0.56) / 2 + 0.012)]}
        rotation={[0, Math.PI, 0]}
        scale={[depthX * 0.72, 0.15, 1]}
      />

      {/* Aerodynamic tapered funnel / smokestack + livery band + dark exhaust cowl */}
      <group position={[-depthX * 0.36, bodyH + 0.38, 0]} rotation={[0, 0, 0.12]}>
        <mesh geometry={prims.funnelOuterGeo} material={assets.mats.upperMat} castShadow />
        <mesh geometry={prims.funnelBandGeo} material={accentMat} position={[0, 0.14, 0]} />
        <mesh geometry={prims.funnelInnerGeo} material={prims.sootMat} position={[0, 0.46, 0]} />
      </group>

      {/* Roof radar mast & X-band scanner bar */}
      <mesh
        geometry={prims.taperCylGeo}
        material={prims.mastMat}
        position={[0.10, bodyH + 0.86, 0]}
        scale={[0.06, 0.92, 0.06]}
        castShadow
      />
      <mesh
        geometry={prims.unitBoxGeo}
        material={accentMat}
        position={[0.10, bodyH + 1.24, 0]}
        scale={[0.14, 0.055, 0.72]}
      />
    </group>
  )
}

export function ShipHullModel({ profile, dimensions, vesselName, vesselMmsi }) {
  const prims = getSharedPrimitives()
  const assets = getTemplateAssets(profile)
  const decal = useMemo(
    () => getHullDecalMaterial(vesselName || profile.label, vesselMmsi, profile.accentColor),
    [vesselName, vesselMmsi, profile.label, profile.accentColor],
  )

  const bays = dimensions?.bays || 6
  const rows = dimensions?.rows || 4
  const { centerX, deckY, bayStep, rowStep } = profile.grid
  const cargoSpanX = bays * bayStep + 0.32
  const cargoSpanZ = rows * rowStep + 0.30

  // Placement parameters per template for flush hull lettering, railings, & bow anchors
  const detailLayout =
    profile.key === 'tug'
      ? {
          decalX: -1.45,
          decalY: 0.22,
          decalZ: 1.84,
          decalScale: 0.62,
          anchor: { x: 3.55, y: 0.44, z: 1.38, yaw: 0.56 },
          railStart: -4.45,
          railEnd: 0.65,
          railZ: 1.66,
          railY: 0.44,
          railPosts: 5,
        }
      : profile.key === 'tanker'
        ? {
            decalX: 0.25,
            decalY: 0.26,
            decalZ: 2.47,
            decalScale: 1.0,
            anchor: { x: 5.95, y: 0.44, z: 1.56, yaw: 0.66 },
            railStart: -5.95,
            railEnd: 3.85,
            railZ: 2.26,
            railY: 0.48,
            railPosts: 10,
          }
        : profile.key === 'coaster'
          ? {
              decalX: 0.3,
              decalY: 0.23,
              decalZ: 2.21,
              decalScale: 0.92,
              anchor: { x: 5.82, y: 0.46, z: 1.18, yaw: 0.68 },
              railStart: -5.85,
              railEnd: 4.10,
              railZ: 2.08,
              railY: 0.45,
              railPosts: 10,
            }
          : {
              decalX: 0.4,
              decalY: 0.23,
              decalZ: 2.35,
              decalScale: 1.0,
              anchor: { x: 6.26, y: 0.44, z: 1.24, yaw: 0.70 },
              railStart: -6.10,
              railEnd: 4.50,
              railZ: 2.24,
              railY: 0.43,
              railPosts: 11,
            }

  return (
    <group dispose={null}>
      {/* Lofted hull bands with glossy upper hull, crisp boot-top trim, & lower anti-fouling coat */}
      <mesh geometry={assets.upperGeo} material={assets.mats.upperMat} castShadow receiveShadow />
      <mesh geometry={assets.trimGeo} material={assets.mats.trimMat} receiveShadow />
      <mesh geometry={assets.lowerGeo} material={assets.mats.lowerMat} castShadow receiveShadow />

      {/* Bulbous bow underwater forefoot on deep-sea ships */}
      {profile.key !== 'tug' && (
        <mesh
          geometry={prims.bulbGeo}
          material={assets.mats.lowerMat}
          position={[profile.key === 'tanker' ? 7.12 : profile.key === 'coaster' ? 6.95 : 7.48, -0.32, 0]}
          castShadow
        />
      )}

      {/* Matte nonslip main deck apron */}
      <mesh
        geometry={prims.unitBoxGeo}
        material={assets.mats.deckMat}
        position={[centerX, deckY - 0.015, 0]}
        scale={[cargoSpanX, 0.04, cargoSpanZ]}
        receiveShadow
      />

      {/* Lightweight Canvas-Texture Hull Registration Lettering (Starboard +Z & Port -Z) */}
      <mesh
        geometry={prims.decalPlaneGeo}
        material={decal.material}
        position={[detailLayout.decalX, detailLayout.decalY, detailLayout.decalZ]}
        scale={[detailLayout.decalScale, detailLayout.decalScale, 1]}
      />
      <mesh
        geometry={prims.decalPlaneGeo}
        material={decal.material}
        position={[detailLayout.decalX, detailLayout.decalY, -detailLayout.decalZ]}
        rotation={[0, Math.PI, 0]}
        scale={[detailLayout.decalScale, detailLayout.decalScale, 1]}
      />

      {/* Starboard & port gunwale safety railings (thin shared cylinder meshes) */}
      <DeckRailingSpan
        startX={detailLayout.railStart}
        endX={detailLayout.railEnd}
        y={detailLayout.railY}
        z={detailLayout.railZ}
        posts={detailLayout.railPosts}
        prims={prims}
      />
      <DeckRailingSpan
        startX={detailLayout.railStart}
        endX={detailLayout.railEnd}
        y={detailLayout.railY}
        z={-detailLayout.railZ}
        posts={detailLayout.railPosts}
        prims={prims}
      />

      {/* Port & starboard stockless bow anchors */}
      <BowAnchors {...detailLayout.anchor} prims={prims} />

      {/* Template-specific deck superstructures & equipment */}
      {profile.key === 'container' && (
        <>
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.bulwarkMat}
            position={[centerX, deckY + 0.07, -(cargoSpanZ / 2 + 0.14)]}
            scale={[cargoSpanX + 0.2, 0.18, 0.14]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.bulwarkMat}
            position={[centerX, deckY + 0.07, cargoSpanZ / 2 + 0.14]}
            scale={[cargoSpanX + 0.2, 0.18, 0.14]}
            castShadow
            receiveShadow
          />
          {/* Breakwater V-shield ahead of Bay 1 */}
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.darkMetalMat}
            position={[5.42, 0.72, 0]}
            scale={[0.18, 0.44, 3.05]}
            castShadow
            receiveShadow
          />
          {/* Bow foremast */}
          <mesh
            geometry={prims.taperCylGeo}
            material={prims.mastMat}
            position={[6.48, 1.06, 0]}
            scale={[0.055, 0.98, 0.055]}
            castShadow
          />
          <AftBridgeSuperstructure
            position={[-4.85, 0.43, 0]}
            tiers={4}
            assets={assets}
            accentMat={assets.mats.accentMat}
            prims={prims}
          />
        </>
      )}

      {profile.key === 'coaster' && (
        <>
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.bulwarkMat}
            position={[centerX, deckY + 0.06, -(cargoSpanZ / 2 + 0.12)]}
            scale={[cargoSpanX + 0.15, 0.15, 0.12]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.bulwarkMat}
            position={[centerX, deckY + 0.06, cargoSpanZ / 2 + 0.12]}
            scale={[cargoSpanX + 0.15, 0.15, 0.12]}
            castShadow
            receiveShadow
          />
          {[-1.1, 2.2].map((craneX) => (
            <group key={craneX} position={[craneX, deckY, -(cargoSpanZ / 2 + 0.24)]}>
              <mesh
                geometry={prims.taperCylGeo}
                material={prims.mastMat}
                position={[0, 0.65, 0]}
                scale={[0.16, 1.3, 0.16]}
                castShadow
              />
              <mesh
                geometry={prims.unitBoxGeo}
                material={assets.mats.accentMat}
                position={[0.55, 1.48, 0.12]}
                rotation={[0, 0, -0.45]}
                scale={[1.45, 0.12, 0.12]}
                castShadow
              />
            </group>
          ))}
          <mesh
            geometry={prims.taperCylGeo}
            material={prims.mastMat}
            position={[6.12, 1.02, 0]}
            scale={[0.05, 0.92, 0.05]}
            castShadow
          />
          <AftBridgeSuperstructure
            position={[-4.65, 0.44, 0]}
            tiers={3}
            assets={assets}
            accentMat={assets.mats.accentMat}
            prims={prims}
          />
        </>
      )}

      {profile.key === 'tanker' && (
        <>
          {[-1.82, -1.66, 1.66, 1.82].map((pipeZ, index) => (
            <mesh
              key={index}
              geometry={prims.unitCylGeo}
              material={prims.pipeMat}
              position={[0.65, deckY + 0.09, pipeZ]}
              rotation={[0, 0, Math.PI / 2]}
              scale={[0.055, 8.2, 0.055]}
              castShadow
            />
          ))}
          {[-3.4, 4.7].map((headerX) => (
            <group key={headerX} position={[headerX, deckY + 0.16, 0]}>
              <mesh
                geometry={prims.unitCylGeo}
                material={prims.headerPipeMat}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.075, 3.85, 0.075]}
                castShadow
              />
              {[-1.72, 1.72].map((vz) => (
                <mesh
                  key={vz}
                  geometry={prims.unitCylGeo}
                  material={prims.valveRedMat}
                  position={[0, 0.11, vz]}
                  scale={[0.11, 0.06, 0.11]}
                  castShadow
                />
              ))}
            </group>
          ))}
          <mesh
            geometry={prims.taperCylGeo}
            material={prims.mastMat}
            position={[6.05, 1.02, 0]}
            scale={[0.06, 0.98, 0.06]}
            castShadow
          />
          <AftBridgeSuperstructure
            position={[-4.75, 0.47, 0]}
            tiers={3}
            assets={assets}
            accentMat={prims.valveRedMat}
            prims={prims}
          />
        </>
      )}

      {profile.key === 'tug' && (
        <>
          <group position={[2.05, 0.56, 0]}>
            {/* Lower deckhouse */}
            <mesh
              geometry={prims.unitBoxGeo}
              material={assets.mats.bridgeMat}
              position={[0, 0.58, 0]}
              scale={[1.85, 1.16, 2.25]}
              castShadow
              receiveShadow
            />
            {/* Elevated wheelhouse */}
            <mesh
              geometry={prims.unitBoxGeo}
              material={prims.bridgeWhiteMat}
              position={[0.12, 1.48, 0]}
              scale={[1.38, 0.72, 1.98]}
              castShadow
              receiveShadow
            />
            {/* Emissive 360-degree lit bridge observation windows */}
            <mesh
              geometry={prims.windowPlaneGeo}
              material={prims.litWindowMat}
              position={[0.12 + 1.38 / 2 + 0.012, 1.52, 0]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[1.82, 0.25, 1]}
            />
            <mesh
              geometry={prims.windowPlaneGeo}
              material={prims.litWindowMat}
              position={[0.12, 1.52, 1.98 / 2 + 0.012]}
              scale={[1.18, 0.24, 1]}
            />
            <mesh
              geometry={prims.windowPlaneGeo}
              material={prims.litWindowMat}
              position={[0.12, 1.52, -(1.98 / 2 + 0.012)]}
              rotation={[0, Math.PI, 0]}
              scale={[1.18, 0.24, 1]}
            />

            {/* Twin funnel smokestacks */}
            {[-0.65, 0.65].map((zOff) => (
              <group key={zOff} position={[-0.82, 1.28, zOff]} rotation={[0, 0, 0.08]}>
                <mesh geometry={prims.funnelOuterGeo} material={prims.sootMat} scale={[0.42, 1.12, 0.42]} castShadow />
                <mesh
                  geometry={prims.funnelBandGeo}
                  material={assets.mats.accentMat}
                  position={[0, 0.20, 0]}
                  scale={[0.44, 0.9, 0.44]}
                />
              </group>
            ))}

            {/* Radar mast & scanner */}
            <mesh
              geometry={prims.taperCylGeo}
              material={prims.mastMat}
              position={[0.10, 2.34, 0]}
              scale={[0.065, 1.05, 0.065]}
              castShadow
            />
            <mesh
              geometry={prims.unitBoxGeo}
              material={assets.mats.accentMat}
              position={[0.10, 2.75, 0]}
              scale={[0.16, 0.06, 0.72]}
            />
          </group>

          {/* Heavy bow rubber push fender & side fendering */}
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.fenderMat}
            position={[4.66, 0.56, 0]}
            scale={[0.62, 0.44, 1.08]}
            castShadow
          />
          {[-1.76, 1.76].map((fz) => (
            <mesh
              key={fz}
              geometry={prims.unitBoxGeo}
              material={prims.fenderMat}
              position={[-1.1, 0.22, fz]}
              scale={[5.4, 0.18, 0.14]}
              castShadow
            />
          ))}

          {/* Aft towing winch */}
          <mesh
            geometry={prims.unitBoxGeo}
            material={prims.darkMetalMat}
            position={[-3.95, deckY + 0.24, 0]}
            scale={[0.38, 0.44, 0.92]}
            castShadow
          />
        </>
      )}
    </group>
  )
}

export function SkyAndOcean({ profileKey }) {
  const waterMatRef = useRef(null)
  const sceneAssets = getSkyAndOceanAssets()

  useFrame((state) => {
    if (waterMatRef.current) {
      waterMatRef.current.uniforms.uTime.value = state.clock.elapsedTime
    }
  })

  const shadowScale = profileKey === 'tug' ? 0.78 : 1

  return (
    <group dispose={null}>
      <mesh geometry={sceneAssets.skyGeo} material={sceneAssets.skyMaterial} />

      <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={sceneAssets.waterGeo}>
        <primitive object={sceneAssets.waterMaterial} ref={waterMatRef} attach="material" dispose={null} />
      </mesh>

      <mesh
        position={[0.3, -0.132, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowScale, shadowScale, 1]}
        geometry={sceneAssets.shadowGeo}
        material={sceneAssets.shadowMat}
        receiveShadow
      />
    </group>
  )
}
