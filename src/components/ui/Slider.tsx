import { useId, type CSSProperties } from 'react'
import { cn, formatSignedPercent, normalize, sliderToSigned } from '../../utils'
import { Icon } from './Icon'

export interface SliderProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Short helper text shown next to the label. */
  hint?: string
  /** When provided and different from `value`, a reset button becomes available. */
  defaultValue?: number
  /** Custom readout; defaults to a signed percentage relative to the range midpoint. */
  formatValue?: (value: number, min: number, max: number) => string
  disabled?: boolean
  className?: string
}

function defaultReadout(value: number, min: number, max: number): string {
  const position = normalize(value, min, max) * 100
  return formatSignedPercent(sliderToSigned(position) * 100)
}

/**
 * Labelled range slider with a live readout, accent-filled track and an
 * optional reset affordance. Built on the native input for keyboard and
 * assistive-technology support.
 */
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  hint,
  defaultValue,
  formatValue,
  disabled = false,
  className,
}: SliderProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const clamped = Math.min(max, Math.max(min, value))
  const progress = normalize(clamped, min, max) * 100
  const readout = formatValue ? formatValue(clamped, min, max) : defaultReadout(clamped, min, max)
  const modified = defaultValue !== undefined && clamped !== defaultValue

  return (
    <div className={cn('slider', modified && 'is-modified', className)}>
      <div className="slider__head">
        <label htmlFor={id} className="slider__label">
          {label}
        </label>
        {hint ? (
          <span id={hintId} className="slider__hint">
            {hint}
          </span>
        ) : null}
        <span className="slider__value" aria-hidden="true">
          {readout}
        </span>
        {defaultValue !== undefined ? (
          <button
            type="button"
            className="slider__reset"
            disabled={disabled || !modified}
            aria-label={`Reset ${label}`}
            title={`Reset ${label}`}
            onClick={() => onChange(defaultValue)}
          >
            <Icon name="reset" size={13} />
          </button>
        ) : null}
      </div>
      <input
        id={id}
        type="range"
        className="slider__input"
        min={min}
        max={max}
        step={step}
        value={clamped}
        disabled={disabled}
        aria-describedby={hintId}
        aria-valuetext={readout}
        style={{ '--slider-progress': `${progress}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}
