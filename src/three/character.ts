import type { CharacterConfig } from '../types'
import { buildBody } from './character/body'
import { buildHair } from './character/hair'
import { buildHead } from './character/head'
import { PartFactory } from './character/helpers'
import { computeBodyMetrics } from './character/metrics'
import { addOutfit } from './character/outfit'
import { applyConfigToMaterials } from './materials'
import type { CharacterInstance, MaterialSet } from './types'

/**
 * Build a complete character from a configuration:
 *   1. push colours into the shared materials
 *   2. create the skeleton + skin geometry
 *   3. layer garments, face and hair
 *
 * All geometry created for this instance is tracked by the factory and freed
 * with `dispose()`. Shared materials are owned by the engine.
 */
export function buildCharacter(config: CharacterConfig, materials: MaterialSet): CharacterInstance {
  applyConfigToMaterials(materials, config)

  const factory = new PartFactory()
  const metrics = computeBodyMetrics(config)
  const { root, joints } = buildBody(factory, metrics, config, materials)

  addOutfit(factory, joints, metrics, config, materials)
  buildHead(factory, joints.head, metrics, config, materials)
  buildHair(factory, joints.head, metrics, config, materials)

  return {
    root,
    joints,
    meshes: factory.meshes,
    dispose: () => factory.dispose(),
  }
}
