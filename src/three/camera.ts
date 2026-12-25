import { Vector3, type PerspectiveCamera } from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CameraView } from '../types'
import { clamp, easeInOutCubic } from '../utils'
import { CAMERA_LIMITS, CAMERA_TRANSITION_MS, CAMERA_VIEWS, DEFAULT_CAMERA_VIEW } from './constants'

interface CameraTransition {
  fromPosition: Vector3
  toPosition: Vector3
  fromTarget: Vector3
  toTarget: Vector3
  start: number
  duration: number
}

/**
 * Minimal horizontal framing margin (world units) the camera keeps in view on
 * narrow/portrait screens, so wide poses (T-pose, wave) never get cropped.
 */
const FIT_REFERENCE_WIDTH = 0.7

/**
 * Camera choreography around the OrbitControls rig: fly-to transitions
 * between the four preset stations and automatic pull-back on portrait
 * viewports. The user can always orbit/zoom freely in between.
 */
export class CameraRig {
  private readonly camera: PerspectiveCamera
  readonly controls: OrbitControls
  private transition: CameraTransition | null = null
  private fit = 1
  private currentView: CameraView = DEFAULT_CAMERA_VIEW
  private readonly handleControlStart = (): void => {
    // Grabbing the canvas cancels any fly-to in progress.
    this.transition = null
  }

  constructor(camera: PerspectiveCamera, controls: OrbitControls) {
    this.camera = camera
    this.controls = controls
    this.controls.addEventListener('start', this.handleControlStart)
  }

  get view(): CameraView {
    return this.currentView
  }

  get isTransitioning(): boolean {
    return this.transition !== null
  }

  get fitFactor(): number {
    return this.fit
  }

  /**
   * Adapt the framing distance to the viewport aspect ratio. Pass
   * `reposition = false` before the first view has been applied.
   */
  setAspect(aspect: number, reposition = true): void {
    const next = clamp(FIT_REFERENCE_WIDTH / Math.max(aspect, 0.3), 1, 2.1)
    if (Math.abs(next - this.fit) < 0.01) return
    const previous = this.fit
    this.fit = next
    if (!reposition) return

    // Scale the current orbit offset so the user's chosen angle is preserved.
    this.transition = null
    const offset = this.camera.position.clone().sub(this.controls.target).multiplyScalar(next / previous)
    const distance = clamp(offset.length(), CAMERA_LIMITS.minDistance, CAMERA_LIMITS.maxDistance)
    offset.setLength(distance)
    this.camera.position.copy(this.controls.target).add(offset)
    this.controls.update()
  }

  /** Fly (or cut, with `immediate`) to a preset station. */
  setView(view: CameraView, options: { immediate?: boolean } = {}): void {
    const preset = CAMERA_VIEWS[view] ?? CAMERA_VIEWS[DEFAULT_CAMERA_VIEW]
    this.currentView = view
    const target = new Vector3(preset.target[0], preset.target[1], preset.target[2])
    const position = new Vector3(
      preset.position[0] - preset.target[0],
      preset.position[1] - preset.target[1],
      preset.position[2] - preset.target[2],
    )
      .multiplyScalar(this.fit)
      .add(target)

    if (options.immediate) {
      this.transition = null
      this.camera.position.copy(position)
      this.controls.target.copy(target)
      this.controls.update()
      return
    }

    this.transition = {
      fromPosition: this.camera.position.clone(),
      toPosition: position,
      fromTarget: this.controls.target.clone(),
      toTarget: target,
      start: performance.now(),
      duration: CAMERA_TRANSITION_MS,
    }
  }

  /** Advance an in-flight camera transition. Call once per animation frame. */
  update(now: number): void {
    const transition = this.transition
    if (!transition) return
    const progress = clamp((now - transition.start) / transition.duration, 0, 1)
    const eased = easeInOutCubic(progress)
    this.camera.position.lerpVectors(transition.fromPosition, transition.toPosition, eased)
    this.controls.target.lerpVectors(transition.fromTarget, transition.toTarget, eased)
    if (progress >= 1) this.transition = null
  }

  dispose(): void {
    this.controls.removeEventListener('start', this.handleControlStart)
    this.transition = null
  }
}
