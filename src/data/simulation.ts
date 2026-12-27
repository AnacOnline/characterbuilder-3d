import type { CameraView, DynamicsMode } from '../types'

/**
 * Simulation constants shared by the Three.js engine, the data layer and the
 * React UI. Keeping them free of Three.js imports lets panels quote the exact
 * disc, boundary, step, speed and dynamics values without pulling in the 3D bundle.
 */

/** Radius of the circular platform's top surface (world units). */
export const DISC_RADIUS = 2.05

/** Height (thickness) of the circular platform (world units). */
export const STAGE_HEIGHT = 0.09

/** Maximum distance from the centre the character may travel (world units). */
export const MOVE_RADIUS = 1.4

/** Normalised height of both base models (world units). */
export const MODEL_HEIGHT = 1.82

/** Degrees turned by one Q / E press or panel turn button. */
export const ROTATE_STEP_DEGREES = 15

/** Movement speed slider range and shipped default, in world units per second. */
export const MOVE_SPEED_RANGE = {
  min: 0.6,
  max: 3,
  defaultValue: 1.8,
} as const

/** Fixed distance (world units) a D-pad keyboard nudge glides. */
export const NUDGE_DISTANCE = 0.35

/** Camera station the studio opens on and "Reset studio" returns to. */
export const DEFAULT_CAMERA_VIEW: CameraView = 'three-quarter'

/* -------------------------------------------------------------------------- */
/*  Dynamics tab — procedural motion presets                                  */
/* -------------------------------------------------------------------------- */

/** Scripted motion preset identifiers in display order (also the tab card order). */
export const DYNAMICS_MODES: readonly DynamicsMode[] = [
  'idle',
  'walk',
  'run',
  'turn',
  'circulate',
]

/** Tempo slider range and shipped default (multiplies speed and gait cadence). */
export const DYNAMICS_TEMPO_RANGE = {
  min: 0.5,
  max: 1.5,
  defaultValue: 1,
} as const

export interface DynamicsMotionPreset {
  /** Ground speed in world units per second at tempo 1 (0 for turn in place). */
  speed: number
  /** Stride cycles per second at tempo 1 (one cycle = two steps). */
  cadence: number
  /** In-place turn rate in degrees per second at tempo 1 (turn only). */
  turnRate?: number
  /** Orbit radius around the disc centre in world units (circulate only). */
  radius?: number
}

/**
 * Tuning shared by the engine and the Dynamics tab. `tempo` multiplies speed,
 * cadence and turn rate together, so the gait always matches the distance covered.
 */
export const DYNAMICS_MOTION: Record<Exclude<DynamicsMode, 'idle'>, DynamicsMotionPreset> = {
  walk: { speed: 0.85, cadence: 1.55 },
  run: { speed: 2.2, cadence: 2.6 },
  turn: { speed: 0, cadence: 1.35, turnRate: 75 },
  circulate: { speed: 1.1, cadence: 1.8, radius: 0.95 },
}
