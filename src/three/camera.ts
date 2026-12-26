import { Spherical, Vector3, type PerspectiveCamera } from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CameraView } from '../types'
import { clamp, easeInOutCubic } from '../utils'
import {
  CAMERA_FIT_ASPECT,
  CAMERA_FIT_MAX,
  CAMERA_LIMITS,
  CAMERA_TRANSITION_MS,
  CAMERA_VIEWS,
  DEFAULT_CAMERA_VIEW,
} from './constants'

interface CameraTransition {
  fromTarget: Vector3
  toTarget: Vector3
  fromSpherical: Spherical
  toSpherical: Spherical
  /** Shortest signed azimuth delta (radians), so flights never wrap the long way. */
  deltaTheta: number
  start: number
  duration: number
}

/** Respect the OS "reduce motion" preference by cutting between stations. */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Camera choreography around the OrbitControls rig: fly-to transitions
 * between the four preset stations and automatic pull-back on narrow
 * viewports so the circular plane always stays in view. The user can always
 * orbit and zoom freely in between.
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

  /**
   * Adapt the framing distance to the viewport aspect ratio. Pass
   * `reposition = false` before the first view has been applied.
   */
  setAspect(aspect: number, reposition = true): void {
    const next = clamp(CAMERA_FIT_ASPECT / Math.max(aspect, 0.3), 1, CAMERA_FIT_MAX)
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

  /** Apply and clear any pending damped orbit inertia in one step. */
  private flushInertia(): void {
    if (!this.controls.enableDamping) return
    this.controls.enableDamping = false
    this.controls.update()
    this.controls.enableDamping = true
  }

  /** Fly (or cut, with `immediate`) to a preset station. */
  setView(view: CameraView, options: { immediate?: boolean } = {}): void {
    // Preset stations are exact: discard leftover drag inertia first so it
    // cannot nudge the camera off the station after the flight lands.
    this.flushInertia()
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

    if (options.immediate || prefersReducedMotion()) {
      this.transition = null
      this.camera.position.copy(position)
      this.controls.target.copy(target)
      this.controls.update()
      return
    }

    // Fly around the target on a spherical arc instead of linearly through the
    // character: opposite stations (front <-> back) keep a constant distance.
    const fromTarget = this.controls.target.clone()
    const fromSpherical = new Spherical().setFromVector3(
      this.camera.position.clone().sub(fromTarget),
    )
    const toSpherical = new Spherical().setFromVector3(position.clone().sub(target))
    let deltaTheta = toSpherical.theta - fromSpherical.theta
    if (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2
    if (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2

    this.transition = {
      fromTarget,
      toTarget: target,
      fromSpherical,
      toSpherical,
      deltaTheta,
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
    const target = new Vector3().lerpVectors(transition.fromTarget, transition.toTarget, eased)
    const from = transition.fromSpherical
    const to = transition.toSpherical
    const offset = new Vector3().setFromSphericalCoords(
      from.radius + (to.radius - from.radius) * eased,
      from.phi + (to.phi - from.phi) * eased,
      from.theta + transition.deltaTheta * eased,
    )
    this.controls.target.copy(target)
    this.camera.position.copy(target).add(offset)
    if (progress >= 1) this.transition = null
  }

  dispose(): void {
    this.controls.removeEventListener('start', this.handleControlStart)
    this.transition = null
  }
}
