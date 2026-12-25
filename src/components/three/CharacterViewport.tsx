import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import { createCharacterEngine, type CharacterEngine } from '../../three'
import type { CameraView, CharacterConfig } from '../../types'
import { cn } from '../../utils'
import { Button } from '../ui/Button'

/** Imperative actions exposed on the viewport (PNG capture, camera moves). */
export interface CharacterViewportHandle {
  /** Render the current frame and return it as a PNG data URL (or null). */
  captureImage: () => string | null
  /** Fly the orbit camera to one of the preset stations. */
  setCameraView: (view: CameraView, options?: { immediate?: boolean }) => void
}

export interface CharacterViewportProps {
  /** Complete character + scene configuration. Updates are applied in place. */
  config: CharacterConfig
  /** Camera station the studio starts at. Later changes fly the camera there. */
  cameraView?: CameraView
  /** Forwarded React 19 ref exposing the imperative handle. */
  ref?: Ref<CharacterViewportHandle>
  /** Called once the first frame has been rendered. */
  onReady?: () => void
  /** Called when WebGL cannot start or its context is lost. */
  onError?: (message: string) => void
  className?: string
}

/**
 * React host for the Three.js studio. All Three.js usage stays inside
 * `src/three`; this component only owns the DOM node, configuration plumbing,
 * loading state and a friendly WebGL fallback with retry.
 */
export function CharacterViewport({
  config,
  cameraView = 'three-quarter',
  ref,
  onReady,
  onError,
  className,
}: CharacterViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<CharacterEngine | null>(null)
  const appliedViewRef = useRef<CameraView | null>(null)

  // Latest props/callbacks readable from the engine lifecycle without
  // recreating the WebGL context on every change.
  const configRef = useRef(config)
  const cameraViewRef = useRef(cameraView)
  const onReadyRef = useRef(onReady)
  const onErrorRef = useRef(onError)

  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    configRef.current = config
    cameraViewRef.current = cameraView
    onReadyRef.current = onReady
    onErrorRef.current = onError
  })

  // Create (and on cleanup dispose) the Three.js engine for each attempt.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const engine = createCharacterEngine({
      container,
      config: configRef.current,
      cameraView: cameraViewRef.current,
      onReady: () => {
        setReady(true)
        onReadyRef.current?.()
      },
      onError: (message) => {
        setError(message)
        onErrorRef.current?.(message)
      },
    })

    engineRef.current = engine
    appliedViewRef.current = cameraViewRef.current

    return () => {
      engineRef.current = null
      appliedViewRef.current = null
      engine.dispose()
    }
  }, [attempt])

  // Push configuration changes into the running engine.
  useEffect(() => {
    engineRef.current?.setConfig(config)
  }, [config, attempt])

  // Fly to explicit camera-view changes (the initial view is handled on create).
  useEffect(() => {
    if (appliedViewRef.current === cameraView) return
    appliedViewRef.current = cameraView
    engineRef.current?.setCameraView(cameraView)
  }, [cameraView, attempt])

  useImperativeHandle(
    ref,
    () => ({
      captureImage: () => engineRef.current?.captureImage() ?? null,
      setCameraView: (view, options) => {
        appliedViewRef.current = view
        engineRef.current?.setCameraView(view, options)
      },
    }),
    [],
  )

  const handleRetry = () => {
    setError(null)
    setReady(false)
    setAttempt((value) => value + 1)
  }

  return (
    <div
      className={cn('character-viewport', className)}
      data-ready={ready ? 'true' : 'false'}
    >
      <div ref={containerRef} className="character-viewport__canvas" />

      {!ready && !error ? (
        <div className="character-viewport__loading" role="status" aria-live="polite">
          <span className="character-viewport__spinner" aria-hidden="true" />
          <span className="character-viewport__loading-text">Preparing the studio…</span>
        </div>
      ) : null}

      {error ? (
        <div className="character-viewport__error" role="alert">
          <span className="character-viewport__error-badge">
            <span className="character-viewport__error-dot" aria-hidden="true" />
            3D preview unavailable
          </span>
          <p className="character-viewport__error-text">{error}</p>
          <Button variant="secondary" size="sm" icon="reset" onClick={handleRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  )
}
