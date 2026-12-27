import type { StudioConfig } from '../types'
import { cloneDeep } from '../utils'
import { DYNAMICS_TEMPO_RANGE, MOVE_SPEED_RANGE } from './simulation'

/** The studio state shown on first load and restored by "Reset". */
export const DEFAULT_CONFIG: Readonly<StudioConfig> = {
  model: 'female',
  skinTone: '#e0a97f',
  showMesh: true,
  showLowPoly: false,
  lowPolyLevel: 'medium',
  rotation: 0,
  autoRotate: false,
  moveSpeed: MOVE_SPEED_RANGE.defaultValue,
  dynamics: {
    mode: 'idle',
    tempo: DYNAMICS_TEMPO_RANGE.defaultValue,
  },
  scene: {
    mood: 'studio',
    guides: true,
  },
}

/** Fresh deep copy of the default studio configuration. */
export function createDefaultConfig(): StudioConfig {
  return cloneDeep(DEFAULT_CONFIG) as StudioConfig
}
