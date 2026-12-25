import type {
  Appearance,
  BodyShape,
  CharacterPreset,
  Gender,
  Outfit,
  PoseId,
  SceneSettings,
} from '../types'

interface PresetPatch {
  gender: Gender
  body: BodyShape
  appearance: Appearance
  outfit: Outfit
  pose: PoseId
  scene: SceneSettings
}

function definePreset(
  id: string,
  name: string,
  tagline: string,
  patch: PresetPatch,
): CharacterPreset {
  return {
    id,
    name,
    tagline,
    config: {
      gender: patch.gender,
      body: { ...patch.body },
      appearance: { ...patch.appearance },
      outfit: { ...patch.outfit },
      pose: patch.pose,
      scene: { ...patch.scene },
    },
  }
}

/** Ready-made characters that showcase the range of the builder. */
export const CHARACTER_PRESETS: readonly CharacterPreset[] = [
  definePreset('nova', 'Nova', 'The Stargazer', {
    gender: 'female',
    body: { height: 56, shoulders: 40, chest: 54, waist: 38, hips: 60, limbs: 46 },
    appearance: { skinTone: '#b47950', hairStyle: 'bun', hairColor: '#d9dbe3', eyeColor: '#3f7fd1' },
    outfit: { topStyle: 'tank', topColor: '#6fb7e8', bottomStyle: 'pants', bottomColor: '#14161d', shoes: 'sneakers', shoeColor: '#eef1f6' },
    pose: 'relaxed',
    scene: { mood: 'midnight', turntable: false },
  }),
  definePreset('atlas', 'Atlas', 'The Vanguard', {
    gender: 'male',
    body: { height: 64, shoulders: 74, chest: 68, waist: 44, hips: 48, limbs: 70 },
    appearance: { skinTone: '#cf9468', hairStyle: 'short', hairColor: '#3e2a20', eyeColor: '#7a5a33' },
    outfit: { topStyle: 'tee', topColor: '#2f6b55', bottomStyle: 'pants', bottomColor: '#232733', shoes: 'sneakers', shoeColor: '#eef1f6' },
    pose: 'hero',
    scene: { mood: 'studio', turntable: false },
  }),
  definePreset('kai', 'Kai', 'The Sprinter', {
    gender: 'male',
    body: { height: 56, shoulders: 62, chest: 58, waist: 42, hips: 48, limbs: 64 },
    appearance: { skinTone: '#93603d', hairStyle: 'short', hairColor: '#1c1a21', eyeColor: '#3a2a1f' },
    outfit: { topStyle: 'tee', topColor: '#f2a93b', bottomStyle: 'shorts', bottomColor: '#232733', shoes: 'sneakers', shoeColor: '#eef1f6' },
    pose: 'runway',
    scene: { mood: 'dawn', turntable: false },
  }),
  definePreset('aria', 'Aria', 'The Muse', {
    gender: 'female',
    body: { height: 58, shoulders: 38, chest: 52, waist: 34, hips: 64, limbs: 42 },
    appearance: { skinTone: '#ecc3a1', hairStyle: 'bob', hairColor: '#9a4a2a', eyeColor: '#3f8f6b' },
    outfit: { topStyle: 'long-sleeve', topColor: '#6a4c93', bottomStyle: 'skirt', bottomColor: '#232733', shoes: 'boots', shoeColor: '#6b4a39' },
    pose: 'relaxed',
    scene: { mood: 'dawn', turntable: false },
  }),
  definePreset('milo', 'Milo', 'The Loaf', {
    gender: 'male',
    body: { height: 46, shoulders: 52, chest: 52, waist: 56, hips: 56, limbs: 54 },
    appearance: { skinTone: '#f6d9c4', hairStyle: 'short', hairColor: '#ecc97f', eyeColor: '#3f7fd1' },
    outfit: { topStyle: 'tee', topColor: '#6b7a4f', bottomStyle: 'shorts', bottomColor: '#4a5568', shoes: 'sneakers', shoeColor: '#f0705a' },
    pose: 'wave',
    scene: { mood: 'studio', turntable: false },
  }),
  definePreset('zara', 'Zara', 'The Pathfinder', {
    gender: 'female',
    body: { height: 62, shoulders: 48, chest: 48, waist: 40, hips: 56, limbs: 58 },
    appearance: { skinTone: '#6f472e', hairStyle: 'ponytail', hairColor: '#3e2a20', eyeColor: '#c08a2e' },
    outfit: { topStyle: 'tank', topColor: '#6b7a4f', bottomStyle: 'pants', bottomColor: '#6b4a39', shoes: 'boots', shoeColor: '#232733' },
    pose: 'hero',
    scene: { mood: 'dawn', turntable: false },
  }),
]

/** Find a preset by id. */
export function getPresetById(id: string): CharacterPreset | undefined {
  return CHARACTER_PRESETS.find((preset) => preset.id === id)
}
