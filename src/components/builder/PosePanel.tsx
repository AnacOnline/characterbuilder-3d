import { POSE_OPTIONS } from '../../data'
import type { PoseId, SceneSettings } from '../../types'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Toggle } from '../ui/Toggle'
import { MoodSelector } from './MoodSelector'

export interface PosePanelProps {
  pose: PoseId
  scene: SceneSettings
  onPoseChange: (pose: PoseId) => void
  onSceneChange: (patch: Partial<SceneSettings>) => void
}

/** Pose & Stage tab: pose picker, stage mood and turntable. */
export function PosePanel({ pose, scene, onPoseChange, onSceneChange }: PosePanelProps) {
  return (
    <div className="control-panel">
      <Section title="Pose" description="Poses blend smoothly — try a few while the character settles.">
        <SegmentedControl
          options={POSE_OPTIONS}
          value={pose}
          onChange={onPoseChange}
          label="Pose"
          columns={3}
          size="sm"
        />
      </Section>

      <Section title="Stage mood" description="Lighting and backdrop of the studio.">
        <MoodSelector value={scene.mood} onChange={(mood) => onSceneChange({ mood })} />
      </Section>

      <Section title="Turntable">
        <Toggle
          label="Slow turntable"
          description="Let the character rotate on the spot."
          icon="rotate"
          checked={scene.turntable}
          onChange={(turntable) => onSceneChange({ turntable })}
        />
      </Section>
    </div>
  )
}
