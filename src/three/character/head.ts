import { SphereGeometry, type Object3D } from 'three'
import type { CharacterConfig } from '../../types'
import { createLatheGeometry } from '../geometry'
import type { BodyMetrics, MaterialSet } from '../types'
import type { PartFactory } from './helpers'
import { sampleHeadProfile } from './profiles'

/**
 * Head and facial features. Attached to the `head` joint whose origin is the
 * head pivot (base of the skull); the head lathe is centred on `headCenterY`.
 */
export function buildHead(
  factory: PartFactory,
  head: Object3D,
  m: BodyMetrics,
  config: CharacterConfig,
  materials: MaterialSet,
): void {
  const cy = m.headCenterY - m.headPivotY
  const hw = m.headHalfWidth
  const hd = m.headHalfDepth
  const hh = m.headHeight
  const halfH = hh / 2
  const bottomY = cy - halfH

  /* ------------------------------- Head mesh ------------------------------ */

  factory.add(head, createLatheGeometry(sampleHeadProfile(m, 32), 44), materials.skin, {
    position: [0, bottomY, 0],
    scale: [hw, 1, hd],
  })

  /**
   * Approximate depth of the face surface at local `(x, y)` (the lathe is a
   * slightly egg-shaped ellipsoid). Used to seat eyes, nose and mouth.
   */
  const surfaceZ = (x: number, y: number): number => {
    const xn = x / hw
    const yn = (y - cy) / halfH
    return hd * Math.sqrt(Math.max(0.04, 1 - xn * xn - yn * yn))
  }

  const feminine = config.gender === 'female'
  const softness = feminine ? 0.9 : 1

  /* --------------------------------- Eyes --------------------------------- */

  const eyeX = hw * 0.395
  const eyeY = cy + hh * 0.03
  const eyeW = hw * (feminine ? 0.245 : 0.235)
  const eyeH = hh * (feminine ? 0.062 : 0.056)

  for (const side of [1, -1] as const) {
    const x = side * eyeX
    const eyeZ = surfaceZ(x, eyeY) - 0.006

    // Sclera
    factory.add(head, new SphereGeometry(1, 26, 18), materials.eyeWhite, {
      position: [x, eyeY, eyeZ],
      scale: [eyeW, eyeH, 0.0145],
    })
    // Iris
    factory.add(head, new SphereGeometry(1, 22, 16), materials.iris, {
      position: [x, eyeY, eyeZ + 0.0115],
      scale: [eyeH * 0.84, eyeH * 0.88, 0.0075],
    })
    // Pupil
    factory.add(head, new SphereGeometry(1, 18, 12), materials.pupil, {
      position: [x, eyeY, eyeZ + 0.0165],
      scale: [eyeH * 0.42, eyeH * 0.45, 0.0048],
    })
    // Catch-light
    factory.add(head, new SphereGeometry(1, 10, 8), materials.eyeWhite, {
      position: [x + eyeH * 0.22, eyeY + eyeH * 0.24, eyeZ + 0.0205],
      scale: [eyeH * 0.14, eyeH * 0.16, 0.003],
      castShadow: false,
    })

    // Eyebrow: slightly arched, thicker on masculine faces.
    const browY = eyeY + hh * 0.118
    const browX = x + side * eyeW * 0.06
    factory.add(head, new SphereGeometry(1, 18, 12), materials.hair, {
      position: [browX, browY, surfaceZ(browX, browY) + 0.0005],
      rotation: [0.08, side * 0.22, side * 0.09],
      scale: [hw * (feminine ? 0.25 : 0.275), hh * (feminine ? 0.017 : 0.021), 0.0085],
      castShadow: false,
    })

    // Ear
    factory.add(head, new SphereGeometry(1, 18, 14), materials.skin, {
      position: [side * hw * 0.985, cy - hh * 0.018, -0.006],
      rotation: [0, side * -0.28, side * 0.06],
      scale: [0.0135, hh * 0.128, hd * 0.165],
    })
  }

  /* --------------------------------- Nose --------------------------------- */

  const noseY = cy - hh * 0.042
  const noseZ = surfaceZ(0, noseY)
  // Bridge + tip
  factory.add(head, new SphereGeometry(1, 22, 16), materials.skin, {
    position: [0, noseY, noseZ + 0.001],
    scale: [hw * 0.13 * softness, hh * (feminine ? 0.1 : 0.108), 0.0165 * softness],
  })
  factory.add(head, new SphereGeometry(1, 18, 14), materials.skin, {
    position: [0, noseY - hh * 0.055, noseZ + 0.006],
    scale: [hw * 0.16 * softness, hh * 0.055, 0.0185 * softness],
  })

  /* --------------------------------- Mouth -------------------------------- */

  const mouthY = cy - hh * 0.205
  const mouthZ = surfaceZ(0, mouthY) + 0.0005
  const lipFull = feminine ? 1.12 : 1
  // Upper lip
  factory.add(head, new SphereGeometry(1, 22, 12), materials.lips, {
    position: [0, mouthY + hh * 0.012, mouthZ],
    scale: [hw * 0.235, hh * 0.023 * lipFull, 0.0095],
    castShadow: false,
  })
  // Lower lip
  factory.add(head, new SphereGeometry(1, 22, 12), materials.lips, {
    position: [0, mouthY - hh * 0.016, mouthZ + 0.001],
    scale: [hw * 0.2, hh * 0.026 * lipFull, 0.0098],
    castShadow: false,
  })
}
