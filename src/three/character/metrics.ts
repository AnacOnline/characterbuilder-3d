import type { CharacterConfig, Gender } from '../../types'
import { clamp, sliderToSigned } from '../../utils'
import type { BodyMetrics } from '../types'

/** Base widths and radii per body type (world units, before slider morphs). */
interface GenderBase {
  shoulderHalfWidth: number
  chestHalfWidth: number
  chestHalfDepth: number
  waistHalfWidth: number
  waistHalfDepth: number
  hipHalfWidth: number
  hipHalfDepth: number
  neckRadius: number
  headHalfWidth: number
  headHalfDepth: number
  headHeight: number
  upperArmTopR: number
  upperArmBottomR: number
  forearmTopR: number
  forearmBottomR: number
  thighTopR: number
  thighBottomR: number
  calfTopR: number
  calfBottomR: number
  handScale: number
}

const BASE: Record<Gender, GenderBase> = {
  male: {
    shoulderHalfWidth: 0.212,
    chestHalfWidth: 0.192,
    chestHalfDepth: 0.125,
    waistHalfWidth: 0.142,
    waistHalfDepth: 0.1,
    hipHalfWidth: 0.158,
    hipHalfDepth: 0.112,
    neckRadius: 0.048,
    headHalfWidth: 0.103,
    headHalfDepth: 0.122,
    headHeight: 0.262,
    upperArmTopR: 0.05,
    upperArmBottomR: 0.042,
    forearmTopR: 0.043,
    forearmBottomR: 0.03,
    thighTopR: 0.082,
    thighBottomR: 0.055,
    calfTopR: 0.054,
    calfBottomR: 0.032,
    handScale: 1,
  },
  female: {
    shoulderHalfWidth: 0.172,
    chestHalfWidth: 0.165,
    chestHalfDepth: 0.112,
    waistHalfWidth: 0.112,
    waistHalfDepth: 0.086,
    hipHalfWidth: 0.18,
    hipHalfDepth: 0.128,
    neckRadius: 0.039,
    headHalfWidth: 0.097,
    headHalfDepth: 0.116,
    headHeight: 0.25,
    upperArmTopR: 0.041,
    upperArmBottomR: 0.035,
    forearmTopR: 0.036,
    forearmBottomR: 0.026,
    thighTopR: 0.088,
    thighBottomR: 0.052,
    calfTopR: 0.052,
    calfBottomR: 0.029,
    handScale: 0.9,
  },
}

/** Relative stature of each prototype before the height slider is applied. */
const STATURE: Record<Gender, number> = {
  male: 1,
  female: 0.955,
}

/** Slider sensitivity for the height slider. */
const HEIGHT_SLIDER_RANGE = 0.07

/**
 * Resolve a configuration's body sliders into concrete measurements.
 * Pure function — used by every character builder and easy to reason about.
 */
export function computeBodyMetrics(config: CharacterConfig): BodyMetrics {
  const { gender } = config
  const base = BASE[gender]
  const s = STATURE[gender]

  const tHeight = sliderToSigned(config.body.height)
  const tShoulders = sliderToSigned(config.body.shoulders)
  const tChest = sliderToSigned(config.body.chest)
  const tWaist = sliderToSigned(config.body.waist)
  const tHips = sliderToSigned(config.body.hips)
  const tLimbs = sliderToSigned(config.body.limbs)

  const heightScale = 1 + tHeight * HEIGHT_SLIDER_RANGE
  const limbScale = 1 + tLimbs * 0.16

  /* Torso widths */
  const chestHalfWidth = base.chestHalfWidth * (1 + tChest * 0.13)
  const chestHalfDepth = base.chestHalfDepth * (1 + tChest * 0.12)
  const hipHalfWidth = base.hipHalfWidth * (1 + tHips * 0.13)
  const hipHalfDepth = base.hipHalfDepth * (1 + tHips * 0.12)

  // The waist always stays slimmer than chest and hips so the silhouette reads well.
  const waistHalfWidth = Math.min(
    base.waistHalfWidth * (1 + tWaist * 0.2),
    0.97 * Math.min(chestHalfWidth, hipHalfWidth),
  )
  const waistHalfDepth = Math.min(
    base.waistHalfDepth * (1 + tWaist * 0.18),
    0.98 * Math.min(chestHalfDepth, hipHalfDepth),
  )

  const shoulderHalfWidth = base.shoulderHalfWidth * (1 + tShoulders * 0.14 + tChest * 0.025)
  const hipJointX = hipHalfWidth * 0.5

  /* Limb radii */
  const thighTopR = Math.min(base.thighTopR * limbScale, hipHalfWidth * 0.56)
  const thighBottomR = base.thighBottomR * (0.6 + 0.4 * limbScale)
  const calfTopR = Math.min(base.calfTopR * (0.6 + 0.4 * limbScale), thighBottomR * 1.02)
  const calfBottomR = base.calfBottomR * (0.65 + 0.35 * limbScale)

  return {
    gender,
    heightScale,
    limbScale,

    ankleY: 0.095 * s,
    kneeY: 0.52 * s,
    hipJointY: 0.955 * s,
    crotchY: 0.862 * s,
    waistY: 1.085 * s,
    chestY: 1.325 * s,
    shoulderY: 1.445 * s,
    neckBaseY: 1.5 * s,
    headPivotY: 1.555 * s,
    headCenterY: 1.66 * s,

    shoulderHalfWidth,
    chestHalfWidth,
    chestHalfDepth,
    waistHalfWidth,
    waistHalfDepth,
    hipHalfWidth,
    hipHalfDepth,
    hipJointX,

    neckRadius: base.neckRadius * (1 + tLimbs * 0.04),
    headHalfWidth: base.headHalfWidth,
    headHalfDepth: base.headHalfDepth,
    headHeight: base.headHeight,

    upperArmLength: 0.285 * s,
    forearmLength: 0.255 * s,
    thighLength: 0.955 * s - 0.52 * s,
    calfLength: 0.52 * s - 0.095 * s,

    upperArmTopR: base.upperArmTopR * limbScale,
    upperArmBottomR: base.upperArmBottomR * (0.62 + 0.38 * limbScale),
    forearmTopR: Math.min(base.forearmTopR * (0.62 + 0.38 * limbScale), base.upperArmBottomR * (0.62 + 0.38 * limbScale) * 1.04),
    forearmBottomR: base.forearmBottomR * (0.65 + 0.35 * limbScale),
    thighTopR,
    thighBottomR,
    calfTopR,
    calfBottomR,
    handScale: base.handScale * (0.85 + 0.15 * limbScale),
    bustSize: gender === 'female' ? clamp(0.9 + tChest * 0.3, 0.55, 1.2) : 0,
  }
}
