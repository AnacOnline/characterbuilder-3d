import { MODEL_IDS, MODEL_INFO } from '../../data'
import type { ModelId, StudioConfig } from '../../types'
import { cn, formatCount } from '../../utils'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

export interface ModelRailProps {
  config: StudioConfig
  /** True when the config differs from defaults (so "Reset studio" is enabled). */
  canReset: boolean
  onModelChange: (model: ModelId) => void
  onReset: () => void
  className?: string
}

/**
 * Left rail: the two GLB base models as selectable cards with live mesh
 * stats, CC-BY attribution links and the studio reset action.
 */
export function ModelRail({
  config,
  canReset,
  onModelChange,
  onReset,
  className,
}: ModelRailProps) {
  return (
    <aside className={cn('model-rail', className)} aria-label="Base models">
      <div className="model-rail__head">
        <span className="eyebrow">Base meshes</span>
        <h2 className="model-rail__title">Pick a body to simulate</h2>
        <p className="model-rail__text">
          Both GLB models ship with the studio. Swap bodies any time — your layers, heading
          and scene stay put.
        </p>
      </div>

      <div className="model-rail__list" role="group" aria-label="Choose a base model">
        {MODEL_IDS.map((id) => {
          const info = MODEL_INFO[id]
          const active = config.model === id
          const low = info.stats.lowPoly[config.lowPolyLevel]
          return (
            <article key={id} className={cn('model-card', active && 'is-active')} data-model-id={id}>
              <button
                type="button"
                className="model-card__select"
                aria-pressed={active}
                onClick={() => onModelChange(id)}
              >
                <span className="model-card__head">
                  <span className="model-card__name">{info.name}</span>
                  <span className="model-card__mark" aria-hidden="true">
                    {active ? <Icon name="check" size={12} strokeWidth={2.8} /> : null}
                  </span>
                </span>
                <span className="model-card__tagline">{info.tagline}</span>
                <span className="model-card__badge">{info.badge}</span>
                <span className="model-card__stats">
                  <span className="model-card__stat">
                    <span className="model-card__stat-label">Source mesh</span>
                    <span className="model-card__stat-value">
                      {formatCount(info.stats.source.triangles)} tris
                    </span>
                  </span>
                  <span className="model-card__stat">
                    <span className="model-card__stat-label">
                      Low-poly · {config.lowPolyLevel}
                    </span>
                    <span className="model-card__stat-value">
                      {formatCount(low.triangles)} tris
                    </span>
                  </span>
                </span>
              </button>
              <p className="model-card__credit">
                <a href={info.credit.sourceUrl} target="_blank" rel="noreferrer">
                  {info.credit.title}
                </a>{' '}
                by{' '}
                <a href={info.credit.authorUrl} target="_blank" rel="noreferrer">
                  {info.credit.author}
                </a>{' '}
                ·{' '}
                <a href={info.credit.licenseUrl} target="_blank" rel="noreferrer">
                  {info.credit.license}
                </a>
              </p>
            </article>
          )
        })}
      </div>

      <div className="model-rail__foot">
        <Button variant="secondary" icon="reset" onClick={onReset} disabled={!canReset} block>
          Reset studio
        </Button>
        <p className="model-rail__note">
          Changes are saved in this browser. Nothing is uploaded.
        </p>
      </div>
    </aside>
  )
}
