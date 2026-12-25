/**
 * Small, typed wrapper around Web Storage with JSON serialisation.
 * Never throws: storage may be unavailable (private mode, SSR, quota).
 */

function resolveStorage(storage?: Storage): Storage | null {
  if (storage) return storage
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
  } catch {
    /* access denied */
  }
  return null
}

/** Read and parse a JSON value. Returns `fallback` when missing, invalid or unavailable. */
export function readStorage<T>(key: string, fallback: T, storage?: Storage): T {
  const target = resolveStorage(storage)
  if (!target) return fallback
  try {
    const raw = target.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Serialise a value as JSON. Returns `true` when the write succeeded. */
export function writeStorage<T>(key: string, value: T, storage?: Storage): boolean {
  const target = resolveStorage(storage)
  if (!target) return false
  try {
    target.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Remove a stored key. Never throws. */
export function removeStorage(key: string, storage?: Storage): void {
  const target = resolveStorage(storage)
  if (!target) return
  try {
    target.removeItem(key)
  } catch {
    /* ignore */
  }
}
