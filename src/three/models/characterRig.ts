import {
  Bone,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
  type BufferGeometry,
  type Mesh,
  type Object3D,
} from 'three'
import type { ModelId } from '../../types'
import { clamp } from '../../utils'
import { getMeshKind } from './modelAssets'

/**
 * Procedural humanoid rigs for both GLB bases.
 *
 * - The male GLB ships with a 66-bone Mixamo skeleton, so its rig drives the
 *   existing bones around stored rest quaternions.
 * - The female GLB is a static T-pose. `createFemaleRig` bakes each mesh into
 *   normalised root space, generates a compact humanoid skeleton and converts
 *   the meshes into four-influence skinned meshes (eyes follow the head).
 *
 * Both rigs use the same pose specification: every bone receives a rotation
 * expressed in the character's root axes (X = model left, Y = up, Z = front),
 * converted into the bone's parent-rest frame before it is applied. That makes
 * one procedural gait definition behave the same on either skeleton.
 */

/** Blend weight per scripted motion (0 = shipped rest pose, 1 = full motion). */
export interface RigPose {
  walk: number
  run: number
  turn: number
  circulate: number
  /** Gait cycle phase in radians (2π = one full stride, two steps). */
  phase: number
}

/** A rig bundled with the root object that should be added to the model pivot. */
export interface ModelRig {
  readonly root: Object3D
  apply(pose: RigPose): void
  dispose(): void
}

const RIG_KEYS = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'rightShoulder',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
] as const

type RigKey = (typeof RIG_KEYS)[number]
type BoneMap = Partial<Record<RigKey, Bone>>

const BONE_INDEX = Object.fromEntries(RIG_KEYS.map((key, index) => [key, index])) as Record<
  RigKey,
  number
>

/* -------------------------------------------------------------------------- */
/*  Gait styles                                                               */
/* -------------------------------------------------------------------------- */

interface GaitStyle {
  /** Peak upper-leg swing around X (radians). */
  legSwing: number
  /** Constant knee flex (radians, knees always bend a little, never hyperextend). */
  kneeBase: number
  /** Extra knee flex during the swing phase (radians). */
  kneeAmp: number
  /** How far the arms lower from the shipped T-pose (radians, about Z). */
  armDown: number
  /** Peak upper-arm swing around X (radians). */
  armSwing: number
  /** Constant elbow flex (radians). */
  elbowBase: number
  /** Extra elbow flex on the forward swing (radians). */
  elbowAmp: number
  /** Hip counter-yaw amplitude (radians, about Y). */
  hipYaw: number
  /** Chest yaw amplitude (radians, about Y). */
  chestYaw: number
  /** Constant chest lead into a left turn (radians, about Y). */
  yawBias: number
  /** Forward torso lean (radians, about X, shared by spine + chest). */
  torsoLean: number
  /** Side torso lean (radians, about Z; negative leans left). */
  torsoRoll: number
  /** Hip sway amplitude (radians, about Z). */
  hipRoll: number
  /** Vertical hips bounce peak (world units, only upward from rest). */
  bobAmp: number
  /** Lateral hips weight-shift amplitude (world units). */
  swayAmp: number
  /** Toe lift during swing (radians, about X). */
  toeLift: number
  /** Share of parent leg rotation cancelled at the ankle (0–1). */
  footComp: number
}

const GAIT_STYLES: Record<'walk' | 'run' | 'turn' | 'circulate', GaitStyle> = {
  walk: {
    legSwing: 0.46,
    kneeBase: 0.07,
    kneeAmp: 0.62,
    armDown: 1.24,
    armSwing: 0.38,
    elbowBase: 0.24,
    elbowAmp: 0.2,
    hipYaw: 0.1,
    chestYaw: 0.16,
    yawBias: 0,
    torsoLean: 0.055,
    torsoRoll: 0,
    hipRoll: 0.035,
    bobAmp: 0.022,
    swayAmp: 0.022,
    toeLift: 0.16,
    footComp: 0.72,
  },
  run: {
    legSwing: 0.82,
    kneeBase: 0.2,
    kneeAmp: 1.22,
    armDown: 1.28,
    armSwing: 0.72,
    elbowBase: 1.15,
    elbowAmp: 0.32,
    hipYaw: 0.15,
    chestYaw: 0.24,
    yawBias: 0,
    torsoLean: 0.19,
    torsoRoll: 0,
    hipRoll: 0.045,
    bobAmp: 0.05,
    swayAmp: 0.016,
    toeLift: 0.28,
    footComp: 0.65,
  },
  turn: {
    legSwing: 0.3,
    kneeBase: 0.1,
    kneeAmp: 0.86,
    armDown: 1.12,
    armSwing: 0.26,
    elbowBase: 0.42,
    elbowAmp: 0.18,
    hipYaw: 0.12,
    chestYaw: 0.22,
    yawBias: 0.14,
    torsoLean: 0.04,
    torsoRoll: -0.075,
    hipRoll: 0.04,
    bobAmp: 0.028,
    swayAmp: 0.018,
    toeLift: 0.18,
    footComp: 0.65,
  },
  circulate: {
    legSwing: 0.42,
    kneeBase: 0.08,
    kneeAmp: 0.58,
    armDown: 1.2,
    armSwing: 0.34,
    elbowBase: 0.3,
    elbowAmp: 0.18,
    hipYaw: 0.09,
    chestYaw: 0.14,
    yawBias: 0.1,
    torsoLean: 0.08,
    torsoRoll: -0.1,
    hipRoll: 0.035,
    bobAmp: 0.02,
    swayAmp: 0.018,
    toeLift: 0.16,
    footComp: 0.72,
  },
}

/* -------------------------------------------------------------------------- */
/*  Shared pose maths                                                         */
/* -------------------------------------------------------------------------- */

interface BoneRecord {
  bone: Bone
  restQuat: Quaternion
  parentRestQuat: Quaternion
  parentRestQuatInv: Quaternion
}

const AXIS_X = new Vector3(1, 0, 0)
const AXIS_Y = new Vector3(0, 1, 0)
const AXIS_Z = new Vector3(0, 0, 1)

/* Scratch objects shared by every rig (apply() is synchronous, one rig at a time). */
const tmpQuatA = new Quaternion()
const tmpQuatRoot = new Quaternion()
const tmpQuatDelta = new Quaternion()
const tmpVector = new Vector3()

/** out = Ry(yaw) × Rx(pitch) × Rz(roll): twist, lean forward, lean sideways. */
function composeTorso(pitch: number, yaw: number, roll: number, out: Quaternion): Quaternion {
  out.setFromAxisAngle(AXIS_Y, yaw)
  tmpQuatA.setFromAxisAngle(AXIS_X, pitch)
  out.multiply(tmpQuatA)
  tmpQuatA.setFromAxisAngle(AXIS_Z, roll)
  return out.multiply(tmpQuatA)
}

/** out = Ry(swing) × Rz(lower): lower the arm from T-pose, then swing it forward/back. */
function composeArm(swing: number, lower: number, out: Quaternion): Quaternion {
  out.setFromAxisAngle(AXIS_Y, swing)
  tmpQuatA.setFromAxisAngle(AXIS_Z, lower)
  return out.multiply(tmpQuatA)
}

/** Single-axis root-frame rotation around X (leg pitch, lean). */
function pitchQuat(angle: number, out: Quaternion): Quaternion {
  return out.setFromAxisAngle(AXIS_X, angle)
}

/** Single-axis root-frame rotation around Y (elbow flex, torso twist). */
function yawQuat(angle: number, out: Quaternion): Quaternion {
  return out.setFromAxisAngle(AXIS_Y, angle)
}

/**
 * Drives a set of bones with the shared gait pose. Subclasses only build the
 * bone map, rest data and optional extra resources.
 */
abstract class ProceduralRig implements ModelRig {
  readonly root: Object3D
  private readonly records = new Map<RigKey, BoneRecord>()
  private readonly hipsRest = new Vector3()
  private readonly hipsParentQuatInv = new Quaternion()
  private readonly hipsParentScaleInv = new Vector3(1, 1, 1)
  private readonly extraGeometries: BufferGeometry[]
  private hasHips = false
  private disposed = false

  protected constructor(root: Object3D, bones: BoneMap, extraGeometries: BufferGeometry[] = []) {
    this.root = root
    this.extraGeometries = extraGeometries

    root.updateMatrixWorld(true)
    for (const key of RIG_KEYS) {
      const bone = bones[key]
      if (!bone) continue
      const parent = bone.parent ?? root
      const parentRestQuat = new Quaternion()
      parent.getWorldQuaternion(parentRestQuat)
      this.records.set(key, {
        bone,
        restQuat: bone.quaternion.clone(),
        parentRestQuat,
        parentRestQuatInv: parentRestQuat.clone().invert(),
      })
      if (key === 'hips') {
        this.hasHips = true
        this.hipsRest.copy(bone.position)
        parent.getWorldQuaternion(this.hipsParentQuatInv).invert()
        parent.getWorldScale(tmpVector)
        this.hipsParentScaleInv.set(
          1 / Math.max(Math.abs(tmpVector.x), 1e-6),
          1 / Math.max(Math.abs(tmpVector.y), 1e-6),
          1 / Math.max(Math.abs(tmpVector.z), 1e-6),
        )
      }
    }
  }

  apply(pose: RigPose): void {
    if (this.disposed) return

    /* Always start from the shipped rest pose so unused bones stay untouched. */
    for (const record of this.records.values()) {
      record.bone.quaternion.copy(record.restQuat)
    }
    if (this.hasHips) {
      const hips = this.records.get('hips')
      hips?.bone.position.copy(this.hipsRest)
    }

    const wWalk = Math.max(0, pose.walk)
    const wRun = Math.max(0, pose.run)
    const wTurn = Math.max(0, pose.turn)
    const wCirculate = Math.max(0, pose.circulate)
    const total = wWalk + wRun + wTurn + wCirculate
    if (total <= 1e-5) return

    const alpha = clamp(total, 0, 1)
    const inv = 1 / total

    /* Blend the active styles into one gait style. */
    const style: GaitStyle = {
      legSwing: 0,
      kneeBase: 0,
      kneeAmp: 0,
      armDown: 0,
      armSwing: 0,
      elbowBase: 0,
      elbowAmp: 0,
      hipYaw: 0,
      chestYaw: 0,
      yawBias: 0,
      torsoLean: 0,
      torsoRoll: 0,
      hipRoll: 0,
      bobAmp: 0,
      swayAmp: 0,
      toeLift: 0,
      footComp: 0,
    }
    const addStyle = (weight: number, source: GaitStyle) => {
      if (weight <= 0) return
      const k = weight * inv
      for (const field of Object.keys(style) as Array<keyof GaitStyle>) {
        style[field] += source[field] * k
      }
    }
    addStyle(wWalk, GAIT_STYLES.walk)
    addStyle(wRun, GAIT_STYLES.run)
    addStyle(wTurn, GAIT_STYLES.turn)
    addStyle(wCirculate, GAIT_STYLES.circulate)

    const a = alpha
    const phase = pose.phase
    const s = Math.sin(phase)
    const c = Math.cos(phase)
    const c2 = Math.cos(phase * 2)
    const leftFlex = Math.pow(0.5 + 0.5 * c, 1.35)
    const rightFlex = Math.pow(0.5 - 0.5 * c, 1.35)

    /* Legs and feet ------------------------------------------------------- */
    const legSwing = style.legSwing * a
    const kneeBase = style.kneeBase * a
    const kneeAmp = style.kneeAmp * a
    const footComp = style.footComp
    const toeLift = style.toeLift * a
    const leftUpperX = -legSwing * s
    const rightUpperX = legSwing * s
    const leftKneeX = kneeBase + kneeAmp * leftFlex
    const rightKneeX = kneeBase + kneeAmp * rightFlex
    const leftFootX = -(leftUpperX + leftKneeX) * footComp - toeLift * leftFlex
    const rightFootX = -(rightUpperX + rightKneeX) * footComp - toeLift * rightFlex

    this.setFromRoot('leftUpperLeg', pitchQuat(leftUpperX, tmpQuatRoot))
    this.setFromRoot('rightUpperLeg', pitchQuat(rightUpperX, tmpQuatRoot))
    this.setFromRoot('leftLowerLeg', pitchQuat(leftKneeX, tmpQuatRoot))
    this.setFromRoot('rightLowerLeg', pitchQuat(rightKneeX, tmpQuatRoot))
    this.setFromRoot('leftFoot', pitchQuat(leftFootX, tmpQuatRoot))
    this.setFromRoot('rightFoot', pitchQuat(rightFootX, tmpQuatRoot))

    /* Hips and torso ------------------------------------------------------ */
    const hipYaw = style.hipYaw * a
    const chestYaw = style.chestYaw * a
    const yawBias = style.yawBias * a
    const torsoLean = style.torsoLean * a
    const torsoRoll = style.torsoRoll * a
    const hipRoll = style.hipRoll * a

    this.setFromRoot('hips', composeTorso(0, -hipYaw * s, hipRoll * s, tmpQuatRoot))
    this.setFromRoot(
      'spine',
      composeTorso(
        torsoLean * 0.42,
        chestYaw * 0.35 * s + yawBias * 0.35,
        torsoRoll * 0.4,
        tmpQuatRoot,
      ),
    )
    this.setFromRoot(
      'chest',
      composeTorso(
        torsoLean * 0.58,
        chestYaw * 0.65 * s + yawBias * 0.65,
        torsoRoll * 0.6,
        tmpQuatRoot,
      ),
    )
    // Neck + head compensate torso twist and lean so the face stays readable.
    this.setFromRoot(
      'neck',
      composeTorso(
        -torsoLean * 0.22,
        (hipYaw - chestYaw) * s * 0.35 - yawBias * 0.3,
        -torsoRoll * 0.2 - hipRoll * s * 0.2,
        tmpQuatRoot,
      ),
    )
    this.setFromRoot(
      'head',
      composeTorso(
        -torsoLean * 0.25,
        (hipYaw - chestYaw) * s * 0.65 - yawBias * 0.45,
        -torsoRoll * 0.25 - hipRoll * s * 0.25,
        tmpQuatRoot,
      ),
    )

    /* Arms ---------------------------------------------------------------- */
    const armDown = style.armDown * a
    const armSwing = style.armSwing * a
    const elbowBase = style.elbowBase * a
    const elbowAmp = style.elbowAmp * a

    // Left leg forward (s > 0) → left arm back, right arm forward.
    // At rest the arms lie along ±X, so shoulder swing and elbow flex use the
    // root Y hinge. Left-leg forward means the left arm swings back.
    this.setFromRoot('leftUpperArm', composeArm(armSwing * s, -armDown, tmpQuatRoot))
    this.setFromRoot('rightUpperArm', composeArm(-armSwing * s, armDown, tmpQuatRoot))
    this.setFromRoot(
      'leftLowerArm',
      yawQuat(-(elbowBase + elbowAmp * (0.5 - 0.5 * s)), tmpQuatRoot),
    )
    this.setFromRoot(
      'rightLowerArm',
      yawQuat(elbowBase + elbowAmp * (0.5 + 0.5 * s), tmpQuatRoot),
    )

    /* Hips translation: sway toward the stance leg and bounce without sinking. */
    if (this.hasHips) {
      const hips = this.records.get('hips')
      if (hips) {
        const sway = style.swayAmp * a * -c
        const bob = style.bobAmp * a * (0.5 + 0.5 * c2)
        tmpVector.set(sway, bob, 0).applyQuaternion(this.hipsParentQuatInv)
        tmpVector.multiply(this.hipsParentScaleInv)
        hips.bone.position.copy(this.hipsRest).add(tmpVector)
      }
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    for (const geometry of this.extraGeometries) geometry.dispose()
    this.extraGeometries.length = 0
    this.records.clear()
  }

  /** Convert a root-axis rotation into the bone's parent-rest frame and apply it. */
  private setFromRoot(key: RigKey, qRoot: Quaternion): void {
    const record = this.records.get(key)
    if (!record) return
    tmpQuatDelta
      .copy(record.parentRestQuatInv)
      .multiply(qRoot)
      .multiply(record.parentRestQuat)
    record.bone.quaternion.copy(record.restQuat).premultiply(tmpQuatDelta)
  }
}

/* -------------------------------------------------------------------------- */
/*  Male rig — drives the shipped Mixamo skeleton                             */
/* -------------------------------------------------------------------------- */

const MALE_BONE_PATTERNS: Record<RigKey, RegExp> = {
  hips: /Hips_\d+$/,
  spine: /Spine_\d+$/,
  chest: /Spine2_\d+$/,
  neck: /Neck_\d+$/,
  head: /Head_\d+$/,
  leftShoulder: /LeftShoulder_\d+$/,
  leftUpperArm: /LeftArm_\d+$/,
  leftLowerArm: /LeftForeArm_\d+$/,
  leftHand: /LeftHand_\d+$/,
  rightShoulder: /RightShoulder_\d+$/,
  rightUpperArm: /RightArm_\d+$/,
  rightLowerArm: /RightForeArm_\d+$/,
  rightHand: /RightHand_\d+$/,
  leftUpperLeg: /LeftUpLeg_\d+$/,
  leftLowerLeg: /LeftLeg_\d+$/,
  leftFoot: /LeftFoot_\d+$/,
  rightUpperLeg: /RightUpLeg_\d+$/,
  rightLowerLeg: /RightLeg_\d+$/,
  rightFoot: /RightFoot_\d+$/,
}

class MaleRig extends ProceduralRig {
  constructor(template: Object3D) {
    const bones: BoneMap = {}
    template.traverse((object) => {
      if (!('isBone' in object) || object.isBone !== true) return
      for (const key of RIG_KEYS) {
        if (bones[key]) continue
        if (MALE_BONE_PATTERNS[key].test(object.name)) {
          bones[key] = object as Bone
          break
        }
      }
    })
    super(template, bones)
  }
}

/* -------------------------------------------------------------------------- */
/*  Female rig — auto-rigs the static T-pose mesh                             */
/* -------------------------------------------------------------------------- */

const MAX_INFLUENCES = 4

/** Smoothstep on an already linear 0–1 parameter. */
function smooth01(t: number): number {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

function addBone(parent: Object3D, name: string, x: number, y: number, z: number): Bone {
  const bone = new Bone()
  bone.name = name
  bone.position.set(x, y, z)
  parent.add(bone)
  return bone
}

/**
 * Generate the compact female skeleton. Rest rotations are identity, so root
 * axes and bone axes coincide until a pose is applied. Coordinates match the
 * normalised 1.82 u base mesh (T-pose, front +Z, model left +X).
 */
function buildFemaleSkeleton(root: Group): BoneMap {
  const bones: BoneMap = {}
  const hips = addBone(root, 'Hips', 0, 0.955, 0)
  const spine = addBone(hips, 'Spine', 0, 0.135, 0.005)
  const chest = addBone(spine, 'Chest', 0, 0.17, 0)
  const neck = addBone(chest, 'Neck', 0, 0.235, 0)
  const head = addBone(neck, 'Head', 0, 0.095, 0.005)

  const leftShoulder = addBone(chest, 'LeftShoulder', 0.045, 0.21, 0)
  const leftUpperArm = addBone(leftShoulder, 'LeftUpperArm', 0.115, -0.002, 0)
  const leftLowerArm = addBone(leftUpperArm, 'LeftLowerArm', 0.24, -0.004, -0.005)
  const leftHand = addBone(leftLowerArm, 'LeftHand', 0.24, -0.004, -0.005)

  const rightShoulder = addBone(chest, 'RightShoulder', -0.045, 0.21, 0)
  const rightUpperArm = addBone(rightShoulder, 'RightUpperArm', -0.115, -0.002, 0)
  const rightLowerArm = addBone(rightUpperArm, 'RightLowerArm', -0.24, -0.004, -0.005)
  const rightHand = addBone(rightLowerArm, 'RightHand', -0.24, -0.004, -0.005)

  const leftUpperLeg = addBone(hips, 'LeftUpperLeg', 0.095, -0.015, 0)
  const leftLowerLeg = addBone(leftUpperLeg, 'LeftLowerLeg', -0.008, -0.42, -0.04)
  const leftFoot = addBone(leftLowerLeg, 'LeftFoot', -0.028, -0.425, 0.005)

  const rightUpperLeg = addBone(hips, 'RightUpperLeg', -0.095, -0.015, 0)
  const rightLowerLeg = addBone(rightUpperLeg, 'RightLowerLeg', 0.008, -0.42, -0.04)
  const rightFoot = addBone(rightLowerLeg, 'RightFoot', 0.028, -0.425, 0.005)

  bones.hips = hips
  bones.spine = spine
  bones.chest = chest
  bones.neck = neck
  bones.head = head
  bones.leftShoulder = leftShoulder
  bones.leftUpperArm = leftUpperArm
  bones.leftLowerArm = leftLowerArm
  bones.leftHand = leftHand
  bones.rightShoulder = rightShoulder
  bones.rightUpperArm = rightUpperArm
  bones.rightLowerArm = rightLowerArm
  bones.rightHand = rightHand
  bones.leftUpperLeg = leftUpperLeg
  bones.leftLowerLeg = leftLowerLeg
  bones.leftFoot = leftFoot
  bones.rightUpperLeg = rightUpperLeg
  bones.rightLowerLeg = rightLowerLeg
  bones.rightFoot = rightFoot
  return bones
}

/**
 * Distribute one vertex of the female body over the auto-rig bones.
 * Regions:
 *  - arms: lateral band (|x| > shoulder line, y 1.30–1.61) blended shoulder → upper arm → forearm → hand
 *  - legs: below the hip line, split left/right and blended upper leg → lower leg → foot
 *  - torso: hips → spine → chest → neck → head vertical chain
 * Weights always sum to 1 after `writeFemaleSkin` picks the four strongest.
 */
function computeFemaleWeights(x: number, y: number, out: Float32Array): void {
  const ax = Math.abs(x)
  const sideLeft = x >= 0
  const side = sideLeft ? 'left' : 'right'
  const key = (name: 'Shoulder' | 'UpperArm' | 'LowerArm' | 'Hand') =>
    `${side}${name}` as RigKey

  /* Torso vertical chain: hips (0.955) → spine (1.09) → chest (1.26) → neck (1.495) → head (1.59). */
  const tSpine = smooth01((y - 0.99) / 0.13)
  const tChest = smooth01((y - 1.17) / 0.15)
  const tNeck = smooth01((y - 1.475) / 0.06)
  const tHead = smooth01((y - 1.56) / 0.06)
  const wHead = tHead
  const wNeck = (1 - tHead) * tNeck
  const wChest = (1 - tHead) * (1 - tNeck) * tChest
  const wSpine = (1 - tHead) * (1 - tNeck) * (1 - tChest) * tSpine
  const wHips = (1 - tHead) * (1 - tNeck) * (1 - tChest) * (1 - tSpine)

  /* Arms: sleeve band around shoulder height, starting outside the ribcage. */
  const armBandY = smooth01((y - 1.36) / 0.05) * (1 - smooth01((y - 1.565) / 0.045))
  const armW = armBandY * smooth01((ax - 0.115) / 0.06)

  /* Legs: everything below the pelvis blend band, split left/right at the crotch. */
  const legW = 1 - smooth01((y - 0.86) / 0.17)
  const leftLegShare = smooth01((x + 0.018) / 0.036)

  /* Torso loses the arm and leg shares so every vertex weight sums to 1. */
  const torsoW = (1 - armW) * (1 - legW)
  out[BONE_INDEX.hips] += wHips * torsoW
  out[BONE_INDEX.spine] += wSpine * torsoW
  out[BONE_INDEX.chest] += wChest * torsoW
  out[BONE_INDEX.neck] += wNeck * torsoW
  out[BONE_INDEX.head] += wHead * torsoW

  /* Arm chain along |x|: shoulder (0.045) → upper arm (0.16) → elbow (0.40) → wrist (0.64) → hand. */
  if (armW > 1e-4) {
    const tUpper = smooth01((ax - 0.13) / 0.07)
    const tElbow = smooth01((ax - 0.36) / 0.08)
    const tWrist = smooth01((ax - 0.6) / 0.08)
    const wHand = tWrist
    const wLower = (1 - tWrist) * tElbow
    const wUpper = (1 - tWrist) * (1 - tElbow) * tUpper
    const wShoulder = (1 - tWrist) * (1 - tElbow) * (1 - tUpper)
    out[BONE_INDEX[key('Shoulder')]] += armW * wShoulder
    out[BONE_INDEX[key('UpperArm')]] += armW * wUpper
    out[BONE_INDEX[key('LowerArm')]] += armW * wLower
    out[BONE_INDEX[key('Hand')]] += armW * wHand
  }

  /* Leg chain down the Y axis: upper leg (0.94) → knee (0.52) → ankle (0.095). */
  if (legW > 1e-4) {
    const tLower = 1 - smooth01((y - 0.455) / 0.13)
    const tFoot = 1 - smooth01((y - 0.055) / 0.08)
    const upperShare = 1 - tLower
    const lowerShare = tLower * (1 - tFoot)
    const footShare = tLower * tFoot
    const shareLeft = legW * leftLegShare
    const shareRight = legW * (1 - leftLegShare)
    out[BONE_INDEX.leftUpperLeg] += shareLeft * upperShare
    out[BONE_INDEX.leftLowerLeg] += shareLeft * lowerShare
    out[BONE_INDEX.leftFoot] += shareLeft * footShare
    out[BONE_INDEX.rightUpperLeg] += shareRight * upperShare
    out[BONE_INDEX.rightLowerLeg] += shareRight * lowerShare
    out[BONE_INDEX.rightFoot] += shareRight * footShare
  }
}

/** Bake four-influence skin attributes into a normalised female geometry. */
function writeFemaleSkin(geometry: BufferGeometry, eyes: boolean): void {
  const position = geometry.getAttribute('position')
  const count = position.count
  const skinIndices = new Uint16Array(count * MAX_INFLUENCES)
  const skinWeights = new Float32Array(count * MAX_INFLUENCES)
  const raw = new Float32Array(RIG_KEYS.length)
  const used = new Uint8Array(RIG_KEYS.length)

  for (let i = 0; i < count; i++) {
    raw.fill(0)
    if (eyes) {
      raw[BONE_INDEX.head] = 1
    } else {
      computeFemaleWeights(position.getX(i), position.getY(i), raw)
    }

    let sum = 0
    for (let b = 0; b < raw.length; b++) sum += raw[b]
    if (sum <= 1e-6) {
      raw[BONE_INDEX.hips] = 1
      sum = 1
    }

    used.fill(0)
    for (let slot = 0; slot < MAX_INFLUENCES; slot++) {
      let best = -1
      let bestWeight = -1
      for (let b = 0; b < raw.length; b++) {
        if (used[b] === 0 && raw[b] > bestWeight) {
          bestWeight = raw[b]
          best = b
        }
      }
      const target = i * MAX_INFLUENCES + slot
      if (best >= 0 && bestWeight > 1e-6) {
        used[best] = 1
        skinIndices[target] = best
        skinWeights[target] = bestWeight / sum
      } else {
        skinIndices[target] = 0
        skinWeights[target] = 0
      }
    }
  }

  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndices, MAX_INFLUENCES))
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(skinWeights, MAX_INFLUENCES))
}

class FemaleRig extends ProceduralRig {
  constructor(template: Object3D) {
    const { root, boneMap, geometries } = convertFemaleTemplate(template)
    super(root, boneMap, geometries)
  }
}

/**
 * Rebuild the cloned female template (source mesh or one low-poly variant) as
 * skinned meshes in normalised root coordinates. The original template stays
 * untouched in the asset cache; geometry clones live only for this rig.
 */
function convertFemaleTemplate(template: Object3D): {
  root: Group
  boneMap: BoneMap
  geometries: BufferGeometry[]
} {
  template.updateMatrixWorld(true)
  // The female source arrives inside a normalising template Group; bake that
  // transform once, then keep the generated rig at identity. The male skeleton
  // stays under its original normalised root and is driven in place.
  const sourceRoot = new Group()
  sourceRoot.add(template)
  sourceRoot.updateMatrixWorld(true)

  const meshes: Mesh[] = []
  sourceRoot.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.isMesh) meshes.push(mesh)
  })

  const root = new Group()
  root.name = `${template.name || 'model-female'}-auto-rig`

  const boneMap = buildFemaleSkeleton(root)
  root.updateMatrixWorld(true)
  const skeleton = new Skeleton(RIG_KEYS.map((key) => boneMap[key]!).filter(Boolean))
  const identity = new Matrix4()
  const geometries: BufferGeometry[] = []

  for (const mesh of meshes) {
    const eyes = getMeshKind(mesh) === 'eyes'
    // applyMatrix4 moves positions and normals into normalised root space;
    // keep the source normals so the smooth body shading is unchanged.
    const geometry = mesh.geometry.clone()
    geometry.applyMatrix4(mesh.matrixWorld)
    writeFemaleSkin(geometry, eyes)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()

    const skinned = new SkinnedMesh(geometry, mesh.material)
    skinned.name = eyes ? `Eye_${mesh.name || 'mesh'}` : mesh.name || 'Body'
    skinned.castShadow = false
    skinned.receiveShadow = false
    skinned.frustumCulled = false
    skinned.bind(skeleton, identity)
    root.add(skinned)
    geometries.push(geometry)
  }

  return { root, boneMap, geometries }
}

/* -------------------------------------------------------------------------- */
/*  Factory                                                                   */
/* -------------------------------------------------------------------------- */

/** Build the procedural rig for a cloned source or low-poly template. */
export function createCharacterRig(id: ModelId, template: Object3D): ModelRig {
  return id === 'female' ? new FemaleRig(template) : new MaleRig(template)
}
