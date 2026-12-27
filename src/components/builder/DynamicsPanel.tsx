import { useRef, type KeyboardEvent } from 'react'
import { DYNAMICS_OPTIONS, DYNAMICS_TEMPO_RANGE, MOVE_RADIUS } from '../../data'
import type { DynamicsMode, StudioTelemetry } from '../../types'
import { cn, formatDegrees, formatSignedFixed } from '../../utils'
import { Icon, type IconName } from '../ui/Icon'
import { rovingIndexForKey } from '../ui/roving'
import { Section } from '../ui/Section'
import { Slider } from '../ui/Slider'

const MODE_ICONS: Record<DynamicsMode, IconName> = {
  idle: 'body',
  walk: 'walk',
  run: 'run',
  turn: 'rotate',
  circulate: 'orbit',
}

export interface DynamicsPanelProps {
  mode: DynamicsMode
  tempo: number
  telemetry: StudioTelemetry
  onModeChange: (mode: DynamicsMode) => void
  onTempoChange: (tempo: number) => void
}

/** Scripted motion presets, tempo control and live simulation telemetry. */
export function DynamicsPanel({
  mode,
  tempo,
  telemetry,
  onModeChange,
  onTempoChange,
}: DynamicsPanelProps) {
  const activeMode = telemetry.dynamics
  const distance = Math.hypot(telemetry.x, telemetry.z)
  const gaitLabel = activeMode === 'idle' ? 'Rest pose' : `${telemetry.gait}°`
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const found = DYNAMICS_OPTIONS.findIndex((option) => option.value === mode)
  const activeIndex = found >= 0 ? found : 0

  // WAI-ARIA radio group: Arrow keys move selection and focus together, only
  // the selected card sits in the tab order.
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndexForKey({
      key: event.key,
      index,
      count: DYNAMICS_OPTIONS.length,
      orientation: 'vertical',
    })
    if (next === null) return
    event.preventDefault()
    const option = DYNAMICS_OPTIONS[next]
    if (!option) return
    onModeChange(option.value)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div className="control-panel dynamics-panel">
      <Section
        title="Motion preset"
        description="Run a procedural gait on either base model. Manual movement or turning pauses the scripted motion."
      >
        <div className="dynamics-modes" role="radiogroup" aria-label="Dynamics motion preset">
          {DYNAMICS_OPTIONS.map((option, index) => {
            const selected = mode === option.value
            return (
              <button
                key={option.value}
                ref={(node) => {
                  buttonRefs.current[index] = node
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={index === activeIndex ? 0 : -1}
                className={cn('dynamics-mode', selected && 'is-active')}
                onClick={() => onModeChange(option.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <span className="dynamics-mode__icon" aria-hidden="true">
                  <Icon name={MODE_ICONS[option.value]} size={19} />
                </span>
                <span className="dynamics-mode__text">
                  <span className="dynamics-mode__name">{option.label}</span>
                  <span className="dynamics-mode__desc">{option.description}</span>
                </span>
                <span className="dynamics-mode__radio" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </Section>

      <Section
        title="Tempo & live readout"
        description="Tempo scales scripted travel, turning and stride cadence together."
      >
        <div className="control-stack">
          <Slider
            label="Tempo"
            value={tempo}
            min={DYNAMICS_TEMPO_RANGE.min}
            max={DYNAMICS_TEMPO_RANGE.max}
            step={0.05}
            defaultValue={DYNAMICS_TEMPO_RANGE.defaultValue}
            formatValue={(value) => `${value.toFixed(2)}×`}
            onChange={onTempoChange}
          />

          <div className="dynamics-readout" aria-label="Live dynamics telemetry">
            <div className="dynamics-readout__head">
              <span className={cn('dynamics-readout__dot', activeMode !== 'idle' && 'is-active')} />
              <span className="dynamics-readout__title">
                {DYNAMICS_OPTIONS.find((option) => option.value === activeMode)?.label ?? 'Idle'}
              </span>
              <span className="dynamics-readout__tempo">{tempo.toFixed(2)}× tempo</span>
            </div>
            <dl className="dynamics-readout__grid">
              <div>
                <dt>Speed</dt>
                <dd>{telemetry.speed.toFixed(2)} u/s</dd>
              </div>
              <div>
                <dt>Heading</dt>
                <dd>{formatDegrees(telemetry.heading)}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>
                  {formatSignedFixed(telemetry.x)}, {formatSignedFixed(telemetry.z)}
                </dd>
              </div>
              <div>
                <dt>Gait phase</dt>
                <dd>{gaitLabel}</dd>
              </div>
            </dl>
            <div className="dynamics-readout__distance">
              <span>Disc radius</span>
              <span>
                {distance.toFixed(2)} / {MOVE_RADIUS.toFixed(2)} u
              </span>
            </div>
          </div>

          <p className="key-hint dynamics-hint">
            <Icon name="info" size={14} />
            Walk and Run follow the facing direction, then curve along the disc boundary. Circulate
            blends onto a centre orbit. Choose Idle to restore the original T-pose.
          </p>
        </div>
      </Section>
    </div>
  )
}
