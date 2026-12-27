import type {
  CameraView,
  ChoiceOption,
  ColorOption,
  DynamicsMode,
  SceneMood,
  SceneMoodOption,
} from '../types'
import { DYNAMICS_MOTION } from './simulation'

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

const WALK = DYNAMICS_MOTION.walk
const RUN = DYNAMICS_MOTION.run
const TURN = DYNAMICS_MOTION.turn
const CIRCULATE = DYNAMICS_MOTION.circulate

/**
 * Scripted motions offered by the Dynamics tab. Speeds, turn rate and orbit
 * radius are quoted from the same Three-free constants the engine uses.
 */
export const DYNAMICS_OPTIONS: readonly ChoiceOption<DynamicsMode>[] = [
  {
    value: 'idle',
    label: 'Idle',
    description: 'Rest T-pose. Pauses scripted motion and eases the heading back to its configured value.',
  },
  {
    value: 'walk',
    label: 'Walk',
    description: `Relaxed stride at ${WALK.speed} u/s that walks the facing heading and follows the rim.`,
  },
  {
    value: 'run',
    label: 'Run',
    description: `Longer, faster stride at ${RUN.speed} u/s with forward lean and pumping arms.`,
  },
  {
    value: 'turn',
    label: 'Turn',
    description: `Stepping turn in place, rotating left at ${TURN.turnRate} deg/s per tempo.`,
  },
  {
    value: 'circulate',
    label: 'Circulate',
    description: `Merges onto a ${CIRCULATE.radius} u orbit around the centre at ${CIRCULATE.speed} u/s and faces the tangent.`,
  },
]

/** Look up a Dynamics tab option, falling back to Idle for unknown modes. */
export function findDynamicsOption(mode: DynamicsMode): ChoiceOption<DynamicsMode> {
  return DYNAMICS_OPTIONS.find((option) => option.value === mode) ?? DYNAMICS_OPTIONS[0]
}
