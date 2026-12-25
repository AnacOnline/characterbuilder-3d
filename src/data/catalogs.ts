import type {
  BodyField,
  BottomStyle,
  CameraView,
  ChoiceOption,
  ColorOption,
  Gender,
  HairStyle,
  PoseId,
  SceneMood,
  ShoeStyle,
  TopStyle,
} from '../types'

/** Range shared by every body slider. 50 is the neutral value. */
export const BODY_RANGE = { min: 0, max: 100, step: 1, neutral: 50, defaultValue: 50 } as const

export const BODY_FIELDS: readonly BodyField[] = [
  { key: 'height', label: 'Height', hint: 'Overall stature' },
  { key: 'shoulders', label: 'Shoulders', hint: 'Width of the shoulder line' },
  { key: 'chest', label: 'Chest', hint: 'Chest volume and ribcage' },
  { key: 'waist', label: 'Waist', hint: 'Midsection width' },
  { key: 'hips', label: 'Hips', hint: 'Hip width and stance' },
  { key: 'limbs', label: 'Limbs', hint: 'Arm and leg thickness' },
]

export const GENDER_OPTIONS: readonly ChoiceOption<Gender>[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
]

export const SKIN_TONES: readonly ColorOption[] = [
  { id: 'porcelain', name: 'Porcelain', hex: '#f6d9c4' },
  { id: 'sand', name: 'Sand', hex: '#ecc3a1' },
  { id: 'honey', name: 'Honey', hex: '#e0a97f' },
  { id: 'amber', name: 'Amber', hex: '#cf9468' },
  { id: 'bronze', name: 'Bronze', hex: '#b47950' },
  { id: 'sienna', name: 'Sienna', hex: '#93603d' },
  { id: 'umber', name: 'Umber', hex: '#6f472e' },
  { id: 'espresso', name: 'Espresso', hex: '#4c2f20' },
]

export const HAIR_COLORS: readonly ColorOption[] = [
  { id: 'onyx', name: 'Onyx', hex: '#1c1a21' },
  { id: 'espresso', name: 'Espresso', hex: '#3e2a20' },
  { id: 'chestnut', name: 'Chestnut', hex: '#6b4226' },
  { id: 'auburn', name: 'Auburn', hex: '#9a4a2a' },
  { id: 'ginger', name: 'Ginger', hex: '#c96f3a' },
  { id: 'blonde', name: 'Blonde', hex: '#ecc97f' },
  { id: 'silver', name: 'Silver', hex: '#d9dbe3' },
  { id: 'violet', name: 'Violet', hex: '#7b61ff' },
  { id: 'rose', name: 'Rose', hex: '#f07aa0' },
]

export const EYE_COLORS: readonly ColorOption[] = [
  { id: 'espresso', name: 'Espresso', hex: '#3a2a1f' },
  { id: 'hazel', name: 'Hazel', hex: '#7a5a33' },
  { id: 'amber', name: 'Amber', hex: '#c08a2e' },
  { id: 'jade', name: 'Jade', hex: '#3f8f6b' },
  { id: 'ocean', name: 'Ocean', hex: '#3f7fd1' },
  { id: 'steel', name: 'Steel', hex: '#8a97a8' },
  { id: 'violet', name: 'Violet', hex: '#8b6cf0' },
]

export const OUTFIT_COLORS: readonly ColorOption[] = [
  { id: 'ink', name: 'Ink', hex: '#232733' },
  { id: 'slate', name: 'Slate', hex: '#4a5568' },
  { id: 'cloud', name: 'Cloud', hex: '#eef1f6' },
  { id: 'sand', name: 'Sand', hex: '#d9c7a7' },
  { id: 'olive', name: 'Olive', hex: '#6b7a4f' },
  { id: 'forest', name: 'Forest', hex: '#2f6b55' },
  { id: 'teal', name: 'Teal', hex: '#2a8c8c' },
  { id: 'ocean', name: 'Ocean', hex: '#2f6fb0' },
  { id: 'sky', name: 'Sky', hex: '#6fb7e8' },
  { id: 'lime', name: 'Lime', hex: '#c6f24e' },
  { id: 'amber', name: 'Amber', hex: '#f2a93b' },
  { id: 'coral', name: 'Coral', hex: '#f0705a' },
  { id: 'berry', name: 'Berry', hex: '#b8437a' },
  { id: 'plum', name: 'Plum', hex: '#6a4c93' },
  { id: 'cocoa', name: 'Cocoa', hex: '#6b4a39' },
  { id: 'charcoal', name: 'Charcoal', hex: '#14161d' },
]

export const HAIR_STYLE_OPTIONS: readonly ChoiceOption<HairStyle>[] = [
  { value: 'short', label: 'Short' },
  { value: 'bob', label: 'Bob' },
  { value: 'long', label: 'Long' },
  { value: 'bun', label: 'Bun' },
  { value: 'ponytail', label: 'Ponytail' },
  { value: 'bald', label: 'Bald' },
]

export const TOP_STYLE_OPTIONS: readonly ChoiceOption<TopStyle>[] = [
  { value: 'tank', label: 'Tank' },
  { value: 'tee', label: 'Tee' },
  { value: 'long-sleeve', label: 'Long sleeve' },
  { value: 'none', label: 'None' },
]

export const BOTTOM_STYLE_OPTIONS: readonly ChoiceOption<BottomStyle>[] = [
  { value: 'shorts', label: 'Shorts' },
  { value: 'pants', label: 'Pants' },
  { value: 'skirt', label: 'Skirt' },
]

export const SHOE_STYLE_OPTIONS: readonly ChoiceOption<ShoeStyle>[] = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'boots', label: 'Boots' },
  { value: 'barefoot', label: 'Barefoot' },
]

export const POSE_OPTIONS: readonly ChoiceOption<PoseId>[] = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'hero', label: 'Hero' },
  { value: 'runway', label: 'Runway' },
  { value: 'wave', label: 'Wave' },
  { value: 'tpose', label: 'T-Pose' },
]

export interface SceneMoodOption extends ChoiceOption<SceneMood> {
  /** Two-stop gradient used for the UI preview chip. */
  preview: readonly [string, string]
}

export const SCENE_MOOD_OPTIONS: readonly SceneMoodOption[] = [
  {
    value: 'studio',
    label: 'Studio',
    description: 'Cool, even gallery light',
    preview: ['#3a4258', '#12151c'],
  },
  {
    value: 'dawn',
    label: 'Dawn',
    description: 'Warm golden-hour glow',
    preview: ['#ffb26b', '#3b2438'],
  },
  {
    value: 'midnight',
    label: 'Midnight',
    description: 'Deep blue rim-lit stage',
    preview: ['#2b4a8f', '#070a16'],
  },
]

export const CAMERA_VIEW_OPTIONS: readonly ChoiceOption<CameraView>[] = [
  { value: 'front', label: 'Front' },
  { value: 'three-quarter', label: 'Angle' },
  { value: 'side', label: 'Side' },
  { value: 'back', label: 'Back' },
]

/** Look up the human name of a colour in one of the palettes. */
export function findColorName(palette: readonly ColorOption[], hex: string): string {
  return palette.find((option) => option.hex.toLowerCase() === hex.toLowerCase())?.name ?? 'Custom'
}
