import { DoubleSide, MeshStandardMaterial } from 'three'
import type { CharacterConfig } from '../types'
import { darken, mixHex, normalizeHex } from '../utils'
import type { MaterialSet } from './types'

const safeHex = (value: string, fallback: string): string => normalizeHex(value) ?? fallback

/**
 * Create the shared PBR material set. Materials are reused across character
 * rebuilds so shader programs are only compiled once.
 */
export function createMaterialSet(): MaterialSet {
  const skin = new MeshStandardMaterial({ color: '#e0a97f', roughness: 0.62, metalness: 0 })
  const hair = new MeshStandardMaterial({
    color: '#6b4226',
    roughness: 0.68,
    metalness: 0,
    side: DoubleSide,
  })
  const eyeWhite = new MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.22, metalness: 0 })
  const iris = new MeshStandardMaterial({ color: '#3f8f6b', roughness: 0.18, metalness: 0 })
  const pupil = new MeshStandardMaterial({ color: '#120e0c', roughness: 0.12, metalness: 0 })
  const hairTie = new MeshStandardMaterial({ color: '#f4efe4', roughness: 0.5, metalness: 0.05 })
  const lips = new MeshStandardMaterial({ color: '#b46b5f', roughness: 0.55, metalness: 0 })
  const top = new MeshStandardMaterial({
    color: '#f0705a',
    roughness: 0.82,
    metalness: 0,
    side: DoubleSide,
  })
  const bottom = new MeshStandardMaterial({
    color: '#232733',
    roughness: 0.84,
    metalness: 0,
    side: DoubleSide,
  })
  const shoe = new MeshStandardMaterial({ color: '#eef1f6', roughness: 0.58, metalness: 0.02 })
  const sole = new MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.72, metalness: 0 })

  const all = [skin, hair, eyeWhite, iris, pupil, hairTie, lips, top, bottom, shoe, sole]

  return {
    skin,
    hair,
    eyeWhite,
    iris,
    pupil,
    hairTie,
    lips,
    top,
    bottom,
    shoe,
    sole,
    dispose: () => {
      for (const material of all) material.dispose()
    },
  }
}

/** Push colour choices from a configuration into the shared materials. */
export function applyConfigToMaterials(materials: MaterialSet, config: CharacterConfig): void {
  const skin = safeHex(config.appearance.skinTone, '#e0a97f')
  const shoeColor = safeHex(config.outfit.shoeColor, '#eef1f6')

  materials.skin.color.set(skin)
  materials.hair.color.set(safeHex(config.appearance.hairColor, '#6b4226'))
  materials.iris.color.set(safeHex(config.appearance.eyeColor, '#3f8f6b'))
  materials.lips.color.set(
    mixHex(skin, config.gender === 'female' ? '#b8465a' : '#a85a4f', config.gender === 'female' ? 0.42 : 0.22),
  )
  materials.top.color.set(safeHex(config.outfit.topColor, '#f0705a'))
  materials.bottom.color.set(safeHex(config.outfit.bottomColor, '#232733'))
  materials.shoe.color.set(shoeColor)
  materials.sole.color.set(config.outfit.shoes === 'boots' ? darken(shoeColor, 0.38) : '#f3f1ea')
}
