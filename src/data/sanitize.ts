import type { Appearance, BodyShape, CharacterConfig, ChoiceOption, Outfit, SceneSettings } from '../types'
import { clamp, normalizeHex } from '../utils'
import {
  BODY_FIELDS,
  BODY_RANGE,
  BOTTOM_STYLE_OPTIONS,
  GENDER_OPTIONS,
  HAIR_STYLE_OPTIONS,
  POSE_OPTIONS,
  SCENE_MOOD_OPTIONS,
  SHOE_STYLE_OPTIONS,
  TOP_STYLE_OPTIONS,
} from './catalogs'
import { DEFAULT_CONFIG, createDefaultBody } from './defaults'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

/** Accept a value only when it is one of the catalog options, otherwise fall back. */
function pickOption<T extends string>(
  options: readonly ChoiceOption<T>[],
  value: unknown,
  fallback: T,
): T {
  return options.some((option) => option.value === value) ? (value as T) : fallback
}

/** Accept any valid 3/6-digit hex colour (normalised) and fall back otherwise. */
function pickHex(value: unknown, fallback: string): string {
  return typeof value === 'string' ? (normalizeHex(value) ?? fallback) : fallback
}

function sanitizeBody(raw: unknown): BodyShape {
  const record = asRecord(raw)
  const body = createDefaultBody()
  for (const { key } of BODY_FIELDS) {
    const value = record[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      body[key] = Math.round(clamp(value, BODY_RANGE.min, BODY_RANGE.max))
    }
  }
  return body
}

function sanitizeAppearance(raw: unknown): Appearance {
  const record = asRecord(raw)
  const fallback = DEFAULT_CONFIG.appearance
  return {
    skinTone: pickHex(record.skinTone, fallback.skinTone),
    hairStyle: pickOption(HAIR_STYLE_OPTIONS, record.hairStyle, fallback.hairStyle),
    hairColor: pickHex(record.hairColor, fallback.hairColor),
    eyeColor: pickHex(record.eyeColor, fallback.eyeColor),
  }
}

function sanitizeOutfit(raw: unknown): Outfit {
  const record = asRecord(raw)
  const fallback = DEFAULT_CONFIG.outfit
  return {
    topStyle: pickOption(TOP_STYLE_OPTIONS, record.topStyle, fallback.topStyle),
    topColor: pickHex(record.topColor, fallback.topColor),
    bottomStyle: pickOption(BOTTOM_STYLE_OPTIONS, record.bottomStyle, fallback.bottomStyle),
    bottomColor: pickHex(record.bottomColor, fallback.bottomColor),
    shoes: pickOption(SHOE_STYLE_OPTIONS, record.shoes, fallback.shoes),
    shoeColor: pickHex(record.shoeColor, fallback.shoeColor),
  }
}

function sanitizeScene(raw: unknown): SceneSettings {
  const record = asRecord(raw)
  const fallback = DEFAULT_CONFIG.scene
  return {
    mood: pickOption(SCENE_MOOD_OPTIONS, record.mood, fallback.mood),
    turntable: typeof record.turntable === 'boolean' ? record.turntable : fallback.turntable,
  }
}

/**
 * Coerce arbitrary data (e.g. restored from localStorage) into a complete,
 * valid `CharacterConfig`. Unknown or invalid fields fall back to defaults,
 * so the engine never receives out-of-range values.
 */
export function sanitizeCharacterConfig(raw: unknown): CharacterConfig {
  const record = asRecord(raw)
  return {
    gender: pickOption(GENDER_OPTIONS, record.gender, DEFAULT_CONFIG.gender),
    body: sanitizeBody(record.body),
    appearance: sanitizeAppearance(record.appearance),
    outfit: sanitizeOutfit(record.outfit),
    pose: pickOption(POSE_OPTIONS, record.pose, DEFAULT_CONFIG.pose),
    scene: sanitizeScene(record.scene),
  }
}
