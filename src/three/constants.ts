import type { CameraView } from '../types'

/** Vertical position of the stage surface (character feet rest here). */
export const FLOOR_Y = 0

/** Point the orbit controls look at (roughly the character's chest). */
export const CAMERA_TARGET: readonly [number, number, number] = [0, 0.96, 0]

export const CAMERA_FOV = 30
export const CAMERA_NEAR = 0.1
export const CAMERA_FAR = 60

export const CAMERA_LIMITS = {
  minDistance: 2.2,
  maxDistance: 9.5,
  minPolarAngle: 0.42,
  maxPolarAngle: 1.62,
} as const

export const CAMERA_TRANSITION_MS = 700
export const POSE_TRANSITION_SECONDS = 0.5

export interface CameraViewPreset {
  position: readonly [number, number, number]
  target: readonly [number, number, number]
}

/** Orbit camera stations around the character. */
export const CAMERA_VIEWS: Record<CameraView, CameraViewPreset> = {
  front: { position: [0, 1.08, 4.75], target: CAMERA_TARGET },
  'three-quarter': { position: [2.15, 1.36, 4.05], target: CAMERA_TARGET },
  side: { position: [4.65, 1.08, 0.4], target: CAMERA_TARGET },
  back: { position: [0, 1.14, -4.75], target: CAMERA_TARGET },
}

export const DEFAULT_CAMERA_VIEW: CameraView = 'three-quarter'

/** Max device pixel ratio used for the WebGL canvas (keeps mobile GPUs happy). */
export const MAX_PIXEL_RATIO = 2

/** Stage dimensions (world units, character ≈ 1.8 tall). */
export const STAGE_RADIUS = 1.58
export const STAGE_HEIGHT = 0.09
