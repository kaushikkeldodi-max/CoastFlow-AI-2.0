export const HULL_PROFILES = {
  container: {
    key: 'container',
    label: 'Container Vessel',
    upperColor: '#243b55', // muted navy slate
    lowerColor: '#7c2d12', // muted maritime rust-oxide
    trimColor: '#e2e8f0', // waterline boot-top stripe
    deckColor: '#334155',
    bridgeColor: '#cbd5e1',
    accentColor: '#38bdf8',
    grid: {
      centerX: 0.9,
      deckY: 0.44,
      slotL: 1.22,
      slotH: 0.68,
      slotD: 0.78,
      bayStep: 1.36,
      rowStep: 0.88,
      tierStep: 0.72,
    },
    cameraPos: [10.8, 7.2, 11.4],
    cameraTarget: [0.4, 1.1, 0],
  },
  coaster: {
    key: 'coaster',
    label: 'Coastal Feeder',
    upperColor: '#134e4a', // muted deep marine teal
    lowerColor: '#1e293b', // dark charcoal steel
    trimColor: '#bae6fd',
    deckColor: '#364559',
    bridgeColor: '#dde5ee',
    accentColor: '#2dd4bf',
    grid: {
      centerX: 0.85,
      deckY: 0.46,
      slotL: 1.16,
      slotH: 0.64,
      slotD: 0.74,
      bayStep: 1.30,
      rowStep: 0.84,
      tierStep: 0.68,
    },
    cameraPos: [10.4, 7.0, 10.8],
    cameraTarget: [0.35, 1.0, 0],
  },
  tanker: {
    key: 'tanker',
    label: 'Product / Oil Tanker',
    upperColor: '#2c3a4b', // muted gunmetal slate
    lowerColor: '#7f1d1d', // deep burgundy-oxide
    trimColor: '#cbd5e1',
    deckColor: '#2b3848',
    bridgeColor: '#d1d9e2',
    accentColor: '#94a3b8',
    grid: {
      centerX: 0.65,
      deckY: 0.50,
      slotL: 1.06,
      slotH: 0.54,
      slotD: 0.66,
      bayStep: 1.22,
      rowStep: 0.76,
      tierStep: 0.58,
    },
    cameraPos: [10.5, 6.8, 11.0],
    cameraTarget: [0.3, 0.9, 0],
  },
  tug: {
    key: 'tug',
    label: 'Harbour Tug',
    upperColor: '#1e3a5f', // harbour deep blue-slate
    lowerColor: '#9a3412', // burnt ochre-oxide
    trimColor: '#f1f5f9',
    deckColor: '#2f3d4c',
    bridgeColor: '#e2e8f0',
    accentColor: '#f59e0b',
    grid: {
      centerX: -1.35,
      deckY: 0.44,
      slotL: 0.58,
      slotH: 0.44,
      slotD: 0.52,
      bayStep: 0.66,
      rowStep: 0.60,
      tierStep: 0.47,
    },
    cameraPos: [8.0, 5.6, 8.4],
    cameraTarget: [-0.2, 1.15, 0],
  },
}

/**
 * Assign a distinct hull template deterministically from vessel type or name.
 */
export function resolveVesselHullProfile(vessel) {
  const text = `${vessel?.vessel_type || ''} ${vessel?.type || ''} ${vessel?.name || ''}`.toUpperCase()
  if (text.includes('TUG') || text.includes('PILOT') || text.includes('WORKBOAT')) {
    return HULL_PROFILES.tug
  }
  if (
    text.startsWith('MT ') ||
    text.includes(' MT ') ||
    text.includes('TANKER') ||
    text.includes('CRUDE') ||
    text.includes('ARABIAN PRIDE') ||
    text.includes('CHEMICAL')
  ) {
    return HULL_PROFILES.tanker
  }
  if (text.includes('SCI ') || text.includes('SAHYADRI') || text.includes('COASTAL') || text.includes('FEEDER')) {
    return HULL_PROFILES.coaster
  }
  return HULL_PROFILES.container
}
