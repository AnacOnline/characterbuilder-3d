import { EYE_COLORS, HAIR_COLORS, HAIR_STYLE_OPTIONS, SKIN_TONES, findColorName } from '../../data'
import type { Appearance } from '../../types'
import { ColorSwatches } from '../ui/ColorSwatches'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'

export interface StylePanelProps {
  appearance: Appearance
  onChange: (patch: Partial<Appearance>) => void
}

/** Style tab: skin, hair style and colour, eye colour. */
export function StylePanel({ appearance, onChange }: StylePanelProps) {
  const skinName = findColorName(SKIN_TONES, appearance.skinTone)

  return (
    <div className="control-panel">
      <Section title="Skin" action={<span className="section-value">{skinName}</span>}>
        <ColorSwatches
          palette={SKIN_TONES}
          value={appearance.skinTone}
          onChange={(skinTone) => onChange({ skinTone })}
          label="Skin tone"
          showLabel={false}
        />
      </Section>

      <Section title="Hair">
        <div className="control-stack">
          <SegmentedControl
            options={HAIR_STYLE_OPTIONS}
            value={appearance.hairStyle}
            onChange={(hairStyle) => onChange({ hairStyle })}
            label="Hair style"
            columns={3}
            size="sm"
          />
          <ColorSwatches
            palette={HAIR_COLORS}
            value={appearance.hairColor}
            onChange={(hairColor) => onChange({ hairColor })}
            label="Hair colour"
          />
        </div>
      </Section>

      <Section title="Eyes">
        <ColorSwatches
          palette={EYE_COLORS}
          value={appearance.eyeColor}
          onChange={(eyeColor) => onChange({ eyeColor })}
          label="Eye colour"
        />
      </Section>
    </div>
  )
}
