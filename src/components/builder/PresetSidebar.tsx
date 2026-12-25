import { CHARACTER_PRESETS } from '../../data'
import type { CharacterPreset } from '../../types'
import { cn } from '../../utils'
import { Button } from '../ui/Button'
import { PresetCard } from '../ui/PresetCard'

export interface PresetSidebarProps {
  /** Preset card to highlight (selected and untouched). */
  activePresetId: string | null
  /** Preset the character was started from (may have been edited). */
  presetId: string | null
  /** True when the selected preset has been edited. */
  isModified: boolean
  onSelectPreset: (preset: CharacterPreset) => void
  onRandomize: () => void
  onReset: () => void
  canReset: boolean
  className?: string
}

/** Preset picker rail with the Randomize and Reset actions. */
export function PresetSidebar({
  activePresetId,
  presetId,
  isModified,
  onSelectPreset,
  onRandomize,
  onReset,
  canReset,
  className,
}: PresetSidebarProps) {
  return (
    <aside className={cn('preset-sidebar', className)} aria-label="Character presets">
      <div className="preset-sidebar__head">
        <span className="eyebrow">Presets</span>
        <h2 className="preset-sidebar__title">Start from a ready-made character</h2>
        <p className="preset-sidebar__text">Pick a base, then fine-tune anything in the panels.</p>
      </div>

      <div className="preset-sidebar__list">
        {CHARACTER_PRESETS.map((preset) => (
          <PresetCard
            key={preset.id}
            preset={preset}
            active={activePresetId === preset.id}
            modified={presetId === preset.id && isModified}
            onSelect={onSelectPreset}
          />
        ))}
      </div>

      <div className="preset-sidebar__actions">
        <Button variant="accent" icon="dice" onClick={onRandomize} block>
          Randomize
        </Button>
        <Button variant="secondary" icon="reset" onClick={onReset} disabled={!canReset} block>
          Reset
        </Button>
      </div>
    </aside>
  )
}
