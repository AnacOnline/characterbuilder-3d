import { useCallback, useEffect, useRef, useState } from 'react'
import { CAMERA_VIEW_OPTIONS } from '../../data'
import type { CameraView, CharacterConfig } from '../../types'
import { cn, createTimestamp, downloadDataUrl, toFileSlug } from '../../utils'
import { CharacterViewport, type CharacterViewportHandle } from '../three/CharacterViewport'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

export interface BuilderStageProps {
  config: CharacterConfig
  characterName: string
  characterTagline: string
  cameraView: CameraView
  onCameraViewChange: (view: CameraView) => void
  onTurntableChange: (turntable: boolean) => void
  className?: string
}

interface StageToast {
  id: number
  message: string
  tone: 'success' | 'error'
}

const TOAST_DURATION = 2800

/**
 * Center stage: the Three.js viewport plus its HUD (identity badge, camera
 * station pills, turntable toggle, orbit hint and PNG export with a toast).
 */
export function BuilderStage({
  config,
  characterName,
  characterTagline,
  cameraView,
  onCameraViewChange,
  onTurntableChange,
  className,
}: BuilderStageProps) {
  const viewportRef = useRef<CharacterViewportHandle>(null)
  const toastTimerRef = useRef<number | null>(null)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState<StageToast | null>(null)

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
    const filename = `${toFileSlug(characterName)}-${createTimestamp()}.png`
    downloadDataUrl(dataUrl, filename)
    showToast(`Saved ${filename}`, 'success')
  }

  const turntable = config.scene.turntable

  return (
    <section
      className={cn('builder-stage', className)}
      aria-label="3D character preview"
      data-ready={ready ? 'true' : 'false'}
    >
      <CharacterViewport
        ref={viewportRef}
        config={config}
        cameraView={cameraView}
        onReady={handleReady}
        onError={handleError}
        className="builder-stage__viewport"
      />

      <div className="stage-hud stage-hud--top">
        <div className="stage-identity">
          <span className="stage-identity__eyebrow">
            <span className="stage-identity__dot" aria-hidden="true" />
            Live prototype
          </span>
          <h1 className="stage-identity__name">{characterName}</h1>
          <p className="stage-identity__tagline">{characterTagline}</p>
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
        <p className="stage-hint">
          <Icon name="rotate" size={14} />
          <span>Drag to orbit · scroll to zoom</span>
        </p>
        <div className="stage-actions">
          <button
            type="button"
            className={cn('stage-action', turntable && 'is-active')}
            aria-pressed={turntable}
            aria-label="Turntable"
            disabled={!ready}
            title="Turntable — spin the character slowly"
            onClick={() => onTurntableChange(!turntable)}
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
