import {
  LOW_POLY_LEVEL_OPTIONS,
  MODEL_INFO,
  SKIN_TONES,
  reductionPercent,
} from '../../data'
import type { LowPolyLevel, ModelId } from '../../types'
import { formatCount } from '../../utils'
import { ColorSwatches } from '../ui/ColorSwatches'
import { Icon } from '../ui/Icon'
import { Section } from '../ui/Section'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Toggle } from '../ui/Toggle'

export interface MeshPanelProps {
  model: ModelId
  showMesh: boolean
  showLowPoly: boolean
  lowPolyLevel: LowPolyLevel
  skinTone: string
  onShowMeshChange: (visible: boolean) => void
  onShowLowPolyChange: (visible: boolean) => void
  onLowPolyLevelChange: (level: LowPolyLevel) => void
  onSkinToneChange: (hex: string) => void
}

/**
 * Mesh tab: show / remove the GLB source mesh and the decimated low-poly
 * proxy, pick the decimation level, read the triangle numbers and tint the
 * body materials.
 */
export function MeshPanel({
  model,
  showMesh,
  showLowPoly,
  lowPolyLevel,
  skinTone,
  onShowMeshChange,
  onShowLowPolyChange,
  onLowPolyLevelChange,
  onSkinToneChange,
}: MeshPanelProps) {
  const info = MODEL_INFO[model]
  const source = info.stats.source
  const low = info.stats.lowPoly[lowPolyLevel]
  const removed = reductionPercent(source, low)
  const activeLevel = LOW_POLY_LEVEL_OPTIONS.find((option) => option.value === lowPolyLevel)

  const layerNote =
    showMesh && showLowPoly
      ? 'Both layers on — the low-poly body renders as a wireframe cage over the source mesh, so the two surfaces never z-fight.'
      : showMesh
        ? 'Source mesh only — smooth shaded exactly as exported from the GLB.'
        : showLowPoly
          ? `Low-poly only — flat-shaded at the ${lowPolyLevel} level, ${removed}% fewer triangles than the source.`
          : 'Both layers removed — the stage keeps the empty disc, lights and guides.'

  return (
    <div className="control-panel">
      <Section
        title="Mesh layers"
        description="Display or remove the original GLB mesh and its decimated low-poly proxy."
      >
        <div className="control-stack">
          <Toggle
            label="Source mesh"
            description={`Original GLB body · ${formatCount(source.triangles)} tris`}
            icon="body"
            checked={showMesh}
            onChange={onShowMeshChange}
          />
          <Toggle
            label="Low-poly mesh"
            description={`Decimated proxy · ${formatCount(low.triangles)} tris`}
            icon="mesh"
            checked={showLowPoly}
            onChange={onShowLowPolyChange}
          />
          <div className={showLowPoly ? 'field-group' : 'field-group is-muted'}>
            <span className="field-group__label" id="low-poly-level-label">
              Low-poly detail
            </span>
            <SegmentedControl<LowPolyLevel>
              label="Low-poly detail"
              options={LOW_POLY_LEVEL_OPTIONS}
              value={lowPolyLevel}
              onChange={onLowPolyLevelChange}
              columns={3}
              size="sm"
              disabled={!showLowPoly}
            />
            <p className="field-group__note">
              {showLowPoly
                ? activeLevel?.description
                : 'Turn on the low-poly mesh to unlock the decimation level.'}
            </p>
          </div>
          <p className="layer-note">
            <Icon name="layers" size={14} />
            <span>{layerNote}</span>
          </p>
        </div>
      </Section>

      <Section
        title="Geometry"
        description={`${info.name} triangle budget. Eye meshes are kept intact at every level.`}
      >
        <dl className="stat-row">
          <div className="stat-row__item">
            <dt>Source</dt>
            <dd>
              {formatCount(source.triangles)}
              <span className="stat-row__unit">tris</span>
            </dd>
          </div>
          <div className="stat-row__item">
            <dt>Low-poly</dt>
            <dd>
              {formatCount(low.triangles)}
              <span className="stat-row__unit">tris</span>
            </dd>
          </div>
          <div className="stat-row__item stat-row__item--accent">
            <dt>Removed</dt>
            <dd>
              {'\u2212'}
              {removed}
              <span className="stat-row__unit">%</span>
            </dd>
          </div>
        </dl>
      </Section>

      <Section
        title="Surface"
        description="Skin tone tints the body in every layer; the eyes keep their studio green."
      >
        <ColorSwatches
          palette={SKIN_TONES}
          value={skinTone}
          onChange={onSkinToneChange}
          label="Skin tone"
        />
      </Section>
    </div>
  )
}
