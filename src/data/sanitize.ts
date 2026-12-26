import type { LowPolyLevel, ModelId, SceneSettings, StudioConfig } from '../types'
import { clamp, normalizeHex, roundTo } from '../utils'
import { SCENE_MOOD_OPTIONS } from './catalogs'
import { DEFAULT_CONFIG } from './defaults'
import { LOW_POLY_LEVELS, MODEL_IDS } from './models'
import { MOVE_SPEED_RANGE } from './simulation'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

function pickFrom<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function pickFinite(value: unknown, fallback: number, min: number, max: number, digits = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const clamped = clamp(value, min, max)
  return digits > 0 ? roundTo(clamped, digits) : Math.round(clamped)
}

function sanitizeScene(raw: unknown): SceneSettings {
  const record = asRecord(raw)
  const fallback = DEFAULT_CONFIG.scene
  return {
    mood: pickFrom(
      SCENE_MOOD_OPTIONS.map((option) => option.value),
      record.mood,
      fallback.mood,
    ),
    guides: pickBoolean(record.guides, fallback.guides),
  }
}

/**
 * Coerce arbitrary data (e.g. restored from localStorage) into a complete,
 * valid `StudioConfig`. Unknown or invalid fields fall back to defaults,
 * so the engine never receives out-of-range values.
 */
export function sanitizeStudioConfig(raw: unknown): StudioConfig {
  const record = asRecord(raw)
  const fallback = DEFAULT_CONFIG
  return {
    model: pickFrom<ModelId>(MODEL_IDS, record.model, fallback.model),
    skinTone:
      (typeof record.skinTone === 'string' ? normalizeHex(record.skinTone) : null) ??
      fallback.skinTone,
    showMesh: pickBoolean(record.showMesh, fallback.showMesh),
    showLowPoly: pickBoolean(record.showLowPoly, fallback.showLowPoly),
    lowPolyLevel: pickFrom<LowPolyLevel>(LOW_POLY_LEVELS, record.lowPolyLevel, fallback.lowPolyLevel),
    rotation: pickFinite(record.rotation, fallback.rotation, 0, 359),
    autoRotate: pickBoolean(record.autoRotate, fallback.autoRotate),
    moveSpeed: pickFinite(
      record.moveSpeed,
      fallback.moveSpeed,
      MOVE_SPEED_RANGE.min,
      MOVE_SPEED_RANGE.max,
      1,
    ),
    scene: sanitizeScene(record.scene),
  }
}
