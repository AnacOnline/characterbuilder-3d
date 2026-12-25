/** Colour helpers shared by the UI and the Three.js material layer. */

export interface RGB {
  r: number
  g: number
  b: number
}

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Normalise a 3 or 6 digit hex string to lowercase `#rrggbb`, or `null` when invalid. */
export function normalizeHex(input: string): string | null {
  const match = HEX_PATTERN.exec(input.trim())
  if (!match) return null
  const raw = match[1]!.toLowerCase()
  const full = raw.length === 3 ? raw.replace(/./g, (c) => c + c) : raw
  return `#${full}`
}

/** Parse a hex colour to 0–255 RGB channels. Falls back to black when invalid. */
export function hexToRgb(hex: string): RGB {
  const normalized = normalizeHex(hex) ?? '#000000'
  const int = Number.parseInt(normalized.slice(1), 16)
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  }
}

/** Convert RGB channels to a lowercase `#rrggbb` string. */
export function rgbToHex({ r, g, b }: RGB): string {
  const part = (channel: number) =>
    Math.round(Math.min(255, Math.max(0, channel)))
      .toString(16)
      .padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

/** Blend two hex colours; `amount` 0 returns `a`, 1 returns `b`. */
export function mixHex(a: string, b: string, amount: number): string {
  const t = Math.min(1, Math.max(0, amount))
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  })
}

/** Mix a colour with white (0–1). */
export function lighten(hex: string, amount: number): string {
  return mixHex(hex, '#ffffff', amount)
}

/** Mix a colour with black (0–1). */
export function darken(hex: string, amount: number): string {
  return mixHex(hex, '#000000', amount)
}

/** Convert a hex colour to `rgba(r, g, b, alpha)`. */
export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const linear = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** Pick a readable ink colour (near-black or white) to place on top of `hex`. */
export function contrastText(hex: string): '#0b0d12' | '#ffffff' {
  return relativeLuminance(hex) > 0.45 ? '#0b0d12' : '#ffffff'
}
