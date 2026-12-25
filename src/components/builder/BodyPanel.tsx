import { BODY_FIELDS, BODY_RANGE, GENDER_OPTIONS } from '../../data'
import type { BodyKey, BodyShape, Gender } from '../../types'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Slider } from '../ui/Slider'

export interface BodyPanelProps {
  gender: Gender
  body: BodyShape
  onGenderChange: (gender: Gender) => void
  onBodyChange: (key: BodyKey, value: number) => void
  onBodyReset: () => void
}

/** Body tab: prototype base plus the six proportion sliders. */
export function BodyPanel({
  gender,
  body,
  onGenderChange,
  onBodyChange,
  onBodyReset,
}: BodyPanelProps) {
  const modified = BODY_FIELDS.some(({ key }) => body[key] !== BODY_RANGE.defaultValue)

  return (
    <div className="control-panel">
      <Section title="Body base" description="Pick the prototype the proportions build on.">
        <SegmentedControl
          options={GENDER_OPTIONS}
          value={gender}
          onChange={onGenderChange}
          label="Body base"
        />
      </Section>

      <Section
        title="Proportions"
        description="Each slider reads relative to the neutral build — 0% keeps the base proportions."
        action={
          modified ? (
            <button type="button" className="text-btn" onClick={onBodyReset}>
              Reset all
            </button>
          ) : undefined
        }
      >
        <div className="slider-stack">
          {BODY_FIELDS.map((field) => (
            <Slider
              key={field.key}
              label={field.label}
              hint={field.hint}
              value={body[field.key]}
              min={BODY_RANGE.min}
              max={BODY_RANGE.max}
              step={BODY_RANGE.step}
              defaultValue={BODY_RANGE.defaultValue}
              onChange={(value) => onBodyChange(field.key, value)}
            />
          ))}
        </div>
      </Section>
    </div>
  )
}
