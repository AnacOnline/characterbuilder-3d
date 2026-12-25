import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CharacterConfig } from '../types'
import { PoseAnimator } from './animation/poseAnimator'
import { CameraRig } from './camera'
import { buildCharacter } from './character'
import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_LIMITS,
  CAMERA_NEAR,
  DEFAULT_CAMERA_VIEW,
  MAX_PIXEL_RATIO,
} from './constants'
import { applyConfigToMaterials, createMaterialSet } from './materials'
import { getResolvedPose } from './poses'
import { Backdrop } from './scene/backdrop'
import { LightRig } from './scene/lighting'
import { SCENE_MOODS } from './scene/moods'
import { Stage } from './scene/stage'
import type { CharacterEngine, CharacterInstance, EngineOptions, MaterialSet } from './types'

/** True when a config change requires rebuilding character geometry. */
function geometryChanged(a: CharacterConfig, b: CharacterConfig): boolean {
  return (
    a.gender !== b.gender ||
    a.appearance.hairStyle !== b.appearance.hairStyle ||
    a.outfit.topStyle !== b.outfit.topStyle ||
    a.outfit.bottomStyle !== b.outfit.bottomStyle ||
    a.outfit.shoes !== b.outfit.shoes ||
    a.body.height !== b.body.height ||
    a.body.shoulders !== b.body.shoulders ||
    a.body.chest !== b.body.chest ||
    a.body.waist !== b.body.waist ||
    a.body.hips !== b.body.hips ||
    a.body.limbs !== b.body.limbs
  )
}

const NOOP_ENGINE: CharacterEngine = {
  setConfig: () => {},
  setCameraView: () => {},
  captureImage: () => null,
  dispose: () => {},
}

/**
 * Owns the Three.js studio: renderer, scene, lights, stage, OrbitControls,
 * camera choreography and the current character instance. Created through
 * `createCharacterEngine`; React never touches Three.js directly.
 */
class CharacterEngineImpl implements CharacterEngine {
  private readonly options: EngineOptions
  private readonly container: HTMLElement
  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly camera: PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly rig: CameraRig
  private readonly materials: MaterialSet
  private readonly backdrop: Backdrop
  private readonly lighting: LightRig
  private readonly stage: Stage
  private readonly resizeObserver: ResizeObserver

  private character: CharacterInstance
  private animator: PoseAnimator
  private config: CharacterConfig
  private rafId = 0
  private lastFrame = 0
  private disposed = false
  private readyNotified = false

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
      'Interactive 3D character preview. Drag to orbit, scroll or pinch to zoom.',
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
    controls.autoRotateSpeed = 1.15
    this.controls = controls

    this.rig = new CameraRig(this.camera, controls)
    this.rig.setAspect(aspect, false)
    this.rig.setView(options.cameraView ?? DEFAULT_CAMERA_VIEW, { immediate: true })

    /* ------------------------------- Character ----------------------------- */

    this.materials = createMaterialSet()
    this.character = buildCharacter(this.config, this.materials)
    this.scene.add(this.character.root)

    this.animator = new PoseAnimator(this.character.joints, this.character.root)
    this.animator.setPose(getResolvedPose(this.config.pose), this.config.pose, true)

    /* ------------------------------ Lifecycle ------------------------------ */

    this.resizeObserver = new ResizeObserver(this.handleResize)
    this.resizeObserver.observe(this.container)

    this.lastFrame = performance.now()
    this.rafId = requestAnimationFrame(this.frame)
  }

  /* ------------------------------ Public API ------------------------------ */

  setConfig(next: CharacterConfig): void {
    if (this.disposed) return
    const previous = this.config
    this.config = next

    if (previous.scene.mood !== next.scene.mood) {
      const mood = SCENE_MOODS[next.scene.mood] ?? SCENE_MOODS.studio
      this.backdrop.apply(mood)
      this.lighting.apply(mood)
      this.stage.apply(mood)
      this.renderer.toneMappingExposure = mood.exposure
    }

    if (geometryChanged(previous, next)) {
      this.scene.remove(this.character.root)
      this.character.dispose()
      this.character = buildCharacter(next, this.materials)
      this.scene.add(this.character.root)
      this.animator.setJoints(this.character.joints, this.character.root)
    } else {
      applyConfigToMaterials(this.materials, next)
    }

    if (previous.pose !== next.pose) {
      this.animator.setPose(getResolvedPose(next.pose), next.pose)
    }
  }

  setCameraView(view: Parameters<CharacterEngine['setCameraView']>[0], options?: { immediate?: boolean }): void {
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

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.rafId)
    this.resizeObserver.disconnect()
    this.rig.dispose()
    this.controls.dispose()
    this.scene.remove(this.character.root)
    this.character.dispose()
    this.materials.dispose()
    this.backdrop.dispose()
    this.lighting.dispose()
    this.stage.dispose()

    const canvas = this.renderer.domElement
    canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    canvas.remove()
  }

  /* ------------------------------- Internals ------------------------------ */

  private readonly frame = (now: number): void => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.frame)

    const dt = Math.min(Math.max((now - this.lastFrame) / 1000, 0), 0.05)
    this.lastFrame = now

    this.rig.update(now)
    // Pause the turntable while flying between camera stations.
    this.controls.autoRotate = this.config.scene.turntable && !this.rig.isTransitioning
    this.controls.update()
    this.animator.update(dt)
    this.renderer.render(this.scene, this.camera)

    if (!this.readyNotified) {
      this.readyNotified = true
      this.options.onReady?.()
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
}

/**
 * Create the Three.js studio inside `options.container`. If WebGL cannot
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
