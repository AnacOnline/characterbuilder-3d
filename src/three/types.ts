import type {
  CameraView,
  MoveDirection,
  SceneMood,
  StudioConfig,
  StudioTelemetry,
} from '../types'

/**
 * Lighting, backdrop and floor preset for one stage mood.
 * Colours are tuned so skin tones stay readable in every mood.
 */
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
  /** Initial studio configuration. */
  config: StudioConfig
  /** Initial camera station. @default 'three-quarter' */
  cameraView?: CameraView
  /** Called once the models are ready and the first complete frame was rendered. */
  onReady?: () => void
  /** Called when WebGL cannot start or loses its context, or a model fails to load. */
  onError?: (message: string) => void
  /** Called when a base model starts / finishes loading and being processed. */
  onLoadingChange?: (loading: boolean) => void
  /** Live position / heading readout (throttled while moving or turning). */
  onTelemetry?: (telemetry: StudioTelemetry) => void
  /** Q / E key presses ask the React layer to step the configured heading. */
  onRotateStep?: (deltaDegrees: number) => void
  /**
   * Keyboard movement, D-pad holds, nudges, return-to-centre and Q / E take
   * manual control back: the React layer pauses the scripted dynamics mode.
   */
  onDynamicsInterrupt?: () => void
}

/** Imperative facade over the Three.js model studio. */
export interface CharacterEngine {
  /** Apply a new complete configuration (only changed features are updated). */
  setConfig: (config: StudioConfig) => void
  /** Fly the camera to one of the preset stations (`immediate` cuts instantly). */
  setCameraView: (view: CameraView, options?: { immediate?: boolean }) => void
  /** Return the current frame as a PNG data URL (renders synchronously first). */
  captureImage: () => string | null
  /** Hold or release a camera-relative direction on the circular plane. */
  setMoveDirection: (direction: MoveDirection, pressed: boolean) => void
  /** Move a short fixed step in a direction (keyboard activation of the D-pad). */
  nudge: (direction: MoveDirection, distance?: number) => void
  /** Glide the character back to the centre of the disc. */
  resetPosition: () => void
  /** Release GPU resources, observers, listeners and DOM nodes. */
  dispose: () => void
}
