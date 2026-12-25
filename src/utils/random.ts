/** Random helpers used by the "Randomize" feature and small UI accents. */

export function randomFloat(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/** Inclusive random integer between `min` and `max`. */
export function randomInt(min: number, max: number): number {
  const lo = Math.ceil(min)
  const hi = Math.floor(max)
  return Math.floor(Math.random() * (hi - lo + 1)) + lo
}

/** Pick one item from a non-empty list. */
export function pickOne<T>(items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('pickOne() requires a non-empty list')
  }
  return items[Math.floor(Math.random() * items.length)] as T
}

/** Return true with the given probability (0–1). */
export function randomBool(probability = 0.5): boolean {
  return Math.random() < probability
}

/** Random value around a centre, within ±spread (useful for natural slider variation). */
export function randomAround(center: number, spread: number, min = 0, max = 100): number {
  const value = center + (Math.random() * 2 - 1) * spread
  return Math.round(Math.min(max, Math.max(min, value)))
}
