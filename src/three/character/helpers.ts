import { Group, Mesh, type BufferGeometry, type Material, type Object3D } from 'three'
import { clamp, smoothstep } from '../../utils'
import type { BodyMetrics } from '../types'

/** World/local position, rotation or scale tuple. */
export type Vec3 = readonly [number, number, number]

export interface MeshOptions {
  position?: Vec3
  rotation?: Vec3
  scale?: Vec3
  castShadow?: boolean
  receiveShadow?: boolean
  name?: string
}

/**
 * Sculpt a soft chest volume directly into a torso-space lathe (the skin
 * torso and its garment overlays share the same normalized profile space):
 * front vertices are pushed forward around two breast centres. Being a smooth
 * displacement of the base mesh it blends into the ribcage without seams.
 *
 * `clearance` widens the field for clothing so fabric always drapes over the
 * skin volume instead of intersecting it.
 */
export function sculptBust(geometry: BufferGeometry, m: BodyMetrics, clearance = 0): void {
  if (m.gender !== 'female' || m.bustSize <= 0) return
  const position = geometry.getAttribute('position')
  const cx = 0.06
  const cy = m.chestY - 0.004
  const rx = 0.072
  const ry = 0.066
  const amp = 0.1 * (m.bustSize + clearance)
  for (let i = 0; i < position.count; i++) {
    const xN = position.getX(i)
    const y = position.getY(i)
    const zN = position.getZ(i)
    const radius = Math.hypot(xN, zN)
    if (radius < 1e-4) continue
    const frontness = smoothstep((zN / radius - 0.02) / 0.48)
    if (frontness <= 0) continue
    const x = xN * m.chestHalfWidth
    const dx = (x - cx) / rx
    const dy = (y - cy) / ry
    // Soft union of the two breast volumes keeps the centre fuller than a
    // hard max would, so the valley between them shades gently instead of
    // collapsing into a dark crease.
    const g = Math.exp(-0.5 * (dx * dx + dy * dy))
    const weight = g + g - g * g
    position.setZ(i, zN + (amp * weight * frontness) / m.chestHalfDepth)
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
}

/**
 * Ease the front-to-back depth of a pelvis-space lathe below the hip joints.
 * Applied identically to the skin pelvis and the hip garment so trousers flow
 * into the thigh tubes without bulging between the legs; because the same
 * squash applies to both, fabric keeps its clearance over the body.
 */
export function tuckPelvis(geometry: BufferGeometry, m: BodyMetrics, amount = 0.34): void {
  const position = geometry.getAttribute('position')
  const span = Math.max(0.04, m.hipJointY - m.crotchY + 0.02)
  for (let i = 0; i < position.count; i++) {
    const below = m.hipJointY - position.getY(i)
    if (below <= 0) continue
    const t = clamp(below / span, 0, 1)
    position.setZ(i, position.getZ(i) * (1 - amount * smoothstep(t)))
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
}

/**
 * Small builder utility for a single character build. Every geometry passed to
 * `add()` is owned by the factory so the whole character can be freed with one
 * `dispose()` call (materials stay shared and are not touched).
 */
export class PartFactory {
  readonly geometries: BufferGeometry[] = []
  readonly meshes: Mesh[] = []

  /** Create a mesh, apply transform options and attach it to `parent`. */
  add(parent: Object3D, geometry: BufferGeometry, material: Material, options: MeshOptions = {}): Mesh {
    const mesh = new Mesh(geometry, material)
    if (options.position) mesh.position.set(...options.position)
    if (options.rotation) mesh.rotation.set(...options.rotation)
    if (options.scale) mesh.scale.set(...options.scale)
    mesh.castShadow = options.castShadow ?? true
    mesh.receiveShadow = options.receiveShadow ?? false
    if (options.name) mesh.name = options.name
    parent.add(mesh)
    this.geometries.push(geometry)
    this.meshes.push(mesh)
    return mesh
  }

  /** Create and attach a joint / grouping node. */
  group(parent: Object3D, position?: Vec3, name?: string): Group {
    const node = new Group()
    if (name) node.name = name
    if (position) node.position.set(...position)
    parent.add(node)
    return node
  }

  /** Dispose every geometry created through this factory. */
  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose()
    this.geometries.length = 0
    this.meshes.length = 0
  }
}
