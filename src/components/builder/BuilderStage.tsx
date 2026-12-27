import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import { CAMERA_VIEW_OPTIONS, describeStage, findDynamicsOption } from '../../data'
import type {
  CameraView,
  MoveDirection,
  StudioConfig,
  StudioTelemetry,
} from '../../types'
import {
  cn,
  createTimestamp,
  downloadDataUrl,
  formatDegrees,
  formatSignedFixed,
  toFileSlug,
} from '../../utils'
import { CharacterViewport, type CharacterViewportHandle } from '../three/CharacterViewport'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

/** Imperative stage actions the page needs for the panel and Reset studio. */
export interface BuilderStageHandle {
  /** Fly (or cut) the orbit camera to a preset station. */
  setCameraView: (view: CameraView, options?: { immediate?: boolean }) => void
  /** Hold or release a camera-relative movement direction. */
  setMoveDirection: (direction: MoveDirection, pressed: boolean) => void
  /** Glide a short step in a direction. */
  nudge: (direction: MoveDirection, distance?: number) => void
  /** Glide the character back to the centre of the disc. */
  resetPosition: () => void
}

export interface BuilderStageProps {
  config: StudioConfig
  cameraView: CameraView
  telemetry: StudioTelemetry
  onCameraViewChange: (view: CameraView) => void
  onAutoRotateChange: (autoRotate: boolean) => void
  onTelemetry: (telemetry: StudioTelemetry) => void
  onRotateStep: (deltaDegrees: number) => void
  /** Manual movement or turning took over: pause the scripted dynamics mode. */
  onDynamicsInterrupt: () => void
  ref?: Ref<BuilderStageHandle>
  className?: string
}

interface StageToast {
  id: number
  message: string
  tone: 'success' | 'error'
}

const TOAST_DURATION = 2800

/**
 * Centre stage: the Three.js model studio plus its HUD (identity badge,
 * camera station pills, controls hint, live telemetry, auto-rotate, and PNG
 * export with a status toast).
 */
export function BuilderStage({
  config,
  cameraView,
  telemetry,
  onCameraViewChange,
  onAutoRotateChange,
  onTelemetry,
  onRotateStep,
  onDynamicsInterrupt,
  ref,
  className,
}: BuilderStageProps) {
  const viewportRef = useRef<CharacterViewportHandle>(null)
  const toastTimerRef = useRef<number | null>(null)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState<StageToast | null>(null)

  const { name, tagline } = describeStage(config)
  const dynamicsActive = telemetry.dynamics !== 'idle'
  const dynamicsLabel = dynamicsActive ? findDynamicsOption(telemetry.dynamics).label : null

  useImperativeHandle(
    ref,
    () => ({
      setCameraView: (view, options) => viewportRef.current?.setCameraView(view, options),
      setMoveDirection: (direction, pressed) => {
        viewportRef.current?.setMoveDirection(direction, pressed)
      },
      nudge: (direction, distance) => {
        viewportRef.current?.nudge(direction, distance)
      },
      resetPosition: () => {
        viewportRef.current?.resetPosition()
      },
    }),
    [],
  )

  const showToast = useCallback((message: string, tone: StageToast['tone']) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast({ id: Date.now(), message, tone })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, TOAST_DURATION)
  }, [])

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback(() => setReady(false), [])

  const selectView = (view: CameraView) => {
    if (view === cameraView) {
      // Re-fly to the same station after the user has orbited away.
      viewportRef.current?.setCameraView(view)
    } else {
      onCameraViewChange(view)
    }
  }

  const handleExport = () => {
    const dataUrl = viewportRef.current?.captureImage()
    if (!dataUrl) {
      showToast('The preview is not ready to export yet.', 'error')
      return
    }
    const filename = `${toFileSlug(name)}-${createTimestamp()}.png`
    downloadDataUrl(dataUrl, filename)
    showToast(`Saved ${filename}`, 'success')
  }

  return (
    <section
      className={cn('builder-stage', className)}
      aria-label="3D model studio"
      data-ready={ready ? 'true' : 'false'}
    >
      <CharacterViewport
        ref={viewportRef}
        config={config}
        cameraView={cameraView}
        onReady={handleReady}
        onError={handleError}
        onTelemetry={onTelemetry}
        onRotateStep={onRotateStep}
        onDynamicsInterrupt={onDynamicsInterrupt}
        className="builder-stage__viewport"
      />

      <div className="stage-hud stage-hud--top">
        <div className="stage-identity">
          <span className="stage-identity__eyebrow">
            <span className="stage-identity__dot" aria-hidden="true" />
            Live model
          </span>
          <h1 className="stage-identity__name">{name}</h1>
          <p className="stage-identity__tagline">{tagline}</p>
        </div>

        <div className="stage-camera" role="group" aria-label="Camera view">
          {CAMERA_VIEW_OPTIONS.map((view) => {
            const active = cameraView === view.value
            return (
              <button
                key={view.value}
                type="button"
                aria-pressed={active}
                disabled={!ready}
                title={active ? 'Recentre camera on this view' : `Switch to ${view.label} view`}
                className={cn('stage-camera__btn', active && 'is-active')}
                onClick={() => selectView(view.value)}
              >
                {view.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="stage-hud stage-hud--bottom">
        <div className="stage-hud__info">
          <p className="stage-hint">
            <Icon name="move" size={14} />
            <span>Drag to orbit · scroll to zoom · WASD move · Q/E turn</span>
          </p>
          <div
            className={cn('stage-telemetry', dynamicsActive && 'is-scripted')}
            aria-label="Live telemetry"
          >
            <span className={cn('stage-telemetry__state', telemetry.moving && 'is-moving')}>
              <span className="stage-telemetry__dot" aria-hidden="true" />
              {telemetry.moving ? 'Moving' : 'Idle'}
            </span>
            <span className="stage-telemetry__reading">
              <span className="stage-telemetry__key">X</span>
              {formatSignedFixed(telemetry.x)}
            </span>
            <span className="stage-telemetry__reading">
              <span className="stage-telemetry__key">Z</span>
              {formatSignedFixed(telemetry.z)}
            </span>
            <span className="stage-telemetry__reading">
              <span className="stage-telemetry__key">Heading</span>
              {formatDegrees(telemetry.heading)}
            </span>
            {dynamicsLabel ? (
              <span className="stage-telemetry__reading stage-telemetry__reading--dynamics">
                <span className="stage-telemetry__key">Gait</span>
                {dynamicsLabel}
              </span>
            ) : null}
          </div>
        </div>

        <div className="stage-actions">
          <button
            type="button"
            className={cn('stage-action', config.autoRotate && 'is-active')}
            aria-pressed={config.autoRotate}
            aria-label="Auto-rotate"
            disabled={!ready}
            title="Auto-rotate — spin the model slowly"
            onClick={() => onAutoRotateChange(!config.autoRotate)}
          >
            <Icon name="rotate" size={17} />
          </button>
          <Button
            variant="primary"
            size="sm"
            icon="download"
            className="stage-export"
            disabled={!ready}
            onClick={handleExport}
          >
            Export PNG
          </Button>
        </div>
      </div>

      <div className="stage-toast-region" role="status" aria-live="polite" aria-atomic="true">
        {toast ? (
          <div
            key={toast.id}
            className={cn('stage-toast', toast.tone === 'error' && 'stage-toast--error')}
          >
            <Icon name={toast.tone === 'error' ? 'info' : 'check'} size={15} />
            <span>{toast.message}</span>
          </div>
        ) : null}
      </div>
    </section>
  )
}
