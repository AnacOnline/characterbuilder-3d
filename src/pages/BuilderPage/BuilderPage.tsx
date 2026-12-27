import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AppHeader,
  BuilderPanel,
  BuilderStage,
  Icon,
  ModelRail,
  type BuilderStageHandle,
} from '../../components'
import { DEFAULT_CAMERA_VIEW } from '../../data'
import { useCharacterBuilder, usePageTitle } from '../../hooks'
import type { BuilderTab, CameraView, MoveDirection, StudioTelemetry } from '../../types'

/**
 * Builder page: base-model rail, live Three.js simulation stage and the
 * tabbed Mesh / Motion / Dynamics / Scene panel, wired together by `useCharacterBuilder`.
 */
export function BuilderPage() {
  usePageTitle('Builder — Character Builder 3D')
  const builder = useCharacterBuilder()
  const resetBuilder = builder.reset
  const rotateBuilderBy = builder.rotateBy
  const [tab, setTab] = useState<BuilderTab>('mesh')
  const [cameraView, setCameraView] = useState<CameraView>(DEFAULT_CAMERA_VIEW)
  const [telemetry, setTelemetry] = useState<StudioTelemetry>(() => ({
    x: 0,
    z: 0,
    heading: builder.config.rotation,
    moving: false,
    dynamics: 'idle',
    speed: 0,
    gait: 0,
  }))
  const stageRef = useRef<BuilderStageHandle>(null)

  const handleMoveStart = useCallback((direction: MoveDirection) => {
    stageRef.current?.setMoveDirection(direction, true)
  }, [])

  const handleMoveEnd = useCallback((direction: MoveDirection) => {
    stageRef.current?.setMoveDirection(direction, false)
  }, [])

  const handleNudge = useCallback((direction: MoveDirection) => {
    stageRef.current?.nudge(direction)
  }, [])

  const handleResetPosition = useCallback(() => {
    stageRef.current?.resetPosition()
  }, [])

  const handleCameraReset = useCallback(() => {
    stageRef.current?.setCameraView(cameraView)
  }, [cameraView])

  const handleResetStudio = useCallback(() => {
    resetBuilder()
    setCameraView(DEFAULT_CAMERA_VIEW)
    // Fly even when the state already sits on the default station (after a manual orbit).
    stageRef.current?.setCameraView(DEFAULT_CAMERA_VIEW)
    stageRef.current?.resetPosition()
  }, [resetBuilder])

  const atCentre = Math.hypot(telemetry.x, telemetry.z) < 0.01
  const canResetStudio =
    builder.canReset || !atCentre || cameraView !== DEFAULT_CAMERA_VIEW

  return (
    <div className="builder-page">
      <AppHeader
        actions={
          <Link to="/about" className="btn btn--ghost btn--sm btn--collapse-sm">
            <Icon name="info" size={16} className="btn__icon" />
            <span className="btn__label">How it works</span>
          </Link>
        }
      />

      <main className="builder-workspace">
        <ModelRail
          className="builder-workspace__rail"
          config={builder.config}
          canReset={canResetStudio}
          onModelChange={builder.selectModel}
          onReset={handleResetStudio}
        />

        <BuilderStage
          ref={stageRef}
          className="builder-workspace__stage"
          config={builder.config}
          cameraView={cameraView}
          telemetry={telemetry}
          onCameraViewChange={setCameraView}
          onAutoRotateChange={builder.setAutoRotate}
          onTelemetry={setTelemetry}
          onRotateStep={rotateBuilderBy}
          onDynamicsInterrupt={() => builder.setDynamicsMode('idle')}
        />

        <BuilderPanel
          className="builder-workspace__panel"
          config={builder.config}
          tab={tab}
          onTabChange={setTab}
          updateConfig={builder.updateConfig}
          onRotateBy={rotateBuilderBy}
          telemetry={telemetry}
          cameraView={cameraView}
          onMoveStart={handleMoveStart}
          onMoveEnd={handleMoveEnd}
          onNudge={handleNudge}
          onResetPosition={handleResetPosition}
          onCameraViewChange={setCameraView}
          onCameraReset={handleCameraReset}
          onDynamicsModeChange={builder.setDynamicsMode}
          onDynamicsTempoChange={builder.setDynamicsTempo}
        />
      </main>
    </div>
  )
}
