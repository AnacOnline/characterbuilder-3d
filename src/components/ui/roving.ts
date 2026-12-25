export type RovingOrientation = 'horizontal' | 'vertical' | 'both'

export interface RovingKeyInput {
  /** `KeyboardEvent.key` value. */
  key: string
  /** Index of the currently focused item. */
  index: number
  /** Total number of items. */
  count: number
  orientation?: RovingOrientation
  /** Wrap around at both ends. @default true */
  loop?: boolean
}

/**
 * Resolve the next item index for roving-focus widgets such as tabs and radio
 * groups. Returns `null` when the key does not move focus (e.g. Tab or Enter).
 */
export function rovingIndexForKey({
  key,
  index,
  count,
  orientation = 'horizontal',
  loop = true,
}: RovingKeyInput): number | null {
  if (count <= 0) return null
  const horizontal = orientation === 'horizontal' || orientation === 'both'
  const vertical = orientation === 'vertical' || orientation === 'both'

  let delta: number
  if ((horizontal && key === 'ArrowRight') || (vertical && key === 'ArrowDown')) delta = 1
  else if ((horizontal && key === 'ArrowLeft') || (vertical && key === 'ArrowUp')) delta = -1
  else if (key === 'Home') return 0
  else if (key === 'End') return count - 1
  else return null

  const next = index + delta
  if (loop) return (next + count) % count
  return next >= 0 && next < count ? next : index
}
