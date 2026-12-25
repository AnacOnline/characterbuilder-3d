import { useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { SCENE_MOOD_OPTIONS } from '../../data'
import type { SceneMood } from '../../types'
import { cn } from '../../utils'
import { rovingIndexForKey } from '../ui/roving'

export interface MoodSelectorProps {
  value: SceneMood
  onChange: (mood: SceneMood) => void
  /** Accessible name for the radio group. @default 'Stage mood' */
  label?: string
  className?: string
}

/** Radio cards with gradient previews for the three studio lighting moods. */
export function MoodSelector({ value, onChange, label = 'Stage mood', className }: MoodSelectorProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const found = SCENE_MOOD_OPTIONS.findIndex((mood) => mood.value === value)
  const activeIndex = found >= 0 ? found : 0

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndexForKey({
      key: event.key,
      index,
      count: SCENE_MOOD_OPTIONS.length,
      orientation: 'vertical',
    })
    if (next === null) return
    event.preventDefault()
    const option = SCENE_MOOD_OPTIONS[next]
    if (!option) return
    onChange(option.value)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={cn('mood-picker', className)}>
      {SCENE_MOOD_OPTIONS.map((mood, index) => {
        const checked = mood.value === value
        return (
          <button
            key={mood.value}
            ref={(node) => {
              buttonRefs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={index === activeIndex ? 0 : -1}
            className={cn('mood-option', checked && 'is-active')}
            onClick={() => onChange(mood.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <span
              className="mood-option__preview"
              aria-hidden="true"
              style={
                {
                  '--mood-from': mood.preview[0],
                  '--mood-to': mood.preview[1],
                } as CSSProperties
              }
            />
            <span className="mood-option__text">
              <span className="mood-option__name">{mood.label}</span>
              <span className="mood-option__desc">{mood.description}</span>
            </span>
            <span className="mood-option__radio" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
