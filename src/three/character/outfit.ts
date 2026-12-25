import {
  CapsuleGeometry,
  CatmullRomCurve3,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Object3D,
} from 'three'
import { clamp, lerp } from '../../utils'
import type { CharacterConfig } from '../../types'
import { createGarmentTubeGeometry, createLatheGeometry } from '../geometry'
import type { BodyMetrics, CharacterJoints, MaterialSet } from '../types'
import { sculptBust, tuckPelvis, type PartFactory } from './helpers'
import { createTorsoCurve, sampleHipGarmentProfile, samplePelvisGarment, sampleTorsoOverlay, torsoUAtY, torsoUpperYForRadius } from './profiles'

/**
 * A-line skirt built as a flared lathe around the pelvis. Attached to the
 * `hips` group (origin at the hip joint height).
 */
export function addSkirt(factory: PartFactory, hips: Object3D, m: BodyMetrics, materials: MaterialSet): void {
  const rWaist = clamp(m.waistHalfWidth / m.hipHalfWidth, 0.42, 0.95)
  const hemY = m.waistY - 0.43
  const hipY = m.hipJointY
  // The waistband follows the pelvis profile with ease, then flares into the
  // A-line skirt from the hip down.
  const waistband = samplePelvisGarment(m, hipY + 0.012, m.waistY + 0.002, 0.036)
  const control = [
    new Vector2(hemY, 1.25), // inner hem lip (fabric thickness)
    new Vector2(hemY - 0.012, 1.32), // outer hem bottom
    new Vector2(hemY + 0.006, 1.355), // outer hem top
    new Vector2(lerp(hemY, hipY, 0.45), lerp(1.35, 1.15, 0.45)),
    new Vector2(lerp(hemY, hipY, 0.74), 1.095),
    new Vector2(hipY, 1.075),
    ...waistband,
    new Vector2(m.waistY + 0.02, rWaist + 0.02),
  ]
  const points = new SplineCurve(control)
    .getSpacedPoints(34)
    .map((p) => [Math.max(0.001, p.y), p.x] as const)

  const geometry = createLatheGeometry(points, 48)
  factory.add(hips, geometry, materials.bottom, {
    position: [0, -m.hipJointY, 0],
    scale: [m.hipHalfWidth, 1, m.hipHalfDepth],
  })
}

/**
 * Tank-top straps draped on the torso surface: each strap climbs the chest,
 * crosses the shoulder ridge and runs down the back to the garment's top edge.
 * Attached to the `spine` group (origin at the waist).
 */
export function addTankStraps(factory: PartFactory, spine: Object3D, m: BodyMetrics, materials: MaterialSet): void {
  const curve = createTorsoCurve(m)
  const xNorm = 0.62
  const yStart = m.chestY + 0.04
  const yRidge = torsoUpperYForRadius(curve, m, xNorm) ?? m.neckBaseY - 0.012
  const samples = 8
  const tubeRadius = 0.0115

  for (const side of [1, -1] as const) {
    const x = side * xNorm * m.chestHalfWidth
    const front: Array<[number, number, number]> = []
    for (let i = 0; i < samples; i++) {
      const y = lerp(yStart, yRidge, i / samples)
      const r = curve.getPointAt(torsoUAtY(curve, y)).y
      const zNorm = Math.sqrt(Math.max(0, r * r - xNorm * xNorm))
      front.push([x, y - m.waistY, zNorm * m.chestHalfDepth])
    }
    const top: [number, number, number] = [x, yRidge - m.waistY, 0]
    const back = [...front].reverse().map(([px, py, pz]) => [px, py, -pz] as [number, number, number])
    const path = [...front, top, ...back]
    const points = path.map(([px, py, pz]) => new Vector3(px, py, pz))
    const strapCurve = new CatmullRomCurve3(points, false, 'centripetal')
    const tube = new TubeGeometry(strapCurve, 36, tubeRadius, 10, false)
    factory.add(spine, tube, materials.top)
    // Close the tube ends tucked into the tank body.
    for (const end of [points[0]!, points[points.length - 1]!]) {
      factory.add(spine, new SphereGeometry(tubeRadius, 12, 10), materials.top, {
        position: [end.x, end.y, end.z],
      })
    }
  }
}

/**
 * Feet and footwear. Attached to the `ankle` group whose origin is the ankle
 * joint; the floor sits at local `y = -ankleY`.
 */
export function buildShoe(
  factory: PartFactory,
  ankle: Object3D,
  m: BodyMetrics,
  config: CharacterConfig,
  materials: MaterialSet,
): void {
  const style = config.outfit.shoes
  const floorY = -m.ankleY
  const isBare = style === 'barefoot'
  const hasSole = !isBare
  const soleHeight = hasSole ? 0.026 : 0
  const upperMaterial = isBare ? materials.skin : materials.shoe
  const widthScale = 0.92 + 0.08 * m.limbScale
  const upperCenterY = floorY + soleHeight + 0.03

  if (hasSole) {
    // Rounded sole: capsule lying along Z (local Y → world Z after rotation.x = π/2).
    const sole = new CapsuleGeometry(0.02, 0.132, 4, 14)
    factory.add(ankle, sole, materials.sole, {
      position: [0, floorY + 0.013, 0.058],
      rotation: [Math.PI / 2, 0, 0],
      scale: [2.3 * widthScale, 1.128, 0.65],
    })
  }

  // Foot upper (skin when barefoot, shoe colour otherwise).
  factory.add(ankle, new SphereGeometry(1, 28, 20), upperMaterial, {
    position: [0, upperCenterY, 0.058],
    scale: [0.047 * widthScale, 0.044, 0.105],
  })

  if (isBare) {
    // Toe bump so barefoot feet read as feet.
    factory.add(ankle, new SphereGeometry(1, 18, 12), materials.skin, {
      position: [0, floorY + 0.02, 0.15],
      scale: [0.041 * widthScale, 0.021, 0.03],
    })
    return
  }

  if (style === 'sneakers') {
    // Rubber toe cap.
    factory.add(ankle, new SphereGeometry(1, 20, 14), materials.sole, {
      position: [0, upperCenterY - 0.009, 0.138],
      scale: [0.041 * widthScale, 0.027, 0.032],
    })
    return
  }

  // Boots: shaft wrapping the lower calf + a cuff ring. The shaft sits close
  // to the calf so trouser legs drape cleanly over it.
  const shaftLength = 0.17
  const topLocalY = 0.13
  const ratio = clamp(topLocalY / m.calfLength, 0.12, 0.75)
  const calfRadiusAtTop = lerp(m.calfBottomR, m.calfTopR, ratio)
  const topRadius = calfRadiusAtTop + 0.008
  const shaft = createGarmentTubeGeometry({
    length: shaftLength,
    topRadius,
    bottomRadius: 0.052 * widthScale,
    bulge: 0.002,
    bulgePosition: 0.3,
    thickness: 0.011,
    radialSegments: 26,
  })
  factory.add(ankle, shaft, materials.shoe, { position: [0, topLocalY, -0.002] })

  factory.add(ankle, new TorusGeometry(topRadius, 0.005, 10, 26), materials.sole, {
    position: [0, topLocalY + 0.001, -0.002],
    rotation: [Math.PI / 2, 0, 0],
  })
  // Reinforced toe cap.
  factory.add(ankle, new SphereGeometry(1, 20, 14), materials.sole, {
    position: [0, upperCenterY - 0.008, 0.14],
    scale: [0.042 * widthScale, 0.03, 0.032],
  })
}

/** Attach every garment layer selected by the current configuration. */
export function addOutfit(
  factory: PartFactory,
  joints: CharacterJoints,
  m: BodyMetrics,
  config: CharacterConfig,
  materials: MaterialSet,
): void {
  const { spine, hips, shoulderL, shoulderR, elbowL, elbowR, legL, legR, kneeL, kneeR } = joints
  const { topStyle, bottomStyle } = config.outfit
  const torsoScale = [m.chestHalfWidth, 1, m.chestHalfDepth] as const
  const torsoOffsetY = -m.waistY

  /* ---------------------------------- Top --------------------------------- */

  const addTorsoOverlay = (yStart: number, yEnd: number, offset: number, segments = 32): void => {
    const geometry = createLatheGeometry(sampleTorsoOverlay(m, yStart, yEnd, offset, segments), 44)
    sculptBust(geometry, m, 0.22)
    factory.add(spine, geometry, materials.top, {
      position: [0, torsoOffsetY, 0],
      scale: [torsoScale[0], torsoScale[1], torsoScale[2]],
    })
  }

  if (topStyle === 'tank') {
    // Starts below the waistband and rolls inward, so the hem hides inside
    // the bottoms while the garment lies outside them above the waistband.
    addTorsoOverlay(m.waistY - 0.032, m.chestY + 0.046, 0.1)
    addTankStraps(factory, spine, m, materials)
  } else if (topStyle === 'tee' || topStyle === 'long-sleeve') {
    addTorsoOverlay(m.waistY - 0.032, m.neckBaseY - 0.004, 0.118)
    // Rolled collar ring around the neck opening.
    factory.add(spine, new TorusGeometry(m.neckRadius * 1.18, 0.0115, 12, 36), materials.top, {
      position: [0, m.neckBaseY - 0.004 - m.waistY, 0.001],
      rotation: [Math.PI / 2, 0, 0],
    })

    const isLong = topStyle === 'long-sleeve'
    // Rounded set-in sleeve head covering the deltoid cap of the arm limb.
    const sleeveHead = m.upperArmTopR + 0.0095
    for (const [shoulder, elbow] of [
      [shoulderL, elbowL],
      [shoulderR, elbowR],
    ] as const) {
      factory.add(
        shoulder,
        new SphereGeometry(1, 24, 18),
        materials.top,
        { scale: [sleeveHead, sleeveHead, sleeveHead] },
      )
      if (isLong) {
        factory.add(
          shoulder,
          createGarmentTubeGeometry({
            length: m.upperArmLength - 0.004,
            topRadius: m.upperArmTopR + 0.008,
            bottomRadius: m.upperArmBottomR + 0.008,
            bulge: 0.003,
            bulgePosition: 0.58,
            thickness: 0.009,
          }),
          materials.top,
        )
        factory.add(
          elbow,
          createGarmentTubeGeometry({
            length: m.forearmLength - 0.014,
            topRadius: m.forearmTopR + 0.007,
            bottomRadius: m.forearmBottomR + 0.006,
            bulge: 0.002,
            bulgePosition: 0.65,
            thickness: 0.008,
          }),
          materials.top,
        )
      } else {
        factory.add(
          shoulder,
          createGarmentTubeGeometry({
            length: m.upperArmLength * 0.37,
            topRadius: m.upperArmTopR + 0.011,
            bottomRadius: m.upperArmBottomR + 0.012,
            bulge: 0.003,
            bulgePosition: 0.55,
            thickness: 0.009,
          }),
          materials.top,
        )
      }
    }
  }

  /* -------------------------------- Bottom -------------------------------- */

  const addHipGarment = (): void => {
    const geometry = createLatheGeometry(sampleHipGarmentProfile(m, 36), 48)
    // Same depth tuck as the skin pelvis so the fabric keeps its clearance
    // while flowing into the thigh tubes instead of bulging between the legs.
    tuckPelvis(geometry, m)
    factory.add(hips, geometry, materials.bottom, {
      position: [0, -m.hipJointY, 0],
      scale: [m.hipHalfWidth, 1, m.hipHalfDepth],
    })
  }

  if (bottomStyle === 'skirt') {
    addSkirt(factory, hips, m, materials)
    return
  }

  const hipToKnee = m.hipJointY - m.kneeY
  const kneeToAnkle = m.kneeY - m.ankleY

  if (bottomStyle === 'shorts') {
    addHipGarment()
    const length = m.thighLength * 0.5
    for (const leg of [legL, legR]) {
      factory.add(
        leg,
        createGarmentTubeGeometry({
          length,
          topRadius: m.thighTopR + 0.007,
          bottomRadius: lerp(m.thighTopR, m.thighBottomR, 0.5) + 0.015,
          bulge: 0.003,
          bulgePosition: 0.58,
          thickness: 0.009,
          radialSegments: 28,
        }),
        materials.bottom,
        { position: [0, 0.006, 0] },
      )
    }
    return
  }

  // Full-length trousers.
  addHipGarment()

  for (const leg of [legL, legR]) {
    factory.add(
      leg,
      createGarmentTubeGeometry({
        length: hipToKnee + 0.018,
        topRadius: m.thighTopR + 0.0045,
        bottomRadius: m.thighBottomR + 0.012,
        bulge: 0.004,
        bulgePosition: 0.6,
        bulgeWidth: 0.3,
        thickness: 0.009,
        radialSegments: 28,
        segments: 14,
      }),
      materials.bottom,
      { position: [0, 0.006, 0] },
    )
  }

  for (const knee of [kneeL, kneeR]) {
    factory.add(
      knee,
      createGarmentTubeGeometry({
        length: kneeToAnkle - 0.05,
        topRadius: m.calfTopR + 0.01,
        bottomRadius: m.calfBottomR + 0.027,
        bulge: 0.004,
        bulgePosition: 0.66,
        bulgeWidth: 0.24,
        thickness: 0.009,
        radialSegments: 28,
        segments: 14,
      }),
      materials.bottom,
      { position: [0, 0.014, 0] },
    )
  }
}
