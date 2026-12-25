import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BODY_FIELDS,
  BODY_RANGE,
  BOTTOM_STYLE_OPTIONS,
  DEFAULT_CHARACTER_NAME,
  DEFAULT_CONFIG,
  EYE_COLORS,
  GENDER_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLE_OPTIONS,
  OUTFIT_COLORS,
  POSE_OPTIONS,
  SHOE_STYLE_OPTIONS,
  SKIN_TONES,
  TOP_STYLE_OPTIONS,
  createDefaultBody,
  createDefaultConfig,
  getPresetById,
  sanitizeCharacterConfig,
} from '../data'
import type { BodyKey, BodyShape, CharacterConfig, SceneSettings } from '../types'
import { clamp, cloneDeep, deepEqual, pickOne, randomAround, readStorage, writeStorage } from '../utils'

/** localStorage key holding the latest builder session. */
export const BUILDER_STORAGE_KEY = 'characterbuilder-3d:builder:v1'

const STORAGE_VERSION = 1

/** How the current character was produced. */
export type BuilderOrigin = 'default' | 'preset' | 'random'

interface BuilderSnapshot {
  config: CharacterConfig
  presetId: string | null
  origin: BuilderOrigin
}

interface PersistedBuilder extends BuilderSnapshot {
  version: number
}

/** The parts of a configuration that describe the character (not the stage). */
function characterPart(config: CharacterConfig) {
  const { gender, body, appearance, outfit, pose } = config
  return { gender, body, appearance, outfit, pose }
}

function createInitialSnapshot(): BuilderSnapshot {
  return { config: createDefaultConfig(), presetId: null, origin: 'default' }
}

function restoreSnapshot(): BuilderSnapshot {
  const stored = readStorage<unknown>(BUILDER_STORAGE_KEY, null)
  if (typeof stored !== 'object' || stored === null) return createInitialSnapshot()
  const record = stored as Record<string, unknown>
  if (record.version !== STORAGE_VERSION) return createInitialSnapshot()

  const config = sanitizeCharacterConfig(record.config)
  const presetId =
    typeof record.presetId === 'string' && getPresetById(record.presetId) ? record.presetId : null
  const origin: BuilderOrigin = presetId
    ? 'preset'
    : record.origin === 'random'
      ? 'random'
      : 'default'
  return { config, presetId, origin }
}

/** Styles worth offering in the randomiser (keeps the first roll dressed). */
const RANDOM_TOP_STYLES = TOP_STYLE_OPTIONS.filter((option) => option.value !== 'none')
const RANDOM_POSES = POSE_OPTIONS.filter((option) => option.value !== 'tpose')

function createRandomConfig(current: CharacterConfig): CharacterConfig {
  const body = {} as BodyShape
  for (const { key } of BODY_FIELDS) {
    body[key] = randomAround(BODY_RANGE.neutral, 26, 10, 90)
  }
  return {
    gender: pickOne(GENDER_OPTIONS).value,
    body,
    appearance: {
      skinTone: pickOne(SKIN_TONES).hex,
      hairStyle: pickOne(HAIR_STYLE_OPTIONS).value,
      hairColor: pickOne(HAIR_COLORS).hex,
      eyeColor: pickOne(EYE_COLORS).hex,
    },
    outfit: {
      topStyle: pickOne(RANDOM_TOP_STYLES).value,
      topColor: pickOne(OUTFIT_COLORS).hex,
      bottomStyle: pickOne(BOTTOM_STYLE_OPTIONS).value,
      bottomColor: pickOne(OUTFIT_COLORS).hex,
      shoes: pickOne(SHOE_STYLE_OPTIONS).value,
      shoeColor: pickOne(OUTFIT_COLORS).hex,
    },
    pose: pickOne(RANDOM_POSES).value,
    // The stage stays where the user left it.
    scene: { ...current.scene },
  }
}

/** Everything a builder UI needs: derived labels, actions and persistence. */
export interface CharacterBuilderApi {
  /** Current complete configuration (character + stage). */
  config: CharacterConfig
  /** Preset the character was started from, or `null` for custom builds. */
  presetId: string | null
  /** Where the character came from. */
  origin: BuilderOrigin
  /** A preset is selected and the character has since been edited away from it. */
  isModified: boolean
  /** Preset card that should read as active (selected and untouched). */
  activePresetId: string | null
  /** Name for the viewport badge. */
  characterName: string
  /** One-line description for the viewport badge. */
  characterTagline: string
  /** True when "Reset" would change something. */
  canReset: boolean
  selectPreset: (id: string) => void
  /** Apply an immutable-style edit recipe to a copy of the current config. */
  updateConfig: (recipe: (draft: CharacterConfig) => void) => void
  setBody: (key: BodyKey, value: number) => void
  resetBody: () => void
  /** Roll a fresh character while keeping the current stage. */
  randomize: () => void
  /** Restore the default character while keeping the current stage. */
  reset: () => void
  setScene: (patch: Partial<SceneSettings>) => void
}

/**
 * Single source of truth for the builder. Character edits are immutable copies
 * persisted to localStorage; the Three.js viewport simply receives `config`.
 */
export function useCharacterBuilder(): CharacterBuilderApi {
  const [snapshot, setSnapshot] = useState<BuilderSnapshot>(restoreSnapshot)
  const { config, presetId, origin } = snapshot

  useEffect(() => {
    const payload: PersistedBuilder = { version: STORAGE_VERSION, config, presetId, origin }
    writeStorage(BUILDER_STORAGE_KEY, payload)
  }, [config, presetId, origin])

  const selectPreset = useCallback((id: string) => {
    const chosen = getPresetById(id)
    if (!chosen) return
    setSnapshot({ config: cloneDeep(chosen.config), presetId: chosen.id, origin: 'preset' })
  }, [])

  const updateConfig = useCallback((recipe: (draft: CharacterConfig) => void) => {
    setSnapshot((previous) => {
      const draft = cloneDeep(previous.config)
      recipe(draft)
      return { ...previous, config: draft }
    })
  }, [])

  const setBody = useCallback(
    (key: BodyKey, value: number) => {
      updateConfig((draft) => {
        draft.body[key] = Math.round(clamp(value, BODY_RANGE.min, BODY_RANGE.max))
      })
    },
    [updateConfig],
  )

  const resetBody = useCallback(() => {
    updateConfig((draft) => {
      draft.body = createDefaultBody()
    })
  }, [updateConfig])

  const randomize = useCallback(() => {
    setSnapshot((previous) => ({
      config: createRandomConfig(previous.config),
      presetId: null,
      origin: 'random',
    }))
  }, [])

  const reset = useCallback(() => {
    setSnapshot((previous) => {
      const fresh = createDefaultConfig()
      fresh.scene = { ...previous.config.scene }
      return { config: fresh, presetId: null, origin: 'default' }
    })
  }, [])

  const setScene = useCallback(
    (patch: Partial<SceneSettings>) => {
      updateConfig((draft) => {
        if (patch.mood !== undefined) draft.scene.mood = patch.mood
        if (patch.turntable !== undefined) draft.scene.turntable = patch.turntable
      })
    },
    [updateConfig],
  )

  const derived = useMemo(() => {
    const preset = presetId ? getPresetById(presetId) : undefined
    const isModified = preset
      ? !deepEqual(characterPart(config), characterPart(preset.config))
      : false
    const characterName = preset ? preset.name : DEFAULT_CHARACTER_NAME
    const characterTagline = preset
      ? isModified
        ? 'Edited preset'
        : preset.tagline
      : origin === 'random'
        ? 'Randomised mix'
        : 'Custom prototype'
    const canReset =
      presetId !== null ||
      origin !== 'default' ||
      !deepEqual(characterPart(config), characterPart(DEFAULT_CONFIG))
    return {
      isModified,
      activePresetId: preset && !isModified ? preset.id : null,
      characterName,
      characterTagline,
      canReset,
    }
  }, [config, presetId, origin])

  return {
    config,
    presetId,
    origin,
    ...derived,
    selectPreset,
    updateConfig,
    setBody,
    resetBody,
    randomize,
    reset,
    setScene,
  }
}
