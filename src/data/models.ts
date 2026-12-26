import type {
  ChoiceOption,
  LowPolyLevel,
  MeshStats,
  ModelId,
  ModelInfo,
  StudioConfig,
} from '../types'
import { formatCount } from '../utils'

/** Base models in display order (also the order used by the model rail). */
export const MODEL_IDS: readonly ModelId[] = ['female', 'male']

/** Low-poly decimation steps in ascending order of detail removed. */
export const LOW_POLY_LEVELS: readonly LowPolyLevel[] = ['light', 'medium', 'heavy']

/** Share of the source body triangles kept by each low-poly level. */
export const LOW_POLY_KEEP_RATIO: Record<LowPolyLevel, number> = {
  light: 0.6,
  medium: 0.35,
  heavy: 0.2,
}

export const LOW_POLY_LEVEL_OPTIONS: readonly ChoiceOption<LowPolyLevel>[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Keeps about 60% of the body triangles — silhouette stays smooth.',
  },
  {
    value: 'medium',
    label: 'Medium',
    description: 'Keeps about 35% of the body triangles — clear facets, readable shape.',
  },
  {
    value: 'heavy',
    label: 'Heavy',
    description: 'Keeps about 20% of the body triangles — bold, chunky low-poly look.',
  },
]

const CC_BY_4 = 'https://creativecommons.org/licenses/by/4.0/'

/**
 * Metadata for the GLB files shipped in `src/models`.
 * Triangle and vertex counts are measured from the processed geometry:
 * the source mesh as loaded, and each low-poly level after `SimplifyModifier`
 * decimation (eye meshes are kept intact).
 */
export const MODEL_INFO: Record<ModelId, ModelInfo> = {
  female: {
    id: 'female',
    name: 'Female Base',
    tagline: 'High-detail base mesh',
    badge: 'High-detail',
    rigged: false,
    stats: {
      source: { triangles: 13014, vertices: 8492, meshes: 3 },
      lowPoly: {
        light: { triangles: 8816, vertices: 6393, meshes: 3 },
        medium: { triangles: 6194, vertices: 5082, meshes: 3 },
        heavy: { triangles: 4618, vertices: 4294, meshes: 3 },
      },
    },
    credit: {
      author: 'DuNguyn - Assets store',
      authorUrl: 'https://sketchfab.com/nguyenvuduc2000',
      title: 'Free Pack - Female Base Mesh',
      sourceUrl:
        'https://sketchfab.com/3d-models/free-pack-female-base-mesh-9f531dd8102c4fb195e4310f21557c1a',
      license: 'CC-BY-4.0',
      licenseUrl: CC_BY_4,
    },
  },
  male: {
    id: 'male',
    name: 'Male Base',
    tagline: 'Low-poly body with Mixamo rig',
    badge: 'Low-poly · rigged',
    rigged: true,
    stats: {
      source: { triangles: 2954, vertices: 5986, meshes: 1 },
      lowPoly: {
        light: { triangles: 1772, vertices: 888, meshes: 1 },
        medium: { triangles: 1034, vertices: 519, meshes: 1 },
        heavy: { triangles: 590, vertices: 297, meshes: 1 },
      },
    },
    credit: {
      author: 'Jithran',
      authorUrl: 'https://sketchfab.com/theassman',
      title: 'Male base character low poly',
      sourceUrl:
        'https://sketchfab.com/3d-models/male-base-character-low-poly-127bc5c2e03b49b3a441e06da3dc5a1e',
      license: 'CC-BY-4.0',
      licenseUrl: CC_BY_4,
    },
  },
}

/** Low-poly stats for a model at one decimation level. */
export function getLowPolyStats(model: ModelId, level: LowPolyLevel): MeshStats {
  return MODEL_INFO[model].stats.lowPoly[level]
}

/** Percentage of triangles removed by decimation, e.g. `52` for 52% fewer. */
export function reductionPercent(source: MeshStats, lowPoly: MeshStats): number {
  if (source.triangles <= 0) return 0
  return Math.round((1 - lowPoly.triangles / source.triangles) * 100)
}

/** Name + one-line description shown in the stage HUD for the current config. */
export function describeStage(config: StudioConfig): { name: string; tagline: string } {
  const info = MODEL_INFO[config.model]
  const low = info.stats.lowPoly[config.lowPolyLevel]
  if (config.showMesh && config.showLowPoly) {
    return { name: info.name, tagline: 'Source mesh + low-poly cage' }
  }
  if (config.showMesh) {
    return { name: info.name, tagline: `Source mesh · ${formatCount(info.stats.source.triangles)} tris` }
  }
  if (config.showLowPoly) {
    return {
      name: info.name,
      tagline: `Low-poly (${config.lowPolyLevel}) · ${formatCount(low.triangles)} tris`,
    }
  }
  return { name: info.name, tagline: 'Both mesh layers removed' }
}
