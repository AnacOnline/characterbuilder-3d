import { useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { ChoiceOption } from '../../types'
import { cn } from '../../utils'
import { rovingIndexForKey } from './roving'

export interface SegmentedControlProps<T extends string> {
  options: readonly ChoiceOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the radio group. */
  label: string
  /** When set, lays the options out in a grid with this many columns. */
  columns?: number
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
}

/**
 * Pill-style single-choice control backed by the WAI-ARIA radio group
 * pattern: arrow keys move between options, only the active one is tabbable.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  columns,
  size = 'md',
  disabled = false,
  className,
}: SegmentedControlProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const found = options.findIndex((option) => option.value === value)
  const activeIndex = found >= 0 ? found : 0
  const wrap = Boolean(columns && columns > 1)

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndexForKey({
      key: event.key,
      index,
      count: options.length,
      orientation: wrap ? 'both' : 'horizontal',
    })
    if (next === null) return
    event.preventDefault()
    const option = options[next]
    if (!option) return
    onChange(option.value)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn(
        'segmented',
        size === 'sm' && 'segmented--sm',
        wrap && 'segmented--grid',
        disabled && 'is-disabled',
        className,
      )}
      style={wrap ? ({ '--seg-columns': columns } as CSSProperties) : undefined}
    >
      {options.map((option, index) => {
        const checked = option.value === value
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttonRefs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={disabled}
            tabIndex={index === activeIndex ? 0 : -1}
            title={option.description}
            className={cn('segmented__option', checked && 'is-active')}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
