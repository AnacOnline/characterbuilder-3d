import { Group, SphereGeometry, type Object3D } from 'three'
import type { CharacterConfig } from '../../types'
import { createLatheGeometry, createLimbGeometry } from '../geometry'
import type { BodyMetrics, CharacterJoints, MaterialSet } from '../types'
import { sculptBust, tuckPelvis, type PartFactory } from './helpers'
import { buildShoe } from './outfit'
import { samplePelvisProfile, sampleTorsoProfile } from './profiles'

export interface BodyBuildResult {
  root: Group
  joints: CharacterJoints
}

/**
 * Build the articulated body skeleton and its skin geometry. Garments, head
 * and hair are layered on afterwards by `buildCharacter`.
 *
 * Hierarchy (joint origins in local coordinates):
 *   root ─ hips ─┬ legL ─ kneeL ─ ankleL
 *                ├ legR ─ kneeR ─ ankleR
 *                └ spine ─┬ shoulderL ─ elbowL ─ wristL
 *                         ├ shoulderR ─ elbowR ─ wristR
 *                         └ head
 */
export function buildBody(
  factory: PartFactory,
  m: BodyMetrics,
  config: CharacterConfig,
  materials: MaterialSet,
): BodyBuildResult {
  const root = new Group()
  root.name = 'Character'
  root.scale.setScalar(m.heightScale)

  /* --------------------------------- Hips --------------------------------- */

  const hips = factory.group(root, [0, m.hipJointY, 0], 'hips')
  const pelvisGeometry = createLatheGeometry(samplePelvisProfile(m, 32), 44)
  tuckPelvis(pelvisGeometry, m)
  factory.add(hips, pelvisGeometry, materials.skin, {
    position: [0, -m.hipJointY, 0],
    scale: [m.hipHalfWidth, 1, m.hipHalfDepth],
  })

  /* --------------------------------- Legs --------------------------------- */

  const hipToKnee = m.hipJointY - m.kneeY
  const kneeToAnkle = m.kneeY - m.ankleY

  const buildLeg = (
    side: 1 | -1,
    names: { leg: string; knee: string; ankle: string },
  ): { leg: Object3D; knee: Object3D; ankle: Object3D } => {
    const leg = factory.group(hips, [side * m.hipJointX, 0, 0], names.leg)
    factory.add(
      leg,
      createLimbGeometry({
        length: hipToKnee,
        topRadius: m.thighTopR,
        bottomRadius: m.thighBottomR,
        bulge: 0.007,
        bulgePosition: 0.62,
        bulgeWidth: 0.27,
      }),
      materials.skin,
    )

    const knee = factory.group(leg, [0, -hipToKnee, 0], names.knee)
    factory.add(
      knee,
      createLimbGeometry({
        length: kneeToAnkle,
        topRadius: m.calfTopR,
        bottomRadius: m.calfBottomR,
        bulge: 0.012,
        bulgePosition: 0.66,
        bulgeWidth: 0.2,
      }),
      materials.skin,
    )

    const ankle = factory.group(knee, [0, -kneeToAnkle, 0], names.ankle)
    buildShoe(factory, ankle, m, config, materials)
    return { leg, knee, ankle }
  }

  const leftLeg = buildLeg(1, { leg: 'legL', knee: 'kneeL', ankle: 'ankleL' })
  const rightLeg = buildLeg(-1, { leg: 'legR', knee: 'kneeR', ankle: 'ankleR' })

  /* -------------------------------- Torso --------------------------------- */

  const spine = factory.group(hips, [0, m.waistY - m.hipJointY, 0], 'spine')
  const torsoGeometry = createLatheGeometry(sampleTorsoProfile(m, 44), 44)
  sculptBust(torsoGeometry, m)
  factory.add(spine, torsoGeometry, materials.skin, {
    position: [0, -m.waistY, 0],
    scale: [m.chestHalfWidth, 1, m.chestHalfDepth],
  })

  // Neck: flares into the collarbones and reaches up inside the head so the
  // seam stays hidden when the head turns.
  const neckTop = m.headPivotY + m.headHeight * 0.28
  const neckBottom = m.neckBaseY - 0.03
  factory.add(
    spine,
    createLimbGeometry({
      length: neckTop - neckBottom,
      topRadius: m.neckRadius * 0.92,
      bottomRadius: m.neckRadius * 1.25,
      bulge: 0.003,
      bulgePosition: 0.25,
      bulgeWidth: 0.3,
      radialSegments: 28,
      shaftSegments: 10,
    }),
    materials.skin,
    { position: [0, neckTop - m.waistY, 0] },
  )

  /* --------------------------------- Arms --------------------------------- */

  const shoulderX = m.shoulderHalfWidth * 0.88

  const buildArm = (
    side: 1 | -1,
    names: { shoulder: string; elbow: string; wrist: string },
  ): { shoulder: Object3D; elbow: Object3D; wrist: Object3D } => {
    // The shoulder joint sits below the trapezius line so the rounded arm cap
    // tops out at the shoulder silhouette instead of above it.
    const jointY = m.shoulderY - m.upperArmTopR * 0.6 - m.waistY
    const shoulder = factory.group(spine, [side * shoulderX, jointY, 0], names.shoulder)
    factory.add(
      shoulder,
      createLimbGeometry({
        length: m.upperArmLength,
        topRadius: m.upperArmTopR,
        bottomRadius: m.upperArmBottomR,
        bulge: 0.0045,
        bulgePosition: 0.6,
        bulgeWidth: 0.32,
      }),
      materials.skin,
    )

    const elbow = factory.group(shoulder, [0, -m.upperArmLength, 0], names.elbow)
    factory.add(
      elbow,
      createLimbGeometry({
        length: m.forearmLength,
        topRadius: m.forearmTopR,
        bottomRadius: m.forearmBottomR,
        bulge: 0.0035,
        bulgePosition: 0.7,
        bulgeWidth: 0.24,
      }),
      materials.skin,
    )

    const wrist = factory.group(elbow, [0, -m.forearmLength, 0], names.wrist)
    const hs = m.handScale
    // Palm: thin along X (palms face the body when arms hang at the sides).
    factory.add(wrist, new SphereGeometry(1, 22, 16), materials.skin, {
      position: [0, -0.052 * hs, 0],
      scale: [0.017 * hs, 0.052 * hs, 0.031 * hs],
    })
    // Thumb sits on the front (+Z) edge of the palm.
    factory.add(wrist, new SphereGeometry(1, 16, 12), materials.skin, {
      position: [-side * 0.004 * hs, -0.036 * hs, 0.026 * hs],
      rotation: [-0.35, 0, side * 0.18],
      scale: [0.011 * hs, 0.026 * hs, 0.012 * hs],
    })
    return { shoulder, elbow, wrist }
  }

  const leftArm = buildArm(1, { shoulder: 'shoulderL', elbow: 'elbowL', wrist: 'wristL' })
  const rightArm = buildArm(-1, { shoulder: 'shoulderR', elbow: 'elbowR', wrist: 'wristR' })

  /* --------------------------------- Head --------------------------------- */

  const head = factory.group(spine, [0, m.headPivotY - m.waistY, 0], 'head')

  const joints: CharacterJoints = {
    hips,
    spine,
    head,
    shoulderL: leftArm.shoulder,
    elbowL: leftArm.elbow,
    wristL: leftArm.wrist,
    shoulderR: rightArm.shoulder,
    elbowR: rightArm.elbow,
    wristR: rightArm.wrist,
    legL: leftLeg.leg,
    kneeL: leftLeg.knee,
    ankleL: leftLeg.ankle,
    legR: rightLeg.leg,
    kneeR: rightLeg.knee,
    ankleR: rightLeg.ankle,
  }

  return { root, joints }
}
