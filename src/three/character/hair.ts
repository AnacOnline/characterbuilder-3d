import {
  CatmullRomCurve3,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Object3D,
} from 'three'
import type { CharacterConfig, HairStyle } from '../../types'
import { clamp, lerp } from '../../utils'
import { createHairCurtainGeometry, createHairShellGeometry } from '../geometry'
import type { BodyMetrics, MaterialSet } from '../types'
import type { PartFactory } from './helpers'
import { sampleHeadProfile } from './profiles'

interface ShellSpec {
  frontLine: number
  backLine: number
  lift: number
  crownLift: number
}

/** Hairline + volume per style, measured in head height fractions. */
const SHELL_SPECS: Record<Exclude<HairStyle, 'bald'>, ShellSpec> = {
  short: { frontLine: 0.82, backLine: 0.38, lift: 0.055, crownLift: 0.03 },
  bob: { frontLine: 0.79, backLine: 0.33, lift: 0.06, crownLift: 0.032 },
  long: { frontLine: 0.79, backLine: 0.33, lift: 0.06, crownLift: 0.032 },
  bun: { frontLine: 0.84, backLine: 0.4, lift: 0.05, crownLift: 0.024 },
  ponytail: { frontLine: 0.84, backLine: 0.4, lift: 0.045, crownLift: 0.022 },
}

/** Linear sampler for the normalized head radius at a height fraction. */
function createHeadRadiusAt(m: BodyMetrics): (heightFraction: number) => number {
  const samples = sampleHeadProfile(m, 44)
  return (heightFraction: number) => {
    const y = clamp(heightFraction, 0, 1) * m.headHeight
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1]!
      const b = samples[i]!
      if (y <= b.y) {
        const span = b.y - a.y
        const t = span > 1e-6 ? clamp((y - a.y) / span, 0, 1) : 0
        return lerp(a.x, b.x, t)
      }
    }
    return 0
  }
}

interface CurtainSpec {
  /** Top edge height above the head centre (fraction of head height). */
  topAbove: number
  /** Hem drop below the head centre (fraction of head height). */
  hemBelow: number
  startAngle: number
  flare: number
  radiusX: number
  radiusZ: number
}

function addCurtain(
  factory: PartFactory,
  head: Object3D,
  m: BodyMetrics,
  cy: number,
  materials: MaterialSet,
  spec: CurtainSpec,
): void {
  const topY = cy + m.headHeight * spec.topAbove
  const hemY = cy - m.headHeight * spec.hemBelow
  const geometry = createHairCurtainGeometry({
    radiusX: m.headHalfWidth * spec.radiusX,
    radiusZ: m.headHalfDepth * spec.radiusZ,
    length: topY - hemY,
    startAngle: spec.startAngle,
    flare: spec.flare,
    segmentsAround: 36,
    segmentsDown: 16,
  })
  factory.add(head, geometry, materials.hair, { position: [0, topY, 0] })
}

/**
 * Hair for the chosen style. Everything is parented to the `head` joint so it
 * follows head rotations. The shell wraps the real head profile with a shaped
 * hairline; curtains, buns, ties and fringes layer on top.
 */
export function buildHair(
  factory: PartFactory,
  head: Object3D,
  m: BodyMetrics,
  config: CharacterConfig,
  materials: MaterialSet,
): void {
  const style = config.appearance.hairStyle
  if (style === 'bald') return

  const hw = m.headHalfWidth
  const hd = m.headHalfDepth
  const hh = m.headHeight
  const cy = m.headCenterY - m.headPivotY
  const radiusAt = createHeadRadiusAt(m)
  const shellSpec = SHELL_SPECS[style]

  // Base hair shell following the scalp.
  const shell = createHairShellGeometry({
    halfWidth: hw,
    halfHeight: hh / 2,
    halfDepth: hd,
    radiusAt,
    ...shellSpec,
  })
  factory.add(head, shell, materials.hair, { position: [0, cy, 0] })

  if (style === 'short') {
    // Soft, side-swept quiff sitting on the crown of the shell.
    factory.add(head, new SphereGeometry(1, 24, 16), materials.hair, {
      position: [0.006, cy + hh * 0.485, hd * 0.16],
      rotation: [-0.28, 0.14, -0.07],
      scale: [hw * 0.56, hh * 0.105, hd * 0.46],
    })
    return
  }

  if (style === 'bob') {
    addCurtain(factory, head, m, cy, materials, {
      topAbove: 0.24,
      hemBelow: 0.6,
      startAngle: 1.08,
      flare: 0.055,
      radiusX: 1.065,
      radiusZ: 1.07,
    })
    return
  }

  if (style === 'long') {
    addCurtain(factory, head, m, cy, materials, {
      topAbove: 0.24,
      hemBelow: 1.38,
      startAngle: 1.02,
      flare: 0.12,
      radiusX: 1.065,
      radiusZ: 1.075,
    })
    return
  }

  if (style === 'bun') {
    const bx = 0
    const by = cy + hh * 0.38
    const bz = -hd * 0.97
    factory.add(head, new SphereGeometry(1, 24, 18), materials.hair, {
      position: [bx, by, bz],
      rotation: [0.35, 0, 0],
      scale: [0.059, 0.057, 0.059],
    })
    // Hair tie around the base of the bun.
    factory.add(head, new TorusGeometry(0.039, 0.0095, 10, 26), materials.hairTie, {
      position: [0, cy + hh * 0.33, -hd * 0.86],
      rotation: [0.56, 0, 0],
    })
    return
  }

  // Ponytail: curved tube falling from the upper back of the head + hair tie.
  const start = new Vector3(0, cy + hh * 0.3, -hd * 0.88)
  const curve = new CatmullRomCurve3(
    [
      start,
      new Vector3(0, cy + hh * 0.27, -hd * 1.24),
      new Vector3(0, cy + hh * 0.05, -hd * 1.46),
      new Vector3(0, cy - hh * 0.3, -hd * 1.43),
      new Vector3(0, cy - hh * 0.64, -hd * 1.24),
    ],
    false,
    'centripetal',
  )
  factory.add(head, new TubeGeometry(curve, 30, 0.031, 12, false), materials.hair)
  const tip = curve.getPoint(1)
  factory.add(head, new SphereGeometry(1, 18, 14), materials.hair, {
    position: [tip.x, tip.y, tip.z],
    scale: [0.027, 0.036, 0.027],
  })
  factory.add(head, new TorusGeometry(0.036, 0.0105, 10, 26), materials.hairTie, {
    position: [0, cy + hh * 0.275, -hd * 1.04],
    rotation: [0.42, 0, 0],
  })
}
