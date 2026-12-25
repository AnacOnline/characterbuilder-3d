import type { Object3D } from 'three'
import type { PoseId } from '../../types'
import { clamp } from '../../utils'
import { JOINT_NAMES, type CharacterJoints, type EulerTuple } from '../types'
import { zeroPose, type JointPose, type ResolvedPose } from '../poses'

/** Exponential response speed of pose blending (higher = snappier). */
const POSE_RESPONSE = 9
const BREATH_SPEED = 1.35

function copyTriple(target: EulerTuple, source: EulerTuple): void {
  target[0] = source[0]
  target[1] = source[1]
  target[2] = source[2]
}

/**
 * Drives joint rotations from a resolved pose, blending smoothly between
 * poses and layering a subtle procedural idle (breathing, weight sway, head
 * drift) so the character never looks frozen. Monitors/sliders only update
 * `target`; `update(dt)` eases the visible pose toward it.
 */
export class PoseAnimator {
  private joints: CharacterJoints
  private root: Object3D
  private readonly current: JointPose = zeroPose()
  private target: JointPose = zeroPose()
  private readonly currentOffset: EulerTuple = [0, 0, 0]
  private targetOffset: EulerTuple = [0, 0, 0]
  private readonly currentRootRotation: EulerTuple = [0, 0, 0]
  private targetRootRotation: EulerTuple = [0, 0, 0]
  private idle = 1
  private idleTarget = 1
  private elapsed = 0
  private currentPoseId: PoseId = 'neutral'

  constructor(joints: CharacterJoints, root: Object3D) {
    this.joints = joints
    this.root = root
  }

  get poseId(): PoseId {
    return this.currentPoseId
  }

  /** Swap in a freshly rebuilt rig, preserving the current blended pose. */
  setJoints(joints: CharacterJoints, root: Object3D): void {
    this.joints = joints
    this.root = root
    this.apply()
  }

  /**
   * Target a new pose. Pass `immediate` to snap without blending (used for the
   * first frame so the character does not start in a rest pose).
   */
  setPose(pose: ResolvedPose, poseId: PoseId, immediate = false): void {
    this.currentPoseId = poseId
    this.target = pose.rotations
    copyTriple(this.targetOffset, pose.rootOffset)
    copyTriple(this.targetRootRotation, pose.rootRotation)
    // T-pose stays perfectly still so the silhouette is easy to inspect.
    this.idleTarget = poseId === 'tpose' ? 0 : 1

    if (immediate) {
      for (const joint of JOINT_NAMES) copyTriple(this.current[joint], pose.rotations[joint])
      copyTriple(this.currentOffset, pose.rootOffset)
      copyTriple(this.currentRootRotation, pose.rootRotation)
      this.idle = this.idleTarget
      this.apply()
    }
  }

  /** Advance the blend + idle animation. `dt` is clamped to 50 ms. */
  update(dt: number): void {
    const step = clamp(dt, 0, 0.05)
    this.elapsed += step
    const k = 1 - Math.exp(-step * POSE_RESPONSE)

    for (const joint of JOINT_NAMES) {
      const current = this.current[joint]
      const target = this.target[joint]
      current[0] += (target[0] - current[0]) * k
      current[1] += (target[1] - current[1]) * k
      current[2] += (target[2] - current[2]) * k
    }
    for (let axis = 0; axis < 3; axis++) {
      this.currentOffset[axis] += (this.targetOffset[axis] - this.currentOffset[axis]) * k
      this.currentRootRotation[axis] +=
        (this.targetRootRotation[axis] - this.currentRootRotation[axis]) * k
    }
    this.idle += (this.idleTarget - this.idle) * k

    this.apply()
  }

  /** Push the current blended pose (+ idle layers) onto the Three.js joints. */
  private apply(): void {
    const t = this.elapsed
    const idle = this.idle
    const breath = Math.sin(t * BREATH_SPEED) * idle

    for (const joint of JOINT_NAMES) {
      const base = this.current[joint]
      const idleOffset = IDLE_OFFSETS[joint]
      const x = idleOffset ? idleOffset[0](t) * idle : 0
      const y = idleOffset ? idleOffset[1](t) * idle : 0
      const z = idleOffset ? idleOffset[2](t) * idle : 0
      this.joints[joint].rotation.set(base[0] + x, base[1] + y, base[2] + z)
    }

    this.root.position.set(
      this.currentOffset[0],
      this.currentOffset[1] + breath * 0.0022,
      this.currentOffset[2],
    )
    this.root.rotation.set(
      this.currentRootRotation[0],
      this.currentRootRotation[1],
      this.currentRootRotation[2],
    )
  }
}

type IdleLayer = readonly [
  (t: number) => number,
  (t: number) => number,
  (t: number) => number,
]

/**
 * Additive idle layers in radians. Each joint gets three tiny functions of
 * time; keeping them in one table makes the motion easy to tune.
 */
const IDLE_OFFSETS: Partial<Record<keyof CharacterJoints, IdleLayer>> = {
  spine: [
    (t) => 0.011 * Math.sin(t * BREATH_SPEED),
    (t) => 0.012 * Math.sin(t * 0.5),
    (t) => 0.006 * Math.sin(t * 0.5 + 0.4),
  ],
  head: [
    (t) => 0.008 * Math.sin(t * 0.8 + 0.6),
    (t) => 0.042 * Math.sin(t * 0.42 + 0.3),
    (t) => 0.012 * Math.sin(t * 0.55),
  ],
  shoulderL: [
    (t) => 0.008 * Math.sin(t * 0.7),
    () => 0,
    (t) => 0.014 * Math.sin(t * BREATH_SPEED),
  ],
  shoulderR: [
    (t) => 0.008 * Math.sin(t * 0.7 + 0.4),
    () => 0,
    (t) => -0.014 * Math.sin(t * BREATH_SPEED),
  ],
  elbowL: [(t) => 0.02 * Math.sin(t * 0.6 + 0.2), () => 0, () => 0],
  elbowR: [(t) => 0.02 * Math.sin(t * 0.62 + 1.1), () => 0, () => 0],
  wristL: [(t) => 0.015 * Math.sin(t * 0.6), () => 0, () => 0],
  wristR: [(t) => 0.015 * Math.sin(t * 0.58 + 0.7), () => 0, () => 0],
  hips: [() => 0, () => 0, (t) => 0.004 * Math.sin(t * 0.5)],
}
