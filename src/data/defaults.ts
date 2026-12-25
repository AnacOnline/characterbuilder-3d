import type { BodyShape, CharacterConfig } from '../types'
import { cloneDeep } from '../utils'

/** Neutral value for every body slider. */
export const DEFAULT_BODY: Readonly<BodyShape> = {
  height: 50,
  shoulders: 50,
  chest: 50,
  waist: 50,
  hips: 50,
  limbs: 50,
}

/** The character shown on first load and restored by "Reset". */
export const DEFAULT_CONFIG: Readonly<CharacterConfig> = {
  gender: 'female',
  body: { ...DEFAULT_BODY },
  appearance: {
    skinTone: '#e0a97f',
    hairStyle: 'long',
    hairColor: '#6b4226',
    eyeColor: '#3f8f6b',
  },
  outfit: {
    topStyle: 'tee',
    topColor: '#f0705a',
    bottomStyle: 'pants',
    bottomColor: '#232733',
    shoes: 'sneakers',
    shoeColor: '#eef1f6',
  },
  pose: 'relaxed',
  scene: {
    mood: 'studio',
    turntable: false,
  },
}

/** Name shown on the viewport badge until a preset is selected. */
export const DEFAULT_CHARACTER_NAME = 'Nova'

/** Fresh copy of the neutral body sliders. */
export function createDefaultBody(): BodyShape {
  return { ...DEFAULT_BODY }
}

/** Fresh deep copy of the default character configuration. */
export function createDefaultConfig(): CharacterConfig {
  return cloneDeep(DEFAULT_CONFIG) as CharacterConfig
}
