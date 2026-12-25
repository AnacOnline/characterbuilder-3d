/** Plain-object helpers for immutable state updates and comparisons. */

/** Structural equality for JSON-like values (primitives, arrays, plain objects). */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, index) => deepEqual(item, b[index]))
  }
  const recordA = a as Record<string, unknown>
  const recordB = b as Record<string, unknown>
  const keysA = Object.keys(recordA)
  const keysB = Object.keys(recordB)
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => key in recordB && deepEqual(recordA[key], recordB[key]))
}

/** Deep clone JSON-like data. */
export function cloneDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Type-safe `Object.entries` for plain records. */
export function entriesOf<T extends Record<string, unknown>>(record: T): Array<[keyof T, T[keyof T]]> {
  return Object.entries(record) as Array<[keyof T, T[keyof T]]>
}

/** Return a copy of `record` without the listed keys. */
export function omit<T extends Record<string, unknown>, K extends keyof T>(
  record: T,
  keys: readonly K[],
): Omit<T, K> {
  const clone = { ...record }
  for (const key of keys) delete clone[key]
  return clone
}
