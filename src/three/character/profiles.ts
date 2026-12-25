import { SplineCurve, Vector2 } from 'three'
import { clamp, lerp } from '../../utils'
import type { BodyMetrics } from '../types'

/**
 * Profiles are authored in normalized coordinates and sampled into lathe
 * geometry. All spline control points use `x = y (height)` and `y = radius`
 * so the spline is well-conditioned, then get flipped into `(radius, y)`.
 */

/** Spline of the upper torso (waist → shoulder line → neck base). Normalized by chest width. */
export function createTorsoCurve(m: BodyMetrics): SplineCurve {
  const w = clamp(m.waistHalfWidth / m.chestHalfWidth, 0.46, 0.95)
  const points = [
    new Vector2(m.waistY, w),
    new Vector2(m.waistY + 0.032, w * 1.015 + 0.004),
    new Vector2(m.waistY + 0.08, w + (0.9 - w) * 0.42),
    new Vector2(m.chestY - 0.1, 0.9),
    new Vector2(m.chestY - 0.04, 0.955),
    new Vector2(m.chestY + 0.015, 0.995),
    new Vector2(m.chestY + 0.065, 1.0),
    new Vector2(m.shoulderY - 0.005, 0.982),
    new Vector2(m.shoulderY + 0.012, 0.89),
    new Vector2(m.shoulderY + 0.032, 0.7),
    new Vector2(m.shoulderY + 0.048, 0.48),
    new Vector2(m.neckBaseY - 0.008, 0.335),
    new Vector2(m.neckBaseY + 0.002, 0.275),
  ]
  return new SplineCurve(points)
}

/** Arc-length parameter `u` at which the torso profile reaches `targetY`. */
export function torsoUAtY(curve: SplineCurve, targetY: number): number {
  const steps = 240
  let previous = curve.getPointAt(0)
  if (previous.x >= targetY) return 0
  for (let i = 1; i <= steps; i++) {
    const u = i / steps
    const point = curve.getPointAt(u)
    if (point.x >= targetY) {
      const span = Math.max(1e-6, point.x - previous.x)
      return (i - 1 + clamp((targetY - previous.x) / span, 0, 1)) / steps
    }
    previous = point
  }
  return 1
}

/**
 * On the upper (descending) branch of the torso profile, find the tallest `y`
 * whose normalized radius equals `rNeeded`. Used to drape garment details
 * (tank-top straps) exactly on the torso surface. Returns `null` when the
 * requested radius is wider than the chest.
 */
export function torsoUpperYForRadius(curve: SplineCurve, m: BodyMetrics, rNeeded: number): number | null {
  const uTop = torsoUAtY(curve, m.chestY + 0.065)
  const uEnd = torsoUAtY(curve, m.neckBaseY + 0.002)
  const rTop = curve.getPointAt(uTop).y
  const rEnd = curve.getPointAt(uEnd).y
  if (rNeeded > rTop + 1e-5) return null
  if (rNeeded <= rEnd) return curve.getPointAt(uEnd).x

  let low = uTop
  let high = uEnd
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2
    const r = curve.getPointAt(mid).y
    if (r > rNeeded) low = mid
    else high = mid
  }
  return curve.getPointAt((low + high) / 2).x
}

/** Full upper-torso lathe profile `(radiusNorm, y)` including the closing ring at the neck. */
export function sampleTorsoProfile(m: BodyMetrics, segments = 40): Vector2[] {
  const curve = createTorsoCurve(m)
  const points = curve
    .getSpacedPoints(segments)
    .map((p) => new Vector2(Math.max(0.001, p.y), p.x))
  // Close the top around the neck with a small inward lip.
  points.push(new Vector2(0.2, m.neckBaseY + 0.005))
  points.push(new Vector2(0.02, m.neckBaseY + 0.004))
  return points
}

/**
 * Clothing overlay: a copy of the torso profile between `yStart` and `yEnd`,
 * pushed outward by `offset` (normalized) with soft rolled edges that hug the
 * body at both ends.
 */
export function sampleTorsoOverlay(
  m: BodyMetrics,
  yStart: number,
  yEnd: number,
  offset = 0.085,
  segments = 30,
): Vector2[] {
  const curve = createTorsoCurve(m)
  const u0 = torsoUAtY(curve, yStart)
  const u1 = torsoUAtY(curve, yEnd)
  const points: Vector2[] = []
  const edgeSpan = 0.07

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = curve.getPointAt(lerp(u0, u1, t))
    const edge = clamp(Math.min(t / edgeSpan, (1 - t) / edgeSpan), 0, 1)
    points.push(new Vector2(Math.max(0.001, p.y + offset * edge), p.x))
  }
  return points
}

/**
 * Pelvis spline in `(y, radiusNorm)` space: shared by the skin and every
 * garment layer wrapped around the hips, so ease is always measured against
 * the real body profile.
 */
function createPelvisCurve(m: BodyMetrics): SplineCurve {
  const rTop = clamp(m.waistHalfWidth / m.hipHalfWidth, 0.4, 0.95)
  const y0 = m.crotchY
  const yHip = m.hipJointY
  return new SplineCurve([
    new Vector2(y0 - 0.012, 0.03),
    new Vector2(y0 - 0.002, 0.2),
    new Vector2(y0 + 0.012, 0.5),
    new Vector2(y0 + 0.036, 0.77),
    new Vector2(yHip - 0.072, 0.95),
    new Vector2(yHip - 0.034, 0.995),
    new Vector2(yHip, 1.0),
    new Vector2(yHip + 0.032, 0.972),
    new Vector2(m.waistY - 0.044, lerp(rTop, 1, 0.34)),
    new Vector2(m.waistY - 0.012, rTop * 1.025),
    new Vector2(m.waistY + 0.018, rTop),
  ])
}

/**
 * Points along the pelvis profile between `yMin` and `yMax`, pushed outward
 * by `ease` (normalized by hip width), returned in spline space `(y, radius)`
 * ordered bottom → top. Garment lathes splice these in so their waist/hip
 * section always clears the body for any slider combination.
 */
export function samplePelvisGarment(
  m: BodyMetrics,
  yMin: number,
  yMax: number,
  ease: number,
  samples = 48,
): Vector2[] {
  const curve = createPelvisCurve(m)
  const points: Vector2[] = []
  for (let i = 0; i <= samples; i++) {
    const p = curve.getPoint(i / samples)
    if (p.x >= yMin && p.x <= yMax) points.push(new Vector2(p.x, Math.max(0.001, p.y + ease)))
  }
  return points
}

/** Pelvis lathe profile (crotch → hips → waist). Normalized by hip width. */
export function samplePelvisProfile(m: BodyMetrics, segments = 30): Vector2[] {
  const curve = createPelvisCurve(m)
  return curve.getSpacedPoints(segments).map((p) => new Vector2(Math.max(0.001, p.y), p.x))
}

/**
 * Waist/hip section of trousers and shorts: the pelvis profile pushed out by
 * a consistent ease, rounded underneath the crotch so the garment hugs the
 * body like a snug brief. Leg tubes overlap it around the thighs and hide the
 * lower sides, so nothing flares out like a skirt. Normalized by hip width.
 */
export function sampleHipGarmentProfile(m: BodyMetrics, segments = 36): Vector2[] {
  const rTop = clamp(m.waistHalfWidth / m.hipHalfWidth, 0.42, 0.95)
  const y0 = m.crotchY
  const yHip = m.hipJointY
  const ease = 0.026
  const control = [
    new Vector2(y0 - 0.017, 0.02), // underside closure tucked between the thighs
    new Vector2(y0 - 0.015, 0.12),
    new Vector2(y0 - 0.004, 0.24 + ease * 0.3),
    new Vector2(y0 + 0.008, 0.5 + ease * 0.3),
    new Vector2(y0 + 0.034, 0.77 + ease),
    new Vector2(yHip - 0.072, 0.95 + ease),
    new Vector2(yHip - 0.034, 0.995 + ease),
    new Vector2(yHip, 1.0 + ease),
    new Vector2(yHip + 0.032, 0.972 + ease),
    new Vector2(m.waistY - 0.044, lerp(rTop, 1, 0.34) + ease),
    new Vector2(m.waistY - 0.012, rTop + ease),
    new Vector2(m.waistY + 0.018, rTop + ease * 0.85),
  ]
  const curve = new SplineCurve(control)
  return curve.getSpacedPoints(segments).map((p) => new Vector2(Math.max(0.001, p.y), p.x))
}

/** Head lathe profile `(radiusNorm, y)` from chin (`y = 0`) to crown (`y = headHeight`). */
export function sampleHeadProfile(m: BodyMetrics, segments = 28): Vector2[] {
  const control = [
    new Vector2(0.0, 0.02),
    new Vector2(0.03, 0.42),
    new Vector2(0.1, 0.68),
    new Vector2(0.22, 0.86),
    new Vector2(0.37, 0.96),
    new Vector2(0.53, 1.0),
    new Vector2(0.68, 0.985),
    new Vector2(0.82, 0.92),
    new Vector2(0.92, 0.78),
    new Vector2(0.975, 0.55),
    new Vector2(0.997, 0.25),
    new Vector2(1.0, 0.02),
  ]
  const curve = new SplineCurve(control)
  const points = curve
    .getSpacedPoints(segments)
    .map((p) => new Vector2(Math.max(0.0005, p.y), p.x * m.headHeight))
  // Seal both ends.
  points.unshift(new Vector2(0, 0))
  points.push(new Vector2(0, m.headHeight))
  return points
}
