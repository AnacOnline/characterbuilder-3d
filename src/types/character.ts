/**
 * Shared domain types for the Character Builder 3D model studio.
 * Used by the React UI, the data catalogs and the Three.js engine.
 */

export type ModelId = 'female' | 'male'

/** Predefined decimation steps available for the low-poly proxy. */
export type LowPolyLevel = 'light' | 'medium' | 'heavy'

export type SceneMood = 'studio' | 'dawn' | 'midnight'

export type CameraView = 'front' | 'three-quarter' | 'side' | 'back'

/** Tabs available in the studio's control panel. */
export type BuilderTab = 'mesh' | 'motion' | 'dynamics' | 'scene'

/** Cardinal direction on the circular plane, relative to the camera. */
export type MoveDirection = 'forward' | 'back' | 'left' | 'right'

/** Scripted, procedural motions available in the Dynamics tab. */
export type DynamicsMode = 'idle' | 'walk' | 'run' | 'turn' | 'circulate'

/** Persisted Dynamics tab settings. */
export interface DynamicsSettings {
  /** Active scripted motion. `idle` restores the shipped rest pose. */
  mode: DynamicsMode
  /** Multiplier applied to scripted motion speed and stride cadence (0.5–1.5). */
  tempo: number
}

export interface SceneSettings {
  mood: SceneMood
  /** Concentric guide rings, spokes and the movement boundary on the plane. */
  guides: boolean
}

/** Complete, serialisable description of the simulation studio. */
export interface StudioConfig {
  /** Base GLB model used as the character body. */
  model: ModelId
  /** Hex colour applied to the body materials, e.g. `#e0a97f`. */
  skinTone: string
  /** Show the original source mesh from the GLB file. */
  showMesh: boolean
  /** Show the decimated low-poly proxy. */
  showLowPoly: boolean
  /** Decimation step used for the low-poly proxy. */
  lowPolyLevel: LowPolyLevel
  /** Base yaw of the character in degrees (0–359). */
  rotation: number
  /** Slow continuous spin around the vertical axis. */
  autoRotate: boolean
  /** Movement speed on the plane in world units per second. */
  moveSpeed: number
  /** Scripted procedural motion driving the skeleton (Dynamics tab). */
  dynamics: DynamicsSettings
  scene: SceneSettings
}

/** Live readout reported by the engine while the character moves or turns. */
export interface StudioTelemetry {
  /** X position on the plane (world units). */
  x: number
  /** Z position on the plane (world units). */
  z: number
  /** Effective yaw in degrees, normalised to 0–360. */
  heading: number
  /** True while input, inertia, scripted motion or the return-to-centre glide is active. */
  moving: boolean
  /** Scripted motion currently driving the rig (`idle` when none is active). */
  dynamics: DynamicsMode
  /** Current ground speed on the disc in world units per second. */
  speed: number
  /** Gait cycle phase in whole degrees (0–359); 0 while idle. */
  gait: number
}

/** Labelled colour choice (hex value shared by UI swatches and the 3D materials). */
export interface ColorOption {
  id: string
  name: string
  hex: string
}

/** Generic labelled choice for segmented controls and similar inputs. */
export interface ChoiceOption<T extends string = string> {
  value: T
  label: string
  description?: string
}

/** A labelled mode option with a gradient chip preview (scene moods). */
export interface SceneMoodOption extends ChoiceOption<SceneMood> {
  /** Two-stop gradient used for the UI preview chip. */
  preview: readonly [string, string]
}

/** Triangle / vertex counts of a mesh layer. */
export interface MeshStats {
  triangles: number
  vertices: number
  meshes: number
}

/** Attribution required by the CC-BY-4.0 licence of the base models. */
export interface ModelCredit {
  author: string
  authorUrl: string
  title: string
  sourceUrl: string
  license: string
  licenseUrl: string
}

/** Static description of one base model. */
export interface ModelInfo {
  id: ModelId
  name: string
  tagline: string
  /** Short badge shown on the model card, e.g. "Low-poly · rigged". */
  badge: string
  /** True when the GLB ships with a skeleton (Mixamo rig). */
  rigged: boolean
  stats: {
    source: MeshStats
    lowPoly: Record<LowPolyLevel, MeshStats>
  }
  credit: ModelCredit
}
