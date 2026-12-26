/** Display formatters shared by the studio HUD and control panels. */

const countFormatter = new Intl.NumberFormat('en-US')

/** Format an integer with thousands separators, e.g. `13,014`. */
export function formatCount(value: number): string {
  return countFormatter.format(Math.round(value))
}

/**
 * Format a number with an explicit sign and fixed decimals using a true minus
 * sign, e.g. `+0.42` or `−1.05`. Values that round to zero never show a minus.
 */
export function formatSignedFixed(value: number, digits = 2): string {
  const factor = 10 ** digits
  const rounded = Math.round(value * factor) / factor
  const safe = Object.is(rounded, -0) || rounded === 0 ? 0 : rounded
  return `${safe < 0 ? '−' : '+'}${Math.abs(safe).toFixed(digits)}`
}

/** Format an angle in degrees, e.g. `135°`. */
export function formatDegrees(value: number): string {
  return `${Math.round(value)}°`
}
