import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_CONFIG,
  DYNAMICS_TEMPO_RANGE,
  MOVE_SPEED_RANGE,
  createDefaultConfig,
  sanitizeStudioConfig,
} from '../data'
import type { DynamicsMode, LowPolyLevel, ModelId, SceneSettings, StudioConfig } from '../types'
import { clamp, cloneDeep, deepEqual, readStorage, roundTo, wrapDegrees, writeStorage } from '../utils'

/** localStorage key holding the latest studio session. */
export const BUILDER_STORAGE_KEY = 'characterbuilder-3d:studio:v1'

const STORAGE_VERSION = 1

interface PersistedStudio {
  version: number
  config: StudioConfig
}

function restoreConfig(): StudioConfig {
  const stored = readStorage<unknown>(BUILDER_STORAGE_KEY, null)
  if (typeof stored !== 'object' || stored === null) return createDefaultConfig()
  const record = stored as Record<string, unknown>
  if (record.version !== STORAGE_VERSION) return createDefaultConfig()
  return sanitizeStudioConfig(record.config)
}

/** Everything the studio UI needs: the persisted config, actions and reset state. */
export interface CharacterBuilderApi {
  /** Current complete studio configuration. */
  config: StudioConfig
  /** True when "Reset studio" would change the configuration. */
  canReset: boolean
  selectModel: (model: ModelId) => void
  setSkinTone: (hex: string) => void
  setMeshVisible: (visible: boolean) => void
  setLowPolyVisible: (visible: boolean) => void
  setLowPolyLevel: (level: LowPolyLevel) => void
  /** Set the heading in degrees (wrapped into 0–359). */
  setRotation: (degrees: number) => void
  /** Step the heading by a signed delta, e.g. +15° for Q. */
  rotateBy: (deltaDegrees: number) => void
  setAutoRotate: (autoRotate: boolean) => void
  setMoveSpeed: (speed: number) => void
  /** Select a scripted dynamic motion (`idle` pauses it); any motion turns auto-rotate off. */
  setDynamicsMode: (mode: DynamicsMode) => void
  /** Set the dynamics tempo multiplier (clamped to 0.5–1.5). */
  setDynamicsTempo: (tempo: number) => void
  setScene: (patch: Partial<SceneSettings>) => void
  /** Apply an immutable-style edit recipe to a copy of the current config. */
  updateConfig: (recipe: (draft: StudioConfig) => void) => void
  /** Restore the shipped defaults (movement position and camera are engine/UI state). */
  reset: () => void
}

/**
 * Single source of truth for the studio configuration. Edits are immutable
 * copies persisted to localStorage; the Three.js viewport simply receives
 * `config`.
 */
export function useCharacterBuilder(): CharacterBuilderApi {
  const [config, setConfig] = useState<StudioConfig>(restoreConfig)

  useEffect(() => {
    const payload: PersistedStudio = { version: STORAGE_VERSION, config }
    writeStorage(BUILDER_STORAGE_KEY, payload)
  }, [config])

  const updateConfig = useCallback((recipe: (draft: StudioConfig) => void) => {
    setConfig((previous) => {
      const draft = cloneDeep(previous)
      recipe(draft)
      return deepEqual(previous, draft) ? previous : draft
    })
  }, [])

  const selectModel = useCallback(
    (model: ModelId) => {
      updateConfig((draft) => {
        draft.model = model
      })
    },
    [updateConfig],
  )

  const setSkinTone = useCallback(
    (hex: string) => {
      updateConfig((draft) => {
        draft.skinTone = hex
      })
    },
    [updateConfig],
  )

  const setMeshVisible = useCallback(
    (visible: boolean) => {
      updateConfig((draft) => {
        draft.showMesh = visible
      })
    },
    [updateConfig],
  )

  const setLowPolyVisible = useCallback(
    (visible: boolean) => {
      updateConfig((draft) => {
        draft.showLowPoly = visible
      })
    },
    [updateConfig],
  )

  const setLowPolyLevel = useCallback(
    (level: LowPolyLevel) => {
      updateConfig((draft) => {
        draft.lowPolyLevel = level
      })
    },
    [updateConfig],
  )

  const setRotation = useCallback(
    (degrees: number) => {
      updateConfig((draft) => {
        draft.rotation = wrapDegrees(degrees)
        draft.dynamics.mode = 'idle'
      })
    },
    [updateConfig],
  )

  const rotateBy = useCallback(
    (deltaDegrees: number) => {
      updateConfig((draft) => {
        draft.rotation = wrapDegrees(draft.rotation + deltaDegrees)
        draft.dynamics.mode = 'idle'
      })
    },
    [updateConfig],
  )

  const setAutoRotate = useCallback(
    (autoRotate: boolean) => {
      updateConfig((draft) => {
        draft.autoRotate = autoRotate
        if (autoRotate) draft.dynamics.mode = 'idle'
      })
    },
    [updateConfig],
  )

  const setMoveSpeed = useCallback(
    (speed: number) => {
      updateConfig((draft) => {
        draft.moveSpeed = roundTo(clamp(speed, MOVE_SPEED_RANGE.min, MOVE_SPEED_RANGE.max), 1)
      })
    },
    [updateConfig],
  )

  const setDynamicsMode = useCallback(
    (mode: DynamicsMode) => {
      updateConfig((draft) => {
        draft.dynamics.mode = mode
        if (mode !== 'idle') draft.autoRotate = false
      })
    },
    [updateConfig],
  )

  const setDynamicsTempo = useCallback(
    (tempo: number) => {
      updateConfig((draft) => {
        draft.dynamics.tempo = roundTo(
          clamp(tempo, DYNAMICS_TEMPO_RANGE.min, DYNAMICS_TEMPO_RANGE.max),
          2,
        )
      })
    },
    [updateConfig],
  )

  const setScene = useCallback(
    (patch: Partial<SceneSettings>) => {
      updateConfig((draft) => {
        if (patch.mood !== undefined) draft.scene.mood = patch.mood
        if (patch.guides !== undefined) draft.scene.guides = patch.guides
      })
    },
    [updateConfig],
  )

  const reset = useCallback(() => {
    setConfig(createDefaultConfig())
  }, [])

  const canReset = useMemo(() => !deepEqual(config, DEFAULT_CONFIG), [config])

  return {
    config,
    canReset,
    selectModel,
    setSkinTone,
    setMeshVisible,
    setLowPolyVisible,
    setLowPolyLevel,
    setRotation,
    rotateBy,
    setAutoRotate,
    setMoveSpeed,
    setDynamicsMode,
    setDynamicsTempo,
    setScene,
    updateConfig,
    reset,
  }
}
