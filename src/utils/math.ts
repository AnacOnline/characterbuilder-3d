/** Clamp `value` into the inclusive range `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Linear interpolation between `a` and `b` by `t` (not clamped). */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Position of `value` inside `[a, b]` as a 0–1 ratio (clamped). */
export function normalize(value: number, min: number, max: number): number {
  if (min === max) return 0
  return clamp((value - min) / (max - min), 0, 1)
}

/** Map `value` from the input range to the output range. */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return lerp(outMin, outMax, normalize(value, inMin, inMax))
}

/** Hermite smoothstep of `t` clamped to `[0, 1]`. */
export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

/** Smooth acceleration + deceleration easing for 0–1 progress values. */
export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Fast start, gentle stop easing for 0–1 progress values. */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3)
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180
}

export function radToDeg(radians: number): number {
  return (radians * 180) / Math.PI
}

/** Round `value` to a fixed number of decimal places. */
export function roundTo(value: number, digits = 2): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/** Normalise an angle in degrees into the integer range 0–359 (360° wraps to 0°). */
export function wrapDegrees(degrees: number): number {
  const rounded = Math.round(degrees)
  return ((rounded % 360) + 360) % 360
}

/**
 * Convert a 0–100 slider value to a signed −1…1 factor where 50 maps to 0.
 * Useful to morph neutral body metrics up or down.
 */
export function sliderToSigned(value: number): number {
  return (clamp(value, 0, 100) - 50) / 50
}

/** Format a signed number as a percentage string, e.g. `+12%`. */
export function formatSignedPercent(value: number, digits = 0): string {
  const rounded = roundTo(value, digits)
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded}%`
}
