import { useState, type MouseEvent, type PointerEvent } from 'react'
import {
  MOVE_RADIUS,
  MOVE_SPEED_RANGE,
  NUDGE_DISTANCE,
  ROTATE_STEP_DEGREES,
} from '../../data'
import type { MoveDirection, StudioTelemetry } from '../../types'
import { cn, formatDegrees, formatSignedFixed } from '../../utils'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/Icon'
import { Section } from '../ui/Section'
import { Slider } from '../ui/Slider'
import { Toggle } from '../ui/Toggle'

const DPAD_BUTTONS: readonly {
  direction: MoveDirection
  label: string
  icon: IconName
}[] = [
  { direction: 'forward', label: 'Move forward', icon: 'arrow-up' },
  { direction: 'left', label: 'Move left', icon: 'arrow-left' },
  { direction: 'right', label: 'Move right', icon: 'arrow-right' },
  { direction: 'back', label: 'Move back', icon: 'arrow-down' },
]

const DPAD_TITLES: Record<MoveDirection, string> = {
  forward: 'Walk forward, away from the camera (W / ↑)',
  back: 'Walk back, toward the camera (S / ↓)',
  left: 'Strafe left (A / ←)',
  right: 'Strafe right (D / →)',
}

export interface MotionPanelProps {
  rotation: number
  autoRotate: boolean
  moveSpeed: number
  telemetry: StudioTelemetry
  onRotationChange: (degrees: number) => void
  onRotateBy: (deltaDegrees: number) => void
  onAutoRotateChange: (autoRotate: boolean) => void
  onMoveSpeedChange: (speed: number) => void
  onMoveStart: (direction: MoveDirection) => void
  onMoveEnd: (direction: MoveDirection) => void
  onNudge: (direction: MoveDirection) => void
  onResetPosition: () => void
}

/**
 * Motion tab: heading slider, 15° turn buttons, auto-rotate, an on-screen
 * D-pad, live position telemetry, return-to-centre and walking speed.
 */
export function MotionPanel({
  rotation,
  autoRotate,
  moveSpeed,
  telemetry,
  onRotationChange,
  onRotateBy,
  onAutoRotateChange,
  onMoveSpeedChange,
  onMoveStart,
  onMoveEnd,
  onNudge,
  onResetPosition,
}: MotionPanelProps) {
  const [pressed, setPressed] = useState<ReadonlySet<MoveDirection>>(() => new Set())

  const markPressed = (direction: MoveDirection, down: boolean) => {
    setPressed((previous) => {
      const has = previous.has(direction)
      if (has === down) return previous
      const next = new Set(previous)
      if (down) next.add(direction)
      else next.delete(direction)
      return next
    })
  }

  const handlePointerDown =
    (direction: MoveDirection) => (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        /* Pointer capture is best-effort; hold-to-walk still works. */
      }
      markPressed(direction, true)
      onMoveStart(direction)
    }

  const handleRelease = (direction: MoveDirection) => () => {
    markPressed(direction, false)
    onMoveEnd(direction)
  }

  const handleClick =
    (direction: MoveDirection) => (event: MouseEvent<HTMLButtonElement>) => {
      // Keyboard / assistive activation arrives as a click with detail 0;
      // pointer presses are already handled as hold-to-walk.
      if (event.detail === 0) onNudge(direction)
    }

  const distance = Math.hypot(telemetry.x, telemetry.z)
  const canReset = distance > 0.005 || telemetry.moving

  return (
    <div className="control-panel">
      <Section
        title="Rotation"
        description="Turn the model around its vertical axis with the slider, the step buttons or Q / E."
      >
        <div className="control-stack">
          <Slider
            label="Heading"
            value={rotation}
            min={0}
            max={359}
            step={1}
            defaultValue={0}
            formatValue={(value) => formatDegrees(value)}
            onChange={onRotationChange}
          />
          <div className="turn-row">
            <Button
              variant="secondary"
              icon="rotate"
              className="turn-row__btn"
              title={`Turn left ${ROTATE_STEP_DEGREES}° (Q)`}
              onClick={() => onRotateBy(ROTATE_STEP_DEGREES)}
            >
              Turn left
            </Button>
            <Button
              variant="secondary"
              icon="rotate"
              className="turn-row__btn turn-row__btn--right"
              title={`Turn right ${ROTATE_STEP_DEGREES}° (E)`}
              onClick={() => onRotateBy(-ROTATE_STEP_DEGREES)}
            >
              Turn right
            </Button>
          </div>
          <p className="key-hint">
            <kbd className="kbd">Q</kbd>
            <span>/</span>
            <kbd className="kbd">E</kbd>
            <span>turn {ROTATE_STEP_DEGREES}° per press</span>
          </p>
          <Toggle
            label="Auto-rotate"
            description="Slow continuous spin. Switch it off to settle back on the heading above."
            icon="rotate"
            checked={autoRotate}
            onChange={onAutoRotateChange}
          />
        </div>
      </Section>

      <Section
        title="Movement"
        description={`Walk across the circular disc. Directions follow the camera; the boundary clamps the model ${MOVE_RADIUS.toFixed(2)} u from the centre.`}
      >
        <div className="control-stack">
          <div className="move-grid">
            <div className="dpad" role="group" aria-label="Move on the disc">
              {DPAD_BUTTONS.map((button) => (
                <button
                  key={button.direction}
                  type="button"
                  className={cn(
                    'dpad__btn',
                    `dpad__btn--${button.direction}`,
                    pressed.has(button.direction) && 'is-pressed',
                  )}
                  aria-label={button.label}
                  title={`${DPAD_TITLES[button.direction]} — hold to walk, tap to step`}
                  onPointerDown={handlePointerDown(button.direction)}
                  onPointerUp={handleRelease(button.direction)}
                  onPointerCancel={handleRelease(button.direction)}
                  onLostPointerCapture={handleRelease(button.direction)}
                  onClick={handleClick(button.direction)}
                >
                  <Icon name={button.icon} size={19} />
                </button>
              ))}
              <span className="dpad__hub" aria-hidden="true">
                <span className="dpad__hub-dot" />
              </span>
            </div>

            <div className="move-readout">
              <span className="move-readout__label">Live position</span>
              <dl className="telemetry-grid" aria-label="Live position and heading">
                <div className="telemetry-grid__item">
                  <dt>X</dt>
                  <dd>{formatSignedFixed(telemetry.x)}</dd>
                </div>
                <div className="telemetry-grid__item">
                  <dt>Z</dt>
                  <dd>{formatSignedFixed(telemetry.z)}</dd>
                </div>
                <div className="telemetry-grid__item">
                  <dt>Heading</dt>
                  <dd>{formatDegrees(telemetry.heading)}</dd>
                </div>
                <div className="telemetry-grid__item">
                  <dt>State</dt>
                  <dd className={cn(telemetry.moving && 'is-moving')}>
                    {telemetry.moving ? 'Moving' : 'Idle'}
                  </dd>
                </div>
              </dl>
              <span className="move-readout__meta">
                Distance {distance.toFixed(2)} / {MOVE_RADIUS.toFixed(2)} u
              </span>
            </div>
          </div>

          <p className="key-hint">
            <span>Hold</span>
            <kbd className="kbd">W</kbd>
            <kbd className="kbd">A</kbd>
            <kbd className="kbd">S</kbd>
            <kbd className="kbd">D</kbd>
            <span>or the arrow keys to walk — tap a D-pad button for a {NUDGE_DISTANCE} u step.</span>
          </p>

          <Button
            variant="secondary"
            icon="reset"
            onClick={onResetPosition}
            disabled={!canReset}
            title="Glide back to the centre of the disc (R)"
            block
          >
            Return to centre
          </Button>

          <Slider
            label="Move speed"
            value={moveSpeed}
            min={MOVE_SPEED_RANGE.min}
            max={MOVE_SPEED_RANGE.max}
            step={0.1}
            defaultValue={MOVE_SPEED_RANGE.defaultValue}
            formatValue={(value) => `${value.toFixed(1)} u/s`}
            onChange={onMoveSpeedChange}
          />
        </div>
      </Section>
    </div>
  )
}
