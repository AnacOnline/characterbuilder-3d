import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MODEL_IDS, MODEL_INFO } from '../data'
import type {
  CameraView,
  DynamicsMode,
  ModelId,
  MoveDirection,
  SceneMood,
  StudioConfig,
  StudioTelemetry,
} from '../types'
import { clamp, degToRad, radToDeg, roundTo, wrapDegrees } from '../utils'
import { CameraRig } from './camera'
import {
  AUTO_ROTATE_SPEED,
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_LIMITS,
  CAMERA_NEAR,
  DEFAULT_CAMERA_VIEW,
  DYNAMICS_HEADING_EASE_RATE,
  DYNAMICS_MOTION,
  DYNAMICS_ORBIT_RADIAL_GAIN,
  DYNAMICS_ORBIT_RADIAL_LIMIT,
  DYNAMICS_POSE_BLEND_RATE,
  DYNAMICS_RIM_OUTWARD_LIMIT,
  DYNAMICS_RIM_STEER_FRACTION,
  DYNAMICS_TEMPO_RANGE,
  HOME_EASE_RATE,
  MAX_FRAME_DT,
  MAX_PIXEL_RATIO,
  MOVE_EASE_RATE,
  MOVE_RADIUS,
  NUDGE_DISTANCE,
  NUDGE_EASE_RATE,
  ROTATE_SETTLE_RATE,
  ROTATE_STEP_DEGREES,
  TELEMETRY_INTERVAL_MS,
} from './constants'
import type { RigPose } from './models/characterRig'
import { loadModelAsset, type ModelAsset } from './models/modelAssets'
import { ModelView } from './models/modelView'
import { Backdrop } from './scene/backdrop'
import { LightRig } from './scene/lighting'
import { SCENE_MOODS } from './scene/moods'
import { Stage } from './scene/stage'
import type { CharacterEngine, EngineOptions } from './types'

/* -------------------------------------------------------------------------- */
/*  Input maps & helpers                                                      */
/* -------------------------------------------------------------------------- */

/** Physical key (layout independent `event.code`) → movement direction. */
const MOVE_KEYS: Record<string, MoveDirection> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
}

/** Key codes that hold each direction (WASD + arrow keys). */
const DIRECTION_KEYS: Record<MoveDirection, readonly string[]> = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
}

/** Float modulo into [0, 360). */
function wrapAngle(degrees: number): number {
  return ((degrees % 360) + 360) % 360
}

/** Float modulo into [0, 2π). */
function wrapRadians(radians: number): number {
  const turn = Math.PI * 2
  return ((radians % turn) + turn) % turn
}

/** Signed shortest rotation from one angle to another, in degrees (−180, 180]. */
function shortestAngleDelta(fromDegrees: number, toDegrees: number): number {
  let delta = (toDegrees - fromDegrees) % 360
  if (delta > 180) delta -= 360
  if (delta <= -180) delta += 360
  return delta
}

/** True when typing into a control that consumes printable keys. */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type
    return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button'
  }
  return false
}

/** True when a range input will handle arrow keys itself. */
function isRangeInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type === 'range'
}

interface Glide {
  x: number
  z: number
  rate: number
}

/** One simulation step: movement flag, scripted motion and live readouts. */
interface FrameState {
  moving: boolean
  mode: DynamicsMode
  /** Ground speed on the disc (world units per second). */
  speed: number
  /** Stride cycle phase in degrees (0–360). */
  gait: number
}

const NOOP_ENGINE: CharacterEngine = {
  setConfig: () => {},
  setCameraView: () => {},
  captureImage: () => null,
  setMoveDirection: () => {},
  nudge: () => {},
  resetPosition: () => {},
  dispose: () => {},
}

/**
 * Owns the Three.js model studio: renderer, scene, lights, circular stage,
 * OrbitControls, camera choreography, the active GLB ModelView and the
 * plane movement simulation. React creates it through `createCharacterEngine`
 * and never touches Three.js directly.
 */
class CharacterEngineImpl implements CharacterEngine {
  private readonly options: EngineOptions
  private readonly container: HTMLElement
  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly camera: PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly rig: CameraRig
  private readonly backdrop: Backdrop
  private readonly lighting: LightRig
  private readonly stage: Stage
  private readonly resizeObserver: ResizeObserver

  private config: StudioConfig
  private view: ModelView | null = null
  private modelRequest = 0
  private preloadTimer = 0
  private rafId = 0
  private lastFrame = 0
  private disposed = false
  private readyNotified = false

  /* Rotation: auto-spin offset in degrees [0, 360), added to config.rotation. */
  private spinOffset = 0

  /* Movement on the plane (world X / Z, feet at y = 0). */
  private posX = 0
  private posZ = 0
  private velX = 0
  private velZ = 0
  private glide: Glide | null = null
  private readonly heldKeys = new Set<string>()
  private readonly padDirections = new Set<MoveDirection>()
  private readonly forwardVec = new Vector3()
  private readonly rightVec = new Vector3()
  private readonly moveVec = new Vector3()
  private readonly worldUp = new Vector3(0, 1, 0)

  /* Scripted dynamics (procedural rig pose + plane choreography). */
  private dynamicsSuspended = false
  private gaitPhase = 0
  private poseWalk = 0
  private poseRun = 0
  private poseTurn = 0
  private poseCirculate = 0
  /** Tangent chosen while curving along the boundary (+1 = increasing angle). */
  private rimSteerSign: -1 | 0 | 1 = 0

  /* Telemetry throttling. */
  private lastTelemetry: StudioTelemetry | null = null
  private lastTelemetryAt = Number.NEGATIVE_INFINITY

  constructor(options: EngineOptions) {
    this.options = options
    this.container = options.container
    this.config = options.config

    const mood = SCENE_MOODS[options.config.scene.mood] ?? SCENE_MOODS.studio
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    const aspect = width / height

    /* ------------------------------- Renderer ------------------------------ */

    const renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO))
    renderer.setSize(width, height, false)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = mood.exposure
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    this.renderer = renderer

    const canvas = renderer.domElement
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.outline = 'none'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D model studio. Drag to orbit, scroll or pinch to zoom, use W A S D or arrow keys to move the model on the circular disc.',
    )
    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    this.container.appendChild(canvas)

    /* --------------------------------- Scene ------------------------------- */

    this.scene = new Scene()
    this.backdrop = new Backdrop(this.scene)
    this.lighting = new LightRig(this.scene)
    this.stage = new Stage(this.scene)
    this.backdrop.apply(mood)
    this.lighting.apply(mood)
    this.stage.apply(mood)
    this.stage.setGuidesVisible(options.config.scene.guides)

    this.camera = new PerspectiveCamera(CAMERA_FOV, aspect, CAMERA_NEAR, CAMERA_FAR)

    const controls = new OrbitControls(this.camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    controls.enablePan = false
    controls.rotateSpeed = 0.72
    controls.zoomSpeed = 0.8
    controls.minDistance = CAMERA_LIMITS.minDistance
    controls.maxDistance = CAMERA_LIMITS.maxDistance
    controls.minPolarAngle = CAMERA_LIMITS.minPolarAngle
    controls.maxPolarAngle = CAMERA_LIMITS.maxPolarAngle
    this.controls = controls

    this.rig = new CameraRig(this.camera, controls)
    this.rig.setAspect(aspect, false)
    this.rig.setView(options.cameraView ?? DEFAULT_CAMERA_VIEW, { immediate: true })

    /* ---------------------------- Listeners & loop ------------------------- */

    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
    window.addEventListener('blur', this.handleBlur)
    document.addEventListener('visibilitychange', this.handleVisibility)
    this.resizeObserver = new ResizeObserver(this.handleResize)
    this.resizeObserver.observe(this.container)

    this.lastFrame = performance.now()
    this.rafId = requestAnimationFrame(this.frame)

    /* -------------------------------- Model -------------------------------- */

    this.loadModel(this.config.model)
  }

  /* ------------------------------ Public API ------------------------------ */

  setConfig(next: StudioConfig): void {
    if (this.disposed) return
    const previous = this.config
    this.config = next

    // A freshly chosen dynamics mode clears any local manual interrupt.
    if (previous.dynamics.mode !== next.dynamics.mode) {
      this.dynamicsSuspended = false
      this.rimSteerSign = 0
      if (next.dynamics.mode !== 'idle') {
        this.glide = null
        this.velX = 0
        this.velZ = 0
      }
    } else if (
      this.dynamicsSuspended &&
      next !== previous &&
      next.dynamics.mode !== 'idle'
    ) {
      // A fresh config still asking for the same active mode (for example a
      // quick re-select batched with the interrupt) restarts the motion.
      this.dynamicsSuspended = false
      this.rimSteerSign = 0
    }

    if (previous.scene.mood !== next.scene.mood) {
      this.applyMood(next.scene.mood)
    }
    if (previous.scene.guides !== next.scene.guides) {
      this.stage.setGuidesVisible(next.scene.guides)
    }

    if (previous.model !== next.model) {
      // The new model attaches with the latest config once processed.
      this.loadModel(next.model)
      return
    }

    const view = this.view
    if (!view) return
    if (previous.skinTone !== next.skinTone) {
      view.setSkinTone(next.skinTone)
    }
    if (
      previous.showMesh !== next.showMesh ||
      previous.showLowPoly !== next.showLowPoly ||
      previous.lowPolyLevel !== next.lowPolyLevel
    ) {
      view.setLayers(next.showMesh, next.showLowPoly, next.lowPolyLevel)
    }
  }

  setCameraView(view: CameraView, options?: { immediate?: boolean }): void {
    if (this.disposed) return
    this.rig.setView(view, options)
  }

  captureImage(): string | null {
    if (this.disposed) return null
    try {
      // Render synchronously so the drawing buffer is fresh for toDataURL.
      this.renderer.render(this.scene, this.camera)
      return this.renderer.domElement.toDataURL('image/png')
    } catch {
      return null
    }
  }

  setMoveDirection(direction: MoveDirection, pressed: boolean): void {
    if (this.disposed) return
    if (pressed) {
      this.padDirections.add(direction)
      // A fresh press always takes manual control back from a glide or dynamics.
      this.glide = null
      this.interruptDynamics()
    } else {
      this.padDirections.delete(direction)
    }
  }

  nudge(direction: MoveDirection, distance = NUDGE_DISTANCE): void {
    if (this.disposed) return
    this.interruptDynamics()
    this.computeMoveAxes()
    this.directionVector(direction, this.moveVec)

    let targetX = this.posX + this.moveVec.x * distance
    let targetZ = this.posZ + this.moveVec.z * distance
    const reach = Math.hypot(targetX, targetZ)
    if (reach > MOVE_RADIUS) {
      const scale = MOVE_RADIUS / reach
      targetX *= scale
      targetZ *= scale
    }
    if (Math.hypot(targetX - this.posX, targetZ - this.posZ) < 0.002) return

    this.velX = 0
    this.velZ = 0
    this.glide = { x: targetX, z: targetZ, rate: NUDGE_EASE_RATE }
  }

  resetPosition(): void {
    if (this.disposed) return
    this.interruptDynamics()
    this.clearMovementInput()
    this.velX = 0
    this.velZ = 0
    if (Math.hypot(this.posX, this.posZ) < 0.001) {
      this.posX = 0
      this.posZ = 0
      this.glide = null
      return
    }
    this.glide = { x: 0, z: 0, rate: HOME_EASE_RATE }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.rafId)
    window.clearTimeout(this.preloadTimer)
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
    window.removeEventListener('blur', this.handleBlur)
    document.removeEventListener('visibilitychange', this.handleVisibility)
    this.resizeObserver.disconnect()
    this.rig.dispose()
    this.controls.dispose()

    if (this.view) {
      this.scene.remove(this.view.root)
      this.view.dispose()
      this.view = null
    }
    this.backdrop.dispose()
    this.lighting.dispose()
    this.stage.dispose()

    const canvas = this.renderer.domElement
    canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    canvas.remove()
  }

  /* ------------------------------ Model load ------------------------------ */

  private loadModel(id: ModelId): void {
    const request = ++this.modelRequest
    this.options.onLoadingChange?.(true)

    loadModelAsset(id)
      .then((asset) => {
        if (this.disposed || request !== this.modelRequest) return
        this.attachModel(asset)
      })
      .catch((error: unknown) => {
        if (this.disposed || request !== this.modelRequest) return
        this.options.onLoadingChange?.(false)
        if (typeof console !== 'undefined') {
          console.error('[character-engine] failed to prepare model', error)
        }
        const name = MODEL_INFO[id]?.name ?? 'base'
        this.options.onError?.(
          `The ${name} model could not be loaded. Check your connection and try again.`,
        )
      })
  }

  private attachModel(asset: ModelAsset): void {
    const view = new ModelView(asset)
    if (this.view) {
      this.scene.remove(this.view.root)
      this.view.dispose()
    }
    this.view = view
    view.setSkinTone(this.config.skinTone)
    view.setLayers(this.config.showMesh, this.config.showLowPoly, this.config.lowPolyLevel)
    view.setRotation(degToRad(this.currentHeading()))
    view.setPosition(this.posX, this.posZ)
    this.scene.add(view.root)
    this.options.onLoadingChange?.(false)
    this.schedulePreload(asset.id)
  }

  /** Warm the other base model once the first one is on stage. */
  private schedulePreload(loadedId: ModelId): void {
    const next = MODEL_IDS.find((id) => id !== loadedId)
    if (!next) return
    window.clearTimeout(this.preloadTimer)
    this.preloadTimer = window.setTimeout(() => {
      if (this.disposed || this.config.model === next) return
      void loadModelAsset(next).catch(() => {
        /* Ignore: the failure is surfaced again if the user picks that model. */
      })
    }, 500)
  }

  private applyMood(moodId: SceneMood): void {
    const mood = SCENE_MOODS[moodId] ?? SCENE_MOODS.studio
    this.backdrop.apply(mood)
    this.lighting.apply(mood)
    this.stage.apply(mood)
    this.renderer.toneMappingExposure = mood.exposure
  }

  /* ------------------------------- Rotation ------------------------------- */

  private currentHeading(): number {
    return wrapAngle(this.config.rotation + this.spinOffset)
  }

  /**
   * Auto-rotate adds to a spin offset instead of editing `config.rotation`,
   * so the heading slider stays the single source of truth. Turning auto-rotate
   * off eases the offset to the nearest full turn (the configured heading).
   */
  private updateSpin(dt: number): void {
    if (this.config.autoRotate) {
      this.spinOffset = (this.spinOffset + radToDeg(AUTO_ROTATE_SPEED) * dt) % 360
      return
    }
    if (this.spinOffset === 0) return
    const target = this.spinOffset > 180 ? 360 : 0
    const factor = 1 - Math.exp(-ROTATE_SETTLE_RATE * dt)
    this.spinOffset += (target - this.spinOffset) * factor
    if (Math.abs(target - this.spinOffset) < 0.05) this.spinOffset = 0
  }

  /* ------------------------------- Movement ------------------------------- */

  private computeMoveAxes(): void {
    this.camera.getWorldDirection(this.forwardVec)
    this.forwardVec.y = 0
    if (this.forwardVec.lengthSq() < 1e-6) this.forwardVec.set(0, 0, -1)
    this.forwardVec.normalize()
    // forward × up gives the camera's flat right vector.
    this.rightVec.crossVectors(this.forwardVec, this.worldUp).normalize()
  }

  private directionVector(direction: MoveDirection, out: Vector3): Vector3 {
    if (direction === 'forward') return out.copy(this.forwardVec)
    if (direction === 'back') return out.copy(this.forwardVec).negate()
    if (direction === 'right') return out.copy(this.rightVec)
    return out.copy(this.rightVec).negate()
  }

  private isDirectionHeld(direction: MoveDirection): boolean {
    if (this.padDirections.has(direction)) return true
    for (const code of DIRECTION_KEYS[direction]) {
      if (this.heldKeys.has(code)) return true
    }
    return false
  }

  private clearMovementInput(): void {
    this.heldKeys.clear()
    this.padDirections.clear()
  }

  /** Advance the plane simulation one frame. Returns true while the model moves. */
  private updateMovement(dt: number): boolean {
    /* Eased glide (return to centre / D-pad step) ------------------------- */
    if (this.glide) {
      const glide = this.glide
      const dx = glide.x - this.posX
      const dz = glide.z - this.posZ
      if (Math.hypot(dx, dz) < 0.004) {
        this.posX = glide.x
        this.posZ = glide.z
        this.glide = null
      } else {
        const factor = 1 - Math.exp(-glide.rate * dt)
        this.posX += dx * factor
        this.posZ += dz * factor
      }
      this.velX = 0
      this.velZ = 0
      return true
    }

    /* Camera-relative steering -------------------------------------------- */
    const forwardInput =
      (this.isDirectionHeld('forward') ? 1 : 0) - (this.isDirectionHeld('back') ? 1 : 0)
    const rightInput =
      (this.isDirectionHeld('right') ? 1 : 0) - (this.isDirectionHeld('left') ? 1 : 0)
    const hasInput = forwardInput !== 0 || rightInput !== 0

    let targetVelX = 0
    let targetVelZ = 0
    if (hasInput) {
      this.computeMoveAxes()
      this.moveVec
        .set(0, 0, 0)
        .addScaledVector(this.forwardVec, forwardInput)
        .addScaledVector(this.rightVec, rightInput)
      if (this.moveVec.lengthSq() > 1) this.moveVec.normalize()
      const speed = Math.max(0, this.config.moveSpeed)
      targetVelX = this.moveVec.x * speed
      targetVelZ = this.moveVec.z * speed
    }

    const ease = 1 - Math.exp(-MOVE_EASE_RATE * dt)
    this.velX += (targetVelX - this.velX) * ease
    this.velZ += (targetVelZ - this.velZ) * ease

    let speed = Math.hypot(this.velX, this.velZ)
    if (!hasInput && speed < 0.01) {
      this.velX = 0
      this.velZ = 0
      speed = 0
    }

    /* Integrate and keep the model inside the circular boundary ------------ */
    let nextX = this.posX + this.velX * dt
    let nextZ = this.posZ + this.velZ * dt
    const distance = Math.hypot(nextX, nextZ)
    if (distance > MOVE_RADIUS) {
      const scale = MOVE_RADIUS / distance
      nextX *= scale
      nextZ *= scale
      // Remove the outward velocity so input slides along the boundary.
      const ux = nextX / MOVE_RADIUS
      const uz = nextZ / MOVE_RADIUS
      const outward = this.velX * ux + this.velZ * uz
      if (outward > 0) {
        this.velX -= outward * ux
        this.velZ -= outward * uz
      }
    }
    this.posX = nextX
    this.posZ = nextZ

    return hasInput || speed > 0.02
  }

  /* ------------------------------- Dynamics ------------------------------- */

  /** Scripted motion that should run this frame (manual interrupts win locally). */
  private resolveDynamicsMode(): DynamicsMode {
    if (this.dynamicsSuspended) return 'idle'
    if (this.config.autoRotate) return 'idle'
    return this.config.dynamics.mode
  }

  /**
   * Manual input takes control back from a scripted motion. The local flag
   * stops the motion on the very next frame while React pauses the config.
   */
  private interruptDynamics(): void {
    if (this.disposed || this.dynamicsSuspended) return
    if (this.resolveDynamicsMode() === 'idle') return
    this.dynamicsSuspended = true
    this.rimSteerSign = 0
    this.velX = 0
    this.velZ = 0
    this.options.onDynamicsInterrupt?.()
  }

  private hasManualInput(): boolean {
    if (this.padDirections.size > 0) return true
    for (const code of this.heldKeys) {
      if (MOVE_KEYS[code]) return true
    }
    return false
  }

  /** Ease the effective heading toward a target angle (degrees) via spinOffset. */
  private steerHeadingTowards(targetDegrees: number, rate: number, dt: number): void {
    const delta = shortestAngleDelta(this.currentHeading(), targetDegrees)
    const factor = 1 - Math.exp(-rate * dt)
    this.spinOffset = wrapAngle(this.spinOffset + delta * factor)
  }

  /**
   * Drive one scripted motion for a frame:
   *  - walk / run translate along the facing heading and curve along the rim,
   *  - turn rotates in place via spinOffset,
   *  - circulate follows a tangent + radial velocity field around the centre.
   */
  private updateDynamics(dt: number, mode: Exclude<DynamicsMode, 'idle'>): FrameState {
    const preset = DYNAMICS_MOTION[mode]
    const tempo = clamp(
      this.config.dynamics.tempo,
      DYNAMICS_TEMPO_RANGE.min,
      DYNAMICS_TEMPO_RANGE.max,
    )
    const targetSpeed = preset.speed * tempo
    let targetVelX = 0
    let targetVelZ = 0

    if (mode === 'turn') {
      this.rimSteerSign = 0
      this.spinOffset = wrapAngle(this.spinOffset + (preset.turnRate ?? 0) * tempo * dt)
    } else if (mode === 'circulate') {
      this.rimSteerSign = 0
      const radius = preset.radius ?? 0.95
      const dist = Math.hypot(this.posX, this.posZ)
      const theta = dist > 1e-4 ? Math.atan2(this.posX, this.posZ) : 0
      const sinTheta = Math.sin(theta)
      const cosTheta = Math.cos(theta)
      // Tangent toward increasing angle plus a capped radial pull onto the orbit.
      const radial = clamp(
        (radius - dist) * DYNAMICS_ORBIT_RADIAL_GAIN,
        -DYNAMICS_ORBIT_RADIAL_LIMIT,
        DYNAMICS_ORBIT_RADIAL_LIMIT,
      )
      let dirX = cosTheta + sinTheta * radial
      let dirZ = -sinTheta + cosTheta * radial
      const length = Math.hypot(dirX, dirZ) || 1
      dirX /= length
      dirZ /= length
      targetVelX = dirX * targetSpeed
      targetVelZ = dirZ * targetSpeed
      this.steerHeadingTowards(radToDeg(Math.atan2(dirX, dirZ)), DYNAMICS_HEADING_EASE_RATE, dt)
    } else {
      // Walk / run: travel where the model faces, steering onto the rim tangent
      // once the boundary would block an outward heading.
      let heading = this.currentHeading()
      const dist = Math.hypot(this.posX, this.posZ)
      if (dist > DYNAMICS_RIM_STEER_FRACTION * MOVE_RADIUS && dist > 1e-4) {
        const theta = radToDeg(Math.atan2(this.posX, this.posZ))
        const relative = degToRad(heading - theta)
        if (Math.cos(relative) >= DYNAMICS_RIM_OUTWARD_LIMIT) {
          if (this.rimSteerSign === 0) {
            this.rimSteerSign = Math.sin(relative) >= 0 ? 1 : -1
          }
          this.steerHeadingTowards(
            theta + this.rimSteerSign * 90,
            DYNAMICS_HEADING_EASE_RATE,
            dt,
          )
          heading = this.currentHeading()
        } else {
          this.rimSteerSign = 0
        }
      } else {
        this.rimSteerSign = 0
      }
      const yaw = degToRad(heading)
      targetVelX = Math.sin(yaw) * targetSpeed
      targetVelZ = Math.cos(yaw) * targetSpeed
    }

    /* Ease the velocity toward the scripted target and integrate on the disc. */
    if (mode === 'circulate') {
      // The orbit field rotates every frame; easing the velocity here would
      // trail the tangent and leave a steady outward drift (settling near
      // r ≈ 1.01 instead of the target radius), so follow the field directly.
      this.velX = targetVelX
      this.velZ = targetVelZ
    } else {
      const ease = 1 - Math.exp(-MOVE_EASE_RATE * dt)
      this.velX += (targetVelX - this.velX) * ease
      this.velZ += (targetVelZ - this.velZ) * ease
    }

    let nextX = this.posX + this.velX * dt
    let nextZ = this.posZ + this.velZ * dt
    const distance = Math.hypot(nextX, nextZ)
    if (distance > MOVE_RADIUS) {
      const scale = MOVE_RADIUS / distance
      nextX *= scale
      nextZ *= scale
      const ux = nextX / MOVE_RADIUS
      const uz = nextZ / MOVE_RADIUS
      const outward = this.velX * ux + this.velZ * uz
      if (outward > 0) {
        this.velX -= outward * ux
        this.velZ -= outward * uz
      }
    }
    this.posX = nextX
    this.posZ = nextZ
    const speed = Math.hypot(this.velX, this.velZ)

    /* Stride cadence follows tempo and the distance actually covered. */
    const cadence = Math.PI * 2 * preset.cadence * tempo
    if (mode === 'turn') {
      this.gaitPhase = wrapRadians(this.gaitPhase + cadence * dt)
    } else {
      const ratio = clamp(speed / Math.max(targetSpeed, 1e-4), 0, 1.1)
      this.gaitPhase = wrapRadians(this.gaitPhase + cadence * ratio * dt)
    }

    return {
      moving: true,
      mode,
      speed,
      gait: wrapAngle(radToDeg(this.gaitPhase)),
    }
  }

  /** Blend pose weights toward the active motion so the rig eases in and out. */
  private updatePoseWeights(dt: number, mode: DynamicsMode): void {
    const k = 1 - Math.exp(-DYNAMICS_POSE_BLEND_RATE * dt)
    const ease = (value: number, active: boolean): number => {
      const target = active ? 1 : 0
      const next = value + (target - value) * k
      return Math.abs(target - next) < 0.004 ? target : next
    }
    this.poseWalk = ease(this.poseWalk, mode === 'walk')
    this.poseRun = ease(this.poseRun, mode === 'run')
    this.poseTurn = ease(this.poseTurn, mode === 'turn')
    this.poseCirculate = ease(this.poseCirculate, mode === 'circulate')
  }

  /** Advance either the manual plane simulation or the active scripted motion. */
  private updateSimulation(dt: number): FrameState {
    if (this.hasManualInput()) this.interruptDynamics()
    const mode = this.resolveDynamicsMode()

    if (mode === 'idle') {
      this.updateSpin(dt)
      const moving = this.updateMovement(dt)
      this.updatePoseWeights(dt, 'idle')
      return {
        moving,
        mode: 'idle',
        speed: Math.hypot(this.velX, this.velZ),
        gait: 0,
      }
    }

    // Scripted motion takes over: drop any pending glide from D-pad / return.
    this.glide = null
    const state = this.updateDynamics(dt, mode)
    this.updatePoseWeights(dt, mode)
    return state
  }

  /** Snapshot of the procedural rig pose for the current frame. */
  private currentPose(): RigPose {
    return {
      walk: this.poseWalk,
      run: this.poseRun,
      turn: this.poseTurn,
      circulate: this.poseCirculate,
      phase: this.gaitPhase,
    }
  }

  /* ------------------------------ Telemetry ------------------------------- */

  private emitTelemetry(now: number, heading: number, state: FrameState): void {
    const snapshot: StudioTelemetry = {
      x: roundTo(this.posX, 3),
      z: roundTo(this.posZ, 3),
      heading: wrapDegrees(heading),
      moving: state.moving,
      dynamics: state.mode,
      speed: roundTo(state.speed, 2),
      gait: Math.round(wrapAngle(state.gait)) % 360,
    }
    const last = this.lastTelemetry
    const changed =
      !last ||
      last.x !== snapshot.x ||
      last.z !== snapshot.z ||
      last.heading !== snapshot.heading ||
      last.moving !== snapshot.moving ||
      last.dynamics !== snapshot.dynamics ||
      last.speed !== snapshot.speed ||
      last.gait !== snapshot.gait
    if (!changed) return

    const settled = Boolean(last && last.moving && !snapshot.moving)
    if (!settled && now - this.lastTelemetryAt < TELEMETRY_INTERVAL_MS) return
    this.lastTelemetry = snapshot
    this.lastTelemetryAt = now
    this.options.onTelemetry?.(snapshot)
  }

  /* --------------------------------- Loop --------------------------------- */

  private readonly frame = (now: number): void => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.frame)

    const dt = clamp((now - this.lastFrame) / 1000, 0, MAX_FRAME_DT)
    this.lastFrame = now

    const state = this.updateSimulation(dt)
    const heading = this.currentHeading()

    if (this.view) {
      this.view.setRotation(degToRad(heading))
      this.view.setPosition(this.posX, this.posZ)
      this.view.setPose(this.currentPose())
    }

    this.rig.update(now)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)

    if (this.view) {
      this.emitTelemetry(now, heading, state)
      if (!this.readyNotified) {
        this.readyNotified = true
        this.options.onReady?.()
      }
    }
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    const aspect = width / height
    this.renderer.setSize(width, height, false)
    if (Math.abs(this.camera.aspect - aspect) > 1e-4) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
      this.rig.setAspect(aspect)
    }
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault()
    this.options.onError?.(
      'The 3D preview lost its graphics context. Reload the page to bring the studio back.',
    )
  }

  /* ------------------------------- Keyboard ------------------------------- */

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.disposed || event.defaultPrevented) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (isTextEntry(event.target)) return
    // Range sliders own their arrow keys; other shortcuts still work.
    if (isRangeInput(event.target) && event.code.startsWith('Arrow')) return

    const direction = MOVE_KEYS[event.code]
    if (direction) {
      this.heldKeys.add(event.code)
      this.glide = null
      this.interruptDynamics()
      event.preventDefault()
      return
    }
    if (event.repeat) return

    if (event.code === 'KeyQ') {
      event.preventDefault()
      this.interruptDynamics()
      this.options.onRotateStep?.(ROTATE_STEP_DEGREES)
    } else if (event.code === 'KeyE') {
      event.preventDefault()
      this.interruptDynamics()
      this.options.onRotateStep?.(-ROTATE_STEP_DEGREES)
    } else if (event.code === 'KeyR') {
      event.preventDefault()
      this.resetPosition()
    }
  }

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.heldKeys.delete(event.code)
  }

  private readonly handleBlur = (): void => {
    this.clearMovementInput()
  }

  private readonly handleVisibility = (): void => {
    if (document.hidden) this.clearMovementInput()
  }
}

/**
 * Create the Three.js model studio inside `options.container`. If WebGL cannot
 * start, `onError` is called and a safe no-op engine is returned so callers
 * never need to guard against a failed construction.
 */
export function createCharacterEngine(options: EngineOptions): CharacterEngine {
  try {
    return new CharacterEngineImpl(options)
  } catch (error) {
    options.onError?.(
      'The 3D preview could not start. Your browser or device may not support WebGL — try updating it or enabling hardware acceleration.',
    )
    if (typeof console !== 'undefined') console.error('[character-engine]', error)
    return { ...NOOP_ENGINE }
  }
}
