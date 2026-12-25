/** Tiny string helpers used across UI and data layers. */

/** Join truthy class names: `cn('a', cond && 'b')`. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/** Convert kebab-case / snake_case / camelCase into a readable label. */
export function humanize(value: string): string {
  const spaced = value
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** Initials for avatar chips: "Nova Prime" → "NP". */
export function initials(name: string, max = 2): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, max)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

/** Truncate text with an ellipsis when it exceeds `max` characters. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`
}
