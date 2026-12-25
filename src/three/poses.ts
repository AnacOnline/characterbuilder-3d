import type { PoseId } from '../types'
import { degToRad } from '../utils'
import { JOINT_NAMES, type EulerTuple, type JointName, type PoseDefinition } from './types'

/** Joint rotations in radians, one Euler triple (XYZ) per articulated joint. */
export type JointPose = Record<JointName, EulerTuple>

export interface ResolvedPose {
  /** Radians per joint. */
  rotations: JointPose
  /** World-unit translation of the character root. */
  rootOffset: EulerTuple
  /** Radians per axis for the character root. */
  rootRotation: EulerTuple
}

/**
 * Pose catalogue. Joint angles are authored in **degrees** as `[x, y, z]`
 * (pitch, yaw, roll) and resolved to radians by `resolvePose`. Root offset is
 * in world units; root rotation in degrees.
 *
 * Axes reminder: the character faces `+Z`, its left side is `+X`.
 *   - arms/legs hang along `-Y`
 *   - `+Z` roll swings the left arm/leg outward (`+X`), `-Z` for the right
 *   - `-X` swings a hanging limb forward, `+X` bends a knee backward
 *   - `+X` on the spine leans forward, `+Z` tilts the torso toward `-X`
 */
export const POSES: Record<PoseId, PoseDefinition> = {
  neutral: {
    rotations: {
      spine: [1.5, 0, 0],
      head: [-1, 0, 0],
      shoulderL: [-2, 0, 7],
      elbowL: [-7, 0, 0],
      shoulderR: [-2, 0, -7],
      elbowR: [-7, 0, 0],
      legL: [0, 0, 2.5],
      kneeL: [2, 0, 0],
      ankleL: [-1, 0, -2.5],
      legR: [0, 0, -2.5],
      kneeR: [2, 0, 0],
      ankleR: [-1, 0, 2.5],
    },
  },

  relaxed: {
    rootOffset: [-0.018, -0.004, 0],
    rotations: {
      spine: [1.5, 4, -3.5],
      head: [0.5, -7, 1.5],
      shoulderL: [-1, 0, 10],
      elbowL: [-20, 0, 0],
      wristL: [-4, 0, 0],
      shoulderR: [2, 0, -8],
      elbowR: [-8, 0, 0],
      legL: [-7, 2, 4],
      kneeL: [14, 0, 0],
      ankleL: [-7, 0, -3],
      legR: [1, -2, -3],
      kneeR: [1, 0, 0],
      ankleR: [-2, 0, 3],
    },
  },

  hero: {
    rootOffset: [0, -0.011, 0],
    rotations: {
      spine: [-3, 0, 0],
      head: [-1, 0, 0],
      shoulderL: [-4, 0, 42],
      elbowL: [-14, 0, -96],
      wristL: [0, 0, -6],
      shoulderR: [-4, 0, -42],
      elbowR: [-14, 0, 96],
      wristR: [0, 0, 6],
      legL: [0, 0, 9],
      ankleL: [0, 0, -9],
      legR: [0, 0, -9],
      ankleR: [0, 0, 9],
    },
  },

  runway: {
    rootOffset: [0.01, -0.05, 0],
    rotations: {
      spine: [-1, 7, 0],
      head: [0, -6, 0],
      shoulderL: [26, 0, 9],
      elbowL: [-16, 0, 0],
      shoulderR: [-30, 0, -9],
      elbowR: [-42, 0, 0],
      wristR: [-6, 0, 0],
      legL: [-24, 0, 3],
      kneeL: [8, 0, 0],
      ankleL: [12, 0, -3],
      legR: [18, 0, -3],
      kneeR: [24, 0, 0],
      ankleR: [10, 0, 3],
    },
  },

  wave: {
    rootOffset: [-0.012, 0, 0],
    rotations: {
      spine: [0, 6, -3.5],
      head: [2, 10, -5],
      shoulderL: [6, 0, 136],
      elbowL: [-8, 0, 46],
      wristL: [0, 0, -14],
      shoulderR: [0, 0, -8],
      elbowR: [-10, 0, 0],
      legL: [0, 0, 4],
      ankleL: [0, 0, -4],
      legR: [0, 0, -2],
      kneeR: [3, 0, 0],
      ankleR: [-2, 0, 2],
    },
  },

  tpose: {
    rotations: {
      shoulderL: [0, 0, 90],
      shoulderR: [0, 0, -90],
      legL: [0, 0, 3],
      ankleL: [0, 0, -3],
      legR: [0, 0, -3],
      ankleR: [0, 0, 3],
    },
  },
}

function zeroPose(): JointPose {
  const pose = {} as JointPose
  for (const joint of JOINT_NAMES) pose[joint] = [0, 0, 0]
  return pose
}

/** Convert a pose definition from degrees to a fully populated radian pose. */
export function resolvePose(pose: PoseDefinition): ResolvedPose {
  const rotations = zeroPose()
  for (const joint of JOINT_NAMES) {
    const degrees = pose.rotations[joint]
    if (!degrees) continue
    rotations[joint] = [degToRad(degrees[0]), degToRad(degrees[1]), degToRad(degrees[2])]
  }
  const offset = pose.rootOffset ?? [0, 0, 0]
  const root = pose.rootRotation ?? [0, 0, 0]
  return {
    rotations,
    rootOffset: [offset[0], offset[1], offset[2]],
    rootRotation: [degToRad(root[0]), degToRad(root[1]), degToRad(root[2])],
  }
}

/** Look up and resolve a pose by id. */
export function getResolvedPose(id: PoseId): ResolvedPose {
  return resolvePose(POSES[id] ?? POSES.neutral)
}

export { zeroPose }
