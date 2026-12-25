import type { BufferGeometry, Group, Material, MeshStandardMaterial, Object3D } from 'three'
import type { CameraView, CharacterConfig, Gender, SceneMood } from '../types'

/* -------------------------------------------------------------------------- */
/*  Poses & rig                                                               */
/* -------------------------------------------------------------------------- */

/** Articulated joints driven by poses. */
export type JointName =
  | 'hips'
  | 'spine'
  | 'head'
  | 'shoulderL'
  | 'elbowL'
  | 'wristL'
  | 'shoulderR'
  | 'elbowR'
  | 'wristR'
  | 'legL'
  | 'kneeL'
  | 'ankleL'
  | 'legR'
  | 'kneeR'
  | 'ankleR'

export const JOINT_NAMES: readonly JointName[] = [
  'hips',
  'spine',
  'head',
  'shoulderL',
  'elbowL',
  'wristL',
  'shoulderR',
  'elbowR',
  'wristR',
  'legL',
  'kneeL',
  'ankleL',
  'legR',
  'kneeR',
  'ankleR',
]

/** Euler XYZ rotation in radians: `[pitch (x), yaw (y), roll (z)]`. */
export type EulerTuple = [number, number, number]

export interface PoseDefinition {
  /** Degrees per joint (converted to radians by the pose library). */
  rotations: Partial<Record<JointName, EulerTuple>>
  /** Translation of the whole character root in world units. */
  rootOffset?: EulerTuple
  /** Rotation of the whole character root. */
  rootRotation?: EulerTuple
}

/** Joint objects addressed by the pose animator / procedural motion. */
export type CharacterJoints = Record<JointName, Object3D>

/* -------------------------------------------------------------------------- */
/*  Body metrics                                                              */
/* -------------------------------------------------------------------------- */

/** Fully resolved body measurements (world units, before the height scale is applied). */
export interface BodyMetrics {
  gender: Gender
  /** Vertical root scale driven by the "Height" slider. */
  heightScale: number
  /** Uniform radius factor driven by the "Limbs" slider. */
  limbScale: number

  /* Vertical landmarks */
  ankleY: number
  kneeY: number
  hipJointY: number
  crotchY: number
  waistY: number
  chestY: number
  shoulderY: number
  neckBaseY: number
  headPivotY: number
  headCenterY: number

  /* Torso widths (half extents) */
  shoulderHalfWidth: number
  chestHalfWidth: number
  chestHalfDepth: number
  waistHalfWidth: number
  waistHalfDepth: number
  hipHalfWidth: number
  hipHalfDepth: number
  hipJointX: number

  /* Head & neck */
  neckRadius: number
  headHalfWidth: number
  headHalfDepth: number
  headHeight: number

  /* Limb lengths */
  upperArmLength: number
  forearmLength: number
  thighLength: number
  calfLength: number

  /* Limb radii */
  upperArmTopR: number
  upperArmBottomR: number
  forearmTopR: number
  forearmBottomR: number
  thighTopR: number
  thighBottomR: number
  calfTopR: number
  calfBottomR: number
  handScale: number
  bustSize: number
}

/* -------------------------------------------------------------------------- */
/*  Character instance                                                        */
/* -------------------------------------------------------------------------- */

/** A built character ready to be posed, rebuilt or disposed. */
export interface CharacterInstance {
  root: Group
  joints: CharacterJoints
  meshes: Object3D[]
  /** Dispose every geometry created for this character (materials are shared). */
  dispose: () => void
}

/* -------------------------------------------------------------------------- */
/*  Materials & scene moods                                                   */
/* -------------------------------------------------------------------------- */

/** Shared PBR materials. One set lives for the whole engine session. */
export interface MaterialSet {
  skin: MeshStandardMaterial
  hair: MeshStandardMaterial
  eyeWhite: MeshStandardMaterial
  iris: MeshStandardMaterial
  pupil: MeshStandardMaterial
  hairTie: MeshStandardMaterial
  lips: MeshStandardMaterial
  top: MeshStandardMaterial
  bottom: MeshStandardMaterial
  shoe: MeshStandardMaterial
  sole: MeshStandardMaterial
  dispose: () => void
}

export interface SceneMoodPreset {
  id: SceneMood
  backgroundTop: string
  backgroundMid: string
  backgroundBottom: string
  /** Hex colour of the soft glow behind the character. */
  backgroundGlow: string
  backgroundGlowStrength: number
  fogColor: string
  floorColor: string
  ringColor: string
  ringEmissiveIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  keyColor: string
  keyIntensity: number
  fillColor: string
  fillIntensity: number
  rimColor: string
  rimIntensity: number
  exposure: number
}

/* -------------------------------------------------------------------------- */
/*  Engine public API                                                         */
/* -------------------------------------------------------------------------- */

export interface EngineOptions {
  /** Element that hosts the WebGL canvas (must have a non-zero size). */
  container: HTMLElement
  /** Initial character configuration. */
  config: CharacterConfig
  /** Initial camera station. @default 'three-quarter' */
  cameraView?: CameraView
  /** Called once after the first frame has been rendered. */
  onReady?: () => void
  /** Called when the engine cannot start or loses its WebGL context. */
  onError?: (message: string) => void
}

/** Imperative facade over the Three.js studio. */
export interface CharacterEngine {
  /** Apply a new complete configuration (rebuilds geometry only when needed). */
  setConfig: (config: CharacterConfig) => void
  /** Fly the camera to one of the preset stations. */
  setCameraView: (view: CameraView, options?: { immediate?: boolean }) => void
  /** Return the current frame as a PNG data URL (renders synchronously first). */
  captureImage: () => string | null
  /** Release GPU resources, observers and DOM nodes. */
  dispose: () => void
}

/** Convenience alias used by builders. */
export type NamedMaterial = Material

export type GeometryCollector = {
  add: (geometry: BufferGeometry) => void
}
