import { useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { ColorOption } from '../../types'
import { cn, contrastText, normalizeHex } from '../../utils'
import { Icon } from './Icon'
import { rovingIndexForKey } from './roving'

export interface ColorSwatchesProps {
  palette: readonly ColorOption[]
  /** Currently selected hex colour. */
  value: string
  onChange: (hex: string) => void
  /** Accessible name for the radio group. */
  label: string
  /** Show the palette header (label + current colour name). @default true */
  showLabel?: boolean
  disabled?: boolean
  className?: string
}

/**
 * Palette picker: a radio group of round colour buttons with the active
 * swatch ringed and ticked in a readable ink colour. Supports arrow keys.
 */
export function ColorSwatches({
  palette,
  value,
  onChange,
  label,
  showLabel = true,
  disabled = false,
  className,
}: ColorSwatchesProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const normalized = normalizeHex(value)
  const found = palette.findIndex(
    (option) => normalized !== null && option.hex.toLowerCase() === normalized,
  )
  const activeIndex = found >= 0 ? found : 0
  const currentName = found >= 0 ? (palette[found]?.name ?? 'Custom') : 'Custom'

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndexForKey({
      key: event.key,
      index,
      count: palette.length,
      orientation: 'both',
    })
    if (next === null) return
    event.preventDefault()
    const option = palette[next]
    if (!option) return
    onChange(option.hex)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn('swatches', disabled && 'is-disabled', className)}
    >
      {showLabel ? (
        <div className="swatches__head" aria-hidden="true">
          <span className="swatches__label">{label}</span>
          <span className="swatches__current">{currentName}</span>
        </div>
      ) : null}
      <div className="swatches__grid">
        {palette.map((option, index) => {
          const checked = normalized !== null && option.hex.toLowerCase() === normalized
          return (
            <button
              key={option.id}
              ref={(node) => {
                buttonRefs.current[index] = node
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={option.name}
              title={option.name}
              disabled={disabled}
              tabIndex={index === activeIndex ? 0 : -1}
              className={cn('swatch', checked && 'is-active')}
              style={
                {
                  '--swatch-color': option.hex,
                  '--swatch-ink': contrastText(option.hex),
                } as CSSProperties
              }
              onClick={() => onChange(option.hex)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {checked ? (
                <Icon name="check" size={14} strokeWidth={2.6} className="swatch__check" />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
