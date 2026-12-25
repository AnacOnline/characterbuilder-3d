import {
  BOTTOM_STYLE_OPTIONS,
  OUTFIT_COLORS,
  SHOE_STYLE_OPTIONS,
  TOP_STYLE_OPTIONS,
} from '../../data'
import type { Outfit } from '../../types'
import { ColorSwatches } from '../ui/ColorSwatches'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'

export interface OutfitPanelProps {
  outfit: Outfit
  onChange: (patch: Partial<Outfit>) => void
}

/** Outfit tab: top, bottoms and shoes with their colours. */
export function OutfitPanel({ outfit, onChange }: OutfitPanelProps) {
  const noTop = outfit.topStyle === 'none'
  const barefoot = outfit.shoes === 'barefoot'

  return (
    <div className="control-panel">
      <Section
        title="Top"
        description={noTop ? 'No top selected — the colour is kept for when you add one.' : undefined}
      >
        <div className="control-stack">
          <SegmentedControl
            options={TOP_STYLE_OPTIONS}
            value={outfit.topStyle}
            onChange={(topStyle) => onChange({ topStyle })}
            label="Top style"
            columns={2}
            size="sm"
          />
          <ColorSwatches
            palette={OUTFIT_COLORS}
            value={outfit.topColor}
            onChange={(topColor) => onChange({ topColor })}
            label="Top colour"
            disabled={noTop}
          />
        </div>
      </Section>

      <Section title="Bottoms">
        <div className="control-stack">
          <SegmentedControl
            options={BOTTOM_STYLE_OPTIONS}
            value={outfit.bottomStyle}
            onChange={(bottomStyle) => onChange({ bottomStyle })}
            label="Bottom style"
            size="sm"
          />
          <ColorSwatches
            palette={OUTFIT_COLORS}
            value={outfit.bottomColor}
            onChange={(bottomColor) => onChange({ bottomColor })}
            label="Bottom colour"
          />
        </div>
      </Section>

      <Section
        title="Shoes"
        description={barefoot ? 'Barefoot — the colour is kept for when you add shoes.' : undefined}
      >
        <div className="control-stack">
          <SegmentedControl
            options={SHOE_STYLE_OPTIONS}
            value={outfit.shoes}
            onChange={(shoes) => onChange({ shoes })}
            label="Shoe style"
            size="sm"
          />
          <ColorSwatches
            palette={OUTFIT_COLORS}
            value={outfit.shoeColor}
            onChange={(shoeColor) => onChange({ shoeColor })}
            label="Shoe colour"
            disabled={barefoot}
          />
        </div>
      </Section>
    </div>
  )
}
