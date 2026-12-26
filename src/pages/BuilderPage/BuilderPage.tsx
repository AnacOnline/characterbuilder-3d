import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader, BuilderPanel, BuilderStage, Icon, PresetSidebar } from '../../components'
import { useCharacterBuilder, usePageTitle } from '../../hooks'
import type { BuilderTab, CameraView } from '../../types'

/**
 * Builder page: presets rail, live Three.js stage and the tabbed control
 * panel, wired together by `useCharacterBuilder`.
 */
export function BuilderPage() {
  usePageTitle('Builder — Character Builder 3D')
  const builder = useCharacterBuilder()
  const [tab, setTab] = useState<BuilderTab>('body')
  const [cameraView, setCameraView] = useState<CameraView>('three-quarter')

  return (
    <div className="builder-page">
      <AppHeader
        actions={
          <Link to="/about" className="btn btn--ghost btn--sm btn--collapse-sm">
            <Icon name="info" size={16} className="btn__icon" />
            <span className="btn__label">How it works</span>
          </Link>
        }
      />

      <main className="builder-workspace">
        <PresetSidebar
          className="builder-workspace__presets"
          activePresetId={builder.activePresetId}
          presetId={builder.presetId}
          isModified={builder.isModified}
          onSelectPreset={(preset) => builder.selectPreset(preset.id)}
          onRandomize={builder.randomize}
          onReset={builder.reset}
          canReset={builder.canReset}
        />

        <BuilderStage
          className="builder-workspace__stage"
          config={builder.config}
          characterName={builder.characterName}
          characterTagline={builder.characterTagline}
          cameraView={cameraView}
          onCameraViewChange={setCameraView}
          onTurntableChange={(turntable) => builder.setScene({ turntable })}
        />

        <BuilderPanel
          className="builder-workspace__panel"
          config={builder.config}
          tab={tab}
          onTabChange={setTab}
          onGenderChange={(gender) =>
            builder.updateConfig((draft) => {
              draft.gender = gender
            })
          }
          onBodyChange={builder.setBody}
          onBodyReset={builder.resetBody}
          onAppearanceChange={(patch) =>
            builder.updateConfig((draft) => {
              Object.assign(draft.appearance, patch)
            })
          }
          onOutfitChange={(patch) =>
            builder.updateConfig((draft) => {
              Object.assign(draft.outfit, patch)
            })
          }
          onPoseChange={(pose) =>
            builder.updateConfig((draft) => {
              draft.pose = pose
            })
          }
          onSceneChange={builder.setScene}
        />
      </main>
    </div>
  )
}
