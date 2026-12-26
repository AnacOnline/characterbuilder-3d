import type { CameraView } from '../types'

/**
 * Simulation constants shared by the Three.js engine, the data layer and the
 * React UI. Keeping them free of Three.js imports lets panels quote the exact
 * disc, boundary, step and speed values without pulling in the 3D bundle.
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
