import type {
  BuilderTab,
  CameraView,
  MoveDirection,
  StudioConfig,
  StudioTelemetry,
} from '../../types'
import { cn, wrapDegrees } from '../../utils'
import { type TabItem, Tabs } from '../ui/Tabs'
import { tabPanelProps } from '../ui/tabIds'
import { MeshPanel } from './MeshPanel'
import { MotionPanel } from './MotionPanel'
import { ScenePanel } from './ScenePanel'

const TAB_ID_PREFIX = 'studio'

const BUILDER_TABS: readonly TabItem<BuilderTab>[] = [
  { id: 'mesh', label: 'Mesh', icon: 'mesh' },
  { id: 'motion', label: 'Motion', icon: 'move' },
  { id: 'scene', label: 'Scene', icon: 'sun' },
]

export interface BuilderPanelProps {
  config: StudioConfig
  /** Active tab (controlled, so the page can jump between tabs if needed). */
  tab: BuilderTab
  onTabChange: (tab: BuilderTab) => void
  /** Apply an edit recipe to the config (panel controls write through this). */
  updateConfig: (recipe: (draft: StudioConfig) => void) => void
  /** Step the configured heading (Q / E and the turn buttons). */
  onRotateBy: (deltaDegrees: number) => void
  telemetry: StudioTelemetry
  cameraView: CameraView
  onMoveStart: (direction: MoveDirection) => void
  onMoveEnd: (direction: MoveDirection) => void
  onNudge: (direction: MoveDirection) => void
  onResetPosition: () => void
  onCameraViewChange: (view: CameraView) => void
  onCameraReset: () => void
  className?: string
}

/** Right-hand control panel: Mesh, Motion and Scene tabs for the model studio. */
export function BuilderPanel({
  config,
  tab,
  onTabChange,
  updateConfig,
  onRotateBy,
  telemetry,
  cameraView,
  onMoveStart,
  onMoveEnd,
  onNudge,
  onResetPosition,
  onCameraViewChange,
  onCameraReset,
  className,
}: BuilderPanelProps) {
  return (
    <aside className={cn('builder-panel', className)} aria-label="Studio controls">
      <h2 className="sr-only">Studio controls</h2>
      <Tabs
        tabs={BUILDER_TABS}
        value={tab}
        onChange={onTabChange}
        label="Studio controls"
        idPrefix={TAB_ID_PREFIX}
        className="builder-panel__tabs"
      />

      <div className="builder-panel__body">
        <div
          {...tabPanelProps(TAB_ID_PREFIX, 'mesh', tab === 'mesh')}
          className="builder-panel__panel"
        >
          <MeshPanel
            model={config.model}
            showMesh={config.showMesh}
            showLowPoly={config.showLowPoly}
            lowPolyLevel={config.lowPolyLevel}
            skinTone={config.skinTone}
            onShowMeshChange={(visible) =>
              updateConfig((draft) => {
                draft.showMesh = visible
              })
            }
            onShowLowPolyChange={(visible) =>
              updateConfig((draft) => {
                draft.showLowPoly = visible
              })
            }
            onLowPolyLevelChange={(level) =>
              updateConfig((draft) => {
                draft.lowPolyLevel = level
              })
            }
            onSkinToneChange={(hex) =>
              updateConfig((draft) => {
                draft.skinTone = hex
              })
            }
          />
        </div>

        <div
          {...tabPanelProps(TAB_ID_PREFIX, 'motion', tab === 'motion')}
          className="builder-panel__panel"
        >
          <MotionPanel
            rotation={config.rotation}
            autoRotate={config.autoRotate}
            moveSpeed={config.moveSpeed}
            telemetry={telemetry}
            onRotationChange={(degrees) =>
              updateConfig((draft) => {
                draft.rotation = wrapDegrees(degrees)
              })
            }
            onRotateBy={onRotateBy}
            onAutoRotateChange={(autoRotate) =>
              updateConfig((draft) => {
                draft.autoRotate = autoRotate
              })
            }
            onMoveSpeedChange={(speed) =>
              updateConfig((draft) => {
                draft.moveSpeed = speed
              })
            }
            onMoveStart={onMoveStart}
            onMoveEnd={onMoveEnd}
            onNudge={onNudge}
            onResetPosition={onResetPosition}
          />
        </div>

        <div
          {...tabPanelProps(TAB_ID_PREFIX, 'scene', tab === 'scene')}
          className="builder-panel__panel"
        >
          <ScenePanel
            scene={config.scene}
            cameraView={cameraView}
            onMoodChange={(mood) =>
              updateConfig((draft) => {
                draft.scene.mood = mood
              })
            }
            onGuidesChange={(guides) =>
              updateConfig((draft) => {
                draft.scene.guides = guides
              })
            }
            onCameraViewChange={onCameraViewChange}
            onCameraReset={onCameraReset}
          />
        </div>
      </div>
    </aside>
  )
}
