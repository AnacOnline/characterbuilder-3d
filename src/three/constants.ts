import type { CameraView } from '../types'
import {
  DEFAULT_CAMERA_VIEW,
  DISC_RADIUS,
  DYNAMICS_MOTION,
  DYNAMICS_TEMPO_RANGE,
  MODEL_HEIGHT,
  MOVE_RADIUS,
  NUDGE_DISTANCE,
  ROTATE_STEP_DEGREES,
  STAGE_HEIGHT,
} from '../data/simulation'

export {
  DEFAULT_CAMERA_VIEW,
  DISC_RADIUS,
  DYNAMICS_MOTION,
  DYNAMICS_TEMPO_RANGE,
  MODEL_HEIGHT,
  MOVE_RADIUS,
  NUDGE_DISTANCE,
  ROTATE_STEP_DEGREES,
  STAGE_HEIGHT,
}

/** Vertical position of the stage surface (character feet rest here). */
export const FLOOR_Y = 0

/** Point the orbit controls look at (roughly the character's chest). */
export const CAMERA_TARGET: readonly [number, number, number] = [0, 0.95, 0]

export const CAMERA_FOV = 30
export const CAMERA_NEAR = 0.1
export const CAMERA_FAR = 80

export const CAMERA_LIMITS = {
  minDistance: 2.6,
  maxDistance: 24,
  minPolarAngle: 0.35,
  maxPolarAngle: 1.5,
} as const

export const CAMERA_TRANSITION_MS = 700

/**
 * Viewports narrower than this aspect ratio pull the camera back so the whole
 * circular platform stays in frame (up to `CAMERA_FIT_MAX` times the distance).
 */
export const CAMERA_FIT_ASPECT = 0.84
export const CAMERA_FIT_MAX = 2.2

export interface CameraViewPreset {
  position: readonly [number, number, number]
  target: readonly [number, number, number]
}

/** Orbit camera stations framing the circular plane and the character. */
export const CAMERA_VIEWS: Record<CameraView, CameraViewPreset> = {
  front: { position: [0, 3.0, 9.8], target: CAMERA_TARGET },
  'three-quarter': { position: [4.4, 3.3, 8.6], target: CAMERA_TARGET },
  side: { position: [9.6, 3.0, 0.8], target: CAMERA_TARGET },
  back: { position: [0, 3.1, -9.8], target: CAMERA_TARGET },
}

/** Max device pixel ratio used for the WebGL canvas (keeps mobile GPUs happy). */
export const MAX_PIXEL_RATIO = 2

/** Turntable spin speed in radians per second (~11.4 s per revolution). */
export const AUTO_ROTATE_SPEED = 0.55

/** Exponential easing rates (1/s) used by the plane movement simulation. */
export const MOVE_EASE_RATE = 12
export const HOME_EASE_RATE = 10
export const NUDGE_EASE_RATE = 11

/** How quickly auto-rotation settles back to the set heading when switched off. */
export const ROTATE_SETTLE_RATE = 9

/**
 * Dynamics tuning (scripted motions). Distances/speeds live in Three-free
 * `data/simulation.ts`; these rates shape how poses and headings ease.
 */
/** Exponential rate (1/s) for heading steering while walking, running or orbiting. */
export const DYNAMICS_HEADING_EASE_RATE = 7
/** Exponential rate (1/s) for pose weight blend-in/out between rest and a motion. */
export const DYNAMICS_POSE_BLEND_RATE = 8
/** Fraction of the movement boundary where forward modes start curving along the rim. */
export const DYNAMICS_RIM_STEER_FRACTION = 0.86
/** Outward component (cos of heading − polar angle) still treated as rim-following. */
export const DYNAMICS_RIM_OUTWARD_LIMIT = -0.05
/** Radial correction gain (1/s) pulling a circulating character onto its orbit. */
export const DYNAMICS_ORBIT_RADIAL_GAIN = 1.6
/** Cap on the radial share added to the tangent field, keeps orbiting mostly tangential. */
export const DYNAMICS_ORBIT_RADIAL_LIMIT = 0.9

/** Longest frame delta (s) fed into the simulation, so tab switches never teleport. */
export const MAX_FRAME_DT = 0.05

/** Telemetry callback throttle while moving or turning (ms). */
export const TELEMETRY_INTERVAL_MS = 100

/** Scene constants for the material palette. */
export const EYE_COLOR = '#3f8f6b'
export const WIREFRAME_COLOR = '#c8f250'
