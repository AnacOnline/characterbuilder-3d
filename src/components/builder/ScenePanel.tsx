import { CAMERA_VIEW_OPTIONS, DISC_RADIUS, MOVE_RADIUS } from '../../data'
import type { CameraView, SceneMood, SceneSettings } from '../../types'
import { Button } from '../ui/Button'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Toggle } from '../ui/Toggle'
import { MoodSelector } from './MoodSelector'

export interface ScenePanelProps {
  scene: SceneSettings
  cameraView: CameraView
  onMoodChange: (mood: SceneMood) => void
  onGuidesChange: (guides: boolean) => void
  onCameraViewChange: (view: CameraView) => void
  onCameraReset: () => void
}

/**
 * Scene tab: lighting mood, disc guide overlays and preset camera framing for
 * the circular platform.
 */
export function ScenePanel({
  scene,
  cameraView,
  onMoodChange,
  onGuidesChange,
  onCameraViewChange,
  onCameraReset,
}: ScenePanelProps) {
  return (
    <div className="control-panel">
      <Section
        title="Stage mood"
        description="Lighting, backdrop and floor presets tuned so every skin tone stays readable."
      >
        <MoodSelector value={scene.mood} onChange={onMoodChange} />
      </Section>

      <Section
        title="Plane guides"
        description="Overlays printed on the disc that make the simulation space easy to read."
      >
        <div className="control-stack">
          <Toggle
            label="Disc guides"
            description="Concentric distance rings, compass spokes and the dashed movement boundary."
            icon="target"
            checked={scene.guides}
            onChange={onGuidesChange}
          />
          <p className="scene-note">
            Stage disc {DISC_RADIUS.toFixed(2)} u radius · walkable boundary{' '}
            {MOVE_RADIUS.toFixed(2)} u from the centre.
          </p>
        </div>
      </Section>

      <Section
        title="Camera"
        description="Jump between framing stations, or reset after orbiting freely."
      >
        <div className="control-stack">
          <SegmentedControl<CameraView>
            label="Camera view"
            options={CAMERA_VIEW_OPTIONS}
            value={cameraView}
            onChange={onCameraViewChange}
          />
          <Button variant="secondary" icon="camera" onClick={onCameraReset} block>
            Reset camera
          </Button>
          <p className="scene-note">
            Drag on the stage to orbit, scroll or pinch to zoom. Camera moves are instant when
            your system asks for reduced motion.
          </p>
        </div>
      </Section>
    </div>
  )
}
