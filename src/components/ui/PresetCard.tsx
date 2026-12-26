import type { CharacterPreset } from '../../types'
import { cn } from '../../utils'
import { Icon } from './Icon'

export interface PresetCardProps {
  preset: CharacterPreset
  /** Selected and unmodified. */
  active?: boolean
  /** Selected, then edited by hand. */
  modified?: boolean
  onSelect: (preset: CharacterPreset) => void
  className?: string
}

/** Selectable card summarising a ready-made character with its colour palette. */
export function PresetCard({ preset, active = false, modified = false, onSelect, className }: PresetCardProps) {
  const { config } = preset
  const palette = [
    config.appearance.skinTone,
    config.appearance.hairColor,
    config.outfit.topColor,
    config.outfit.bottomColor,
  ]

  return (
    <button
      type="button"
      data-preset-id={preset.id}
      aria-pressed={active}
      className={cn('preset-card', active && 'is-active', modified && 'is-modified', className)}
      onClick={() => onSelect(preset)}
    >
      <span className="preset-card__top">
        <span className="preset-card__name">{preset.name}</span>
        <span className="preset-card__meta">{config.gender === 'female' ? 'Female' : 'Male'}</span>
      </span>
      <span className="preset-card__tagline">{preset.tagline}</span>
      <span className="preset-card__footer">
        <span className="preset-card__palette" aria-hidden="true">
          {palette.map((color, index) => (
            <span key={index} className="preset-card__dot" style={{ background: color }} />
          ))}
        </span>
        {active ? (
          <span className="preset-card__badge">
            <Icon name="check" size={11} strokeWidth={2.8} />
            Active
          </span>
        ) : null}
        {modified ? <span className="preset-card__badge preset-card__badge--edited">Edited</span> : null}
      </span>
    </button>
  )
}
