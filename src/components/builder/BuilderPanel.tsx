import type {
  Appearance,
  BodyKey,
  BuilderTab,
  CharacterConfig,
  Gender,
  Outfit,
  PoseId,
  SceneSettings,
} from '../../types'
import { cn } from '../../utils'
import { type TabItem, Tabs } from '../ui/Tabs'
import { tabPanelProps } from '../ui/tabIds'
import { BodyPanel } from './BodyPanel'
import { OutfitPanel } from './OutfitPanel'
import { PosePanel } from './PosePanel'
import { StylePanel } from './StylePanel'

const TAB_ID_PREFIX = 'builder'

const BUILDER_TABS: readonly TabItem<BuilderTab>[] = [
  { id: 'body', label: 'Body', icon: 'body' },
  { id: 'style', label: 'Style', icon: 'palette' },
  { id: 'outfit', label: 'Outfit', icon: 'shirt' },
  { id: 'pose', label: 'Pose & Stage', icon: 'pose' },
]

export interface BuilderPanelProps {
  config: CharacterConfig
  /** Active tab (controlled, so the page can jump between tabs if needed). */
  tab: BuilderTab
  onTabChange: (tab: BuilderTab) => void
  onGenderChange: (gender: Gender) => void
  onBodyChange: (key: BodyKey, value: number) => void
  onBodyReset: () => void
  onAppearanceChange: (patch: Partial<Appearance>) => void
  onOutfitChange: (patch: Partial<Outfit>) => void
  onPoseChange: (pose: PoseId) => void
  onSceneChange: (patch: Partial<SceneSettings>) => void
  className?: string
}

/** Right-hand control panel: tabbed character editor (Body, Style, Outfit, Pose & Stage). */
export function BuilderPanel({
  config,
  tab,
  onTabChange,
  onGenderChange,
  onBodyChange,
  onBodyReset,
  onAppearanceChange,
  onOutfitChange,
  onPoseChange,
  onSceneChange,
  className,
}: BuilderPanelProps) {
  return (
    <aside className={cn('builder-panel', className)} aria-label="Character controls">
      <h2 className="sr-only">Character controls</h2>
      <Tabs
        tabs={BUILDER_TABS}
        value={tab}
        onChange={onTabChange}
        label="Character controls"
        idPrefix={TAB_ID_PREFIX}
        className="builder-panel__tabs"
      />

      <div className="builder-panel__body">
        <div {...tabPanelProps(TAB_ID_PREFIX, 'body', tab === 'body')} className="builder-panel__panel">
          <BodyPanel
            gender={config.gender}
            body={config.body}
            onGenderChange={onGenderChange}
            onBodyChange={onBodyChange}
            onBodyReset={onBodyReset}
          />
        </div>
        <div {...tabPanelProps(TAB_ID_PREFIX, 'style', tab === 'style')} className="builder-panel__panel">
          <StylePanel appearance={config.appearance} onChange={onAppearanceChange} />
        </div>
        <div {...tabPanelProps(TAB_ID_PREFIX, 'outfit', tab === 'outfit')} className="builder-panel__panel">
          <OutfitPanel outfit={config.outfit} onChange={onOutfitChange} />
        </div>
        <div {...tabPanelProps(TAB_ID_PREFIX, 'pose', tab === 'pose')} className="builder-panel__panel">
          <PosePanel
            pose={config.pose}
            scene={config.scene}
            onPoseChange={onPoseChange}
            onSceneChange={onSceneChange}
          />
        </div>
      </div>
    </aside>
  )
}
