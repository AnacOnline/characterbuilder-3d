/**
 * Shared domain types for the character builder.
 * Used by the React UI, the data catalogs and the Three.js engine.
 */

export type Gender = 'female' | 'male'

export type HairStyle = 'bald' | 'short' | 'bob' | 'long' | 'bun' | 'ponytail'

export type TopStyle = 'tank' | 'tee' | 'long-sleeve' | 'none'

export type BottomStyle = 'shorts' | 'pants' | 'skirt'

export type ShoeStyle = 'sneakers' | 'boots' | 'barefoot'

export type PoseId = 'neutral' | 'relaxed' | 'hero' | 'runway' | 'wave' | 'tpose'

export type SceneMood = 'studio' | 'dawn' | 'midnight'

export type CameraView = 'front' | 'three-quarter' | 'side' | 'back'

export type BodyKey = 'height' | 'shoulders' | 'chest' | 'waist' | 'hips' | 'limbs'

/** Body sliders, each 0–100 with 50 as the neutral value. */
export type BodyShape = Record<BodyKey, number>

export interface Appearance {
  /** Hex colour, e.g. `#e8b48f`. */
  skinTone: string
  hairStyle: HairStyle
  hairColor: string
  eyeColor: string
}

export interface Outfit {
  topStyle: TopStyle
  topColor: string
  bottomStyle: BottomStyle
  bottomColor: string
  shoes: ShoeStyle
  shoeColor: string
}

export interface SceneSettings {
  mood: SceneMood
  turntable: boolean
}

/** Complete, serialisable description of a character and its presentation. */
export interface CharacterConfig {
  gender: Gender
  body: BodyShape
  appearance: Appearance
  outfit: Outfit
  pose: PoseId
  scene: SceneSettings
}

export interface CharacterPreset {
  id: string
  name: string
  tagline: string
  config: CharacterConfig
}

/** A labelled colour choice (hex value shared by UI swatches and the 3D materials). */
export interface ColorOption {
  id: string
  name: string
  hex: string
}

/** A generic labelled choice for segmented controls and similar inputs. */
export interface ChoiceOption<T extends string = string> {
  value: T
  label: string
  description?: string
}

/** A body slider definition. */
export interface BodyField {
  key: BodyKey
  label: string
  hint: string
}

/** Tabs available in the builder's control panel. */
export type BuilderTab = 'body' | 'style' | 'outfit' | 'pose'
