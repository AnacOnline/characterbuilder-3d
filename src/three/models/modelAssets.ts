import { Box3, BufferGeometry, Group, Mesh, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { SimplifyModifier } from 'three/examples/jsm/modifiers/SimplifyModifier.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { LOW_POLY_KEEP_RATIO, LOW_POLY_LEVELS } from '../../data'
import { MODEL_HEIGHT } from '../../data/simulation'
import type { LowPolyLevel, MeshStats, ModelId } from '../../types'
import femaleModelUrl from '../../models/female_model.glb?url'
import maleModelUrl from '../../models/male_model.glb?url'

/** Which material group a GLB mesh belongs to. */
export type MeshKind = 'body' | 'eyes'

export interface ModelAsset {
  id: ModelId
  /**
   * Normalised template groups cached for the page lifetime. Clone them with
   * `cloneModelTemplate` before adding to a scene; geometries are shared.
   */
  templates: {
    source: Object3D
    low: Record<LowPolyLevel, Object3D>
  }
  /** Triangle / vertex counts measured from the processed geometry. */
  stats: {
    source: MeshStats
    low: Record<LowPolyLevel, MeshStats>
  }
}

const MODEL_URLS: Record<ModelId, string> = {
  female: femaleModelUrl,
  male: maleModelUrl,
}

const loader = new GLTFLoader()
const simplifier = new SimplifyModifier()
const cache = new Map<ModelId, Promise<ModelAsset>>()

/** Eye meshes keep their original geometry; everything else is the body. */
export function getMeshKind(object: Object3D): MeshKind {
  const label = `${object.name} ${object.parent?.name ?? ''}`
  return /eye/i.test(label) ? 'eyes' : 'body'
}

/** Count triangles, vertices and meshes under `root` (pre-order traversal). */
function measure(root: Object3D): MeshStats {
  let triangles = 0
  let vertices = 0
  let meshes = 0
  root.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    const position = mesh.geometry.getAttribute('position')
    if (!position) return
    const index = mesh.geometry.getIndex()
    triangles += Math.floor((index ? index.count : position.count) / 3)
    vertices += position.count
    meshes++
  })
  return { triangles, vertices, meshes }
}

/**
 * Decimate one geometry with meshoptimizer's `SimplifyModifier`.
 *
 * Only skinning data is kept alongside positions: normals and UV seams would
 * stop `mergeVertices` from welding split vertices (the male GLB is exported
 * with per-face vertices), and without welded topology the simplifier cannot
 * collapse any edge. Flat shading is handled by the material afterwards.
 */
async function decimateGeometry(source: BufferGeometry, ratio: number): Promise<BufferGeometry> {
  const work = source.clone()
  for (const name of Object.keys(work.attributes)) {
    if (name !== 'position' && name !== 'skinIndex' && name !== 'skinWeight') {
      work.deleteAttribute(name)
    }
  }
  work.morphAttributes = {}

  const welded = mergeVertices(work)
  const count = welded.getAttribute('position').count
  const remove = Math.max(0, Math.floor(count * (1 - ratio)))
  const simplified = await simplifier.modify(welded, remove)

  simplified.computeVertexNormals()
  simplified.computeBoundingBox()
  simplified.computeBoundingSphere()
  return simplified
}

async function processModel(id: ModelId): Promise<ModelAsset> {
  const gltf = await loader.loadAsync(MODEL_URLS[id])
  const raw = gltf.scene

  /* Normalise: feet on the floor at the origin, centred on X/Z, fixed height. */
  raw.updateMatrixWorld(true)
  const box = new Box3().setFromObject(raw)
  const size = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const scale = MODEL_HEIGHT / Math.max(size.y, 1e-4)

  const sourceTemplate = new Group()
  sourceTemplate.name = `model-${id}-source`
  sourceTemplate.add(raw)
  sourceTemplate.scale.setScalar(scale)
  sourceTemplate.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  sourceTemplate.updateMatrixWorld(true)

  const sourceMeshes: Mesh[] = []
  raw.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.isMesh) sourceMeshes.push(mesh)
  })
  const kinds = sourceMeshes.map((mesh) => getMeshKind(mesh))

  const stats: ModelAsset['stats'] = {
    source: measure(sourceTemplate),
    low: {} as Record<LowPolyLevel, MeshStats>,
  }
  const lowTemplates = {} as Record<LowPolyLevel, Object3D>

  for (const level of LOW_POLY_LEVELS) {
    // Cloning keeps skeletons working for the rigged male model and gives
    // each level its own tree to swap decimated geometries into.
    const clone = cloneSkeleton(sourceTemplate) as Group
    clone.name = `model-${id}-low-${level}`
    const cloneMeshes: Mesh[] = []
    clone.traverse((object) => {
      const mesh = object as Mesh
      if (mesh.isMesh) cloneMeshes.push(mesh)
    })

    for (let index = 0; index < cloneMeshes.length; index++) {
      const cloneMesh = cloneMeshes[index]
      const sourceMesh = sourceMeshes[index]
      if (!cloneMesh || !sourceMesh) continue
      const kind = kinds[index] ?? getMeshKind(cloneMesh)
      if (kind === 'eyes') continue
      cloneMesh.geometry = await decimateGeometry(
        sourceMesh.geometry,
        LOW_POLY_KEEP_RATIO[level],
      )
    }

    stats.low[level] = measure(clone)
    lowTemplates[level] = clone
  }

  return {
    id,
    templates: { source: sourceTemplate, low: lowTemplates },
    stats,
  }
}

/**
 * Load, normalise and decimate a base model once per page session.
 * The returned templates are shared; use `cloneModelTemplate` per scene.
 */
export function loadModelAsset(id: ModelId): Promise<ModelAsset> {
  const cached = cache.get(id)
  if (cached) return cached
  const pending = processModel(id)
  cache.set(id, pending)
  // Failed loads are evicted so a retry can fetch the GLB again.
  pending.catch(() => {
    if (cache.get(id) === pending) cache.delete(id)
  })
  return pending
}

/** Clone a cached template (skeleton-aware) for use inside an engine scene. */
export function cloneModelTemplate(template: Object3D): Object3D {
  return cloneSkeleton(template)
}
