import type {
  CameraView,
  ChoiceOption,
  ColorOption,
  SceneMood,
  SceneMoodOption,
} from '../types'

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
    preview: ['#2a4c9c', '#070a16'],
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

/** Scene moods keyed by id (handy for exhaustive lookups). */
export const SCENE_MOOD_IDS: readonly SceneMood[] = ['studio', 'dawn', 'midnight']
