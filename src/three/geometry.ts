import {
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Vector2,
  type Material,
  type Mesh,
  type Object3D,
} from 'three'
import { lerp, smoothstep } from '../utils'

/** A lathe profile point: `[radius, y]`. */
export type ProfilePoint = readonly [radius: number, y: number]

/** Build a lathe (surface of revolution around Y) from `[radius, y]` tuples or `Vector2(radius, y)` points. */
export function createLatheGeometry(
  points: readonly (ProfilePoint | Vector2)[],
  radialSegments = 32,
): LatheGeometry {
  const vectors = points.map((point) =>
    point instanceof Vector2
      ? new Vector2(Math.max(0, point.x), point.y)
      : new Vector2(Math.max(0, point[0]), point[1]),
  )
  return new LatheGeometry(vectors, radialSegments)
}

export interface LimbGeometryOptions {
  /** Distance between the top joint (at `y = 0`) and bottom joint (at `y = -length`). */
  length: number
  /** Radius at the top joint. */
  topRadius: number
  /** Radius at the bottom joint. */
  bottomRadius: number
  /** Extra radius around the muscle belly. */
  bulge?: number
  /** Where the bulge peaks: 0 = bottom joint, 1 = top joint. */
  bulgePosition?: number
  bulgeWidth?: number
  radialSegments?: number
  capSegments?: number
  shaftSegments?: number
}

/**
 * Capsule-like limb: a tapered shaft with hemispherical caps extending one
 * radius beyond each joint. Chained between two joints the caps overlap and
 * hide the seam while the limb bends.
 */
export function createLimbGeometry({
  length,
  topRadius,
  bottomRadius,
  bulge = 0,
  bulgePosition = 0.66,
  bulgeWidth = 0.22,
  radialSegments = 24,
  capSegments = 6,
  shaftSegments = 14,
}: LimbGeometryOptions): LatheGeometry {
  const points: Vector2[] = []
  const sigma2 = 2 * bulgeWidth * bulgeWidth

  // Bottom cap: from the bottom apex up to the bottom joint ring (profile goes bottom → top).
  for (let i = 0; i <= capSegments; i++) {
    const angle = -Math.PI / 2 + (i / capSegments) * (Math.PI / 2)
    const r = bottomRadius * Math.cos(angle)
    points.push(new Vector2(Math.max(0, r), -length + bottomRadius * Math.sin(angle)))
  }

  // Shaft from bottom joint to top joint.
  for (let i = 1; i < shaftSegments; i++) {
    const s = i / shaftSegments
    const belly = bulge * Math.exp(-((s - bulgePosition) ** 2) / sigma2)
    points.push(new Vector2(Math.max(0.001, lerp(bottomRadius, topRadius, s) + belly), -length + s * length))
  }

  // Top cap: from the top joint ring to the top apex.
  for (let i = 0; i <= capSegments; i++) {
    const angle = (i / capSegments) * (Math.PI / 2)
    const r = topRadius * Math.cos(angle)
    points.push(new Vector2(Math.max(0, r), topRadius * Math.sin(angle)))
  }

  return new LatheGeometry(points, radialSegments)
}

export interface GarmentTubeOptions {
  /** Distance between the top hem and bottom hem. */
  length: number
  topRadius: number
  bottomRadius: number
  /** Extra radius around the garment belly (e.g. a calf muscle). */
  bulge?: number
  bulgePosition?: number
  bulgeWidth?: number
  /** Visible fabric thickness at each hem (inner lip). */
  thickness?: number
  radialSegments?: number
  segments?: number
}

/**
 * Open rolled-hem tube used for sleeves, shorts and trouser legs. Unlike the
 * limb helper its ends are flat, so hems read as real garment openings. Pair
 * it with a double-sided material.
 */
export function createGarmentTubeGeometry({
  length,
  topRadius,
  bottomRadius,
  bulge = 0,
  bulgePosition = 0.6,
  bulgeWidth = 0.26,
  thickness = 0.009,
  radialSegments = 26,
  segments = 12,
}: GarmentTubeOptions): LatheGeometry {
  const t = Math.min(thickness, topRadius * 0.4, bottomRadius * 0.4)
  const lip = Math.min(0.012, length * 0.2)
  const sigma2 = 2 * bulgeWidth * bulgeWidth

  const points: Vector2[] = [
    new Vector2(Math.max(0.001, bottomRadius - t), -length + lip),
    new Vector2(bottomRadius, -length),
  ]

  for (let i = 1; i < segments; i++) {
    // `s` runs 0 at the bottom hem → 1 at the top hem, matching the Y ramp.
    const s = i / segments
    const belly = bulge * Math.exp(-((s - bulgePosition) ** 2) / sigma2)
    points.push(
      new Vector2(Math.max(0.001, lerp(bottomRadius, topRadius, s) + belly), -length * (1 - s)),
    )
  }

  points.push(new Vector2(topRadius, 0))
  points.push(new Vector2(Math.max(0.001, topRadius - t), lip))

  return new LatheGeometry(points, radialSegments)
}

export interface HairShellOptions {
  /** Head half extents (world units). */
  halfWidth: number
  halfHeight: number
  halfDepth: number
  /** Normalized head radius (0–1) at a given height fraction (0 chin … 1 crown). */
  radiusAt: (heightFraction: number) => number
  /** Height fraction where the hairline sits at the forehead (`+Z`). */
  frontLine: number
  /** Height fraction where the hairline sits at the nape (`-Z`). */
  backLine: number
  /** Extra normalized radius added on top of the scalp (hair volume). */
  lift?: number
  /** Extra height at the apex of the hair above the crown. */
  crownLift?: number
  radialSegments?: number
  heightSegments?: number
}

/**
 * Rows of the shell follow the real scalp profile from the hairline up to
 * `CROWN_START`, then blend into a smooth elliptical cap so the top of the
 * hair reads as a rounded dome instead of inheriting a flat crown.
 */
const CROWN_START = 0.84
const CROWN_ROWS = 6

/**
 * Hair shell hugging the actual head silhouette. It is generated from the
 * head's radius profile so the hairline always lands exactly on the scalp:
 * high on the forehead and low at the nape, with extra lift for volume and a
 * rounded, closed crown.
 */
export function createHairShellGeometry({
  halfWidth,
  halfHeight,
  halfDepth,
  radiusAt,
  frontLine,
  backLine,
  lift = 0.08,
  crownLift = 0.012,
  radialSegments = 48,
  heightSegments = 16,
}: HairShellOptions): BufferGeometry {
  const cols = radialSegments + 1
  const rows = heightSegments + 1
  const positions = new Float32Array(cols * rows * 3)
  const uvs = new Float32Array(cols * rows * 2)
  const indices: number[] = []
  const scalpRows = Math.max(2, heightSegments - CROWN_ROWS)
  const crownStart = Math.max(CROWN_START, frontLine + 0.02, backLine + 0.02)
  const apexY = halfHeight + crownLift

  for (let j = 0; j < rows; j++) {
    const capRow = j - scalpRows
    for (let i = 0; i < cols; i++) {
      const phi = (i / radialSegments) * Math.PI * 2
      // 0 at the front (+Z), 1 at the back (-Z), 0.5 at the sides.
      const back = ((1 - Math.cos(phi)) / 2) ** 1.15
      const line = lerp(frontLine, backLine, back)
      // Columns with a high hairline (forehead, front of a bun) start their
      // dome earlier so the seam always sits above the hairline.
      const lineCrown = Math.max(crownStart, line + 0.02)
      const crownRadius = radiusAt(lineCrown) + lift
      const crownY = (lineCrown - 0.5) * 2 * halfHeight

      let radiusNorm: number
      let y: number
      if (capRow <= 0) {
        // Scalp-following rows from the hairline up to the crown seam.
        const s = j / scalpRows
        const heightFraction = lerp(line, lineCrown, s)
        const volume = lift * (0.5 + 0.5 * smoothstep(s / 0.24))
        radiusNorm = radiusAt(heightFraction) + volume
        y = (heightFraction - 0.5) * 2 * halfHeight
      } else {
        // Elliptical cap closing smoothly over the crown.
        const angle = Math.min(1, capRow / CROWN_ROWS) * (Math.PI / 2)
        radiusNorm = crownRadius * Math.cos(angle)
        y = crownY + (apexY - crownY) * Math.sin(angle)
      }

      const index = j * cols + i
      positions[index * 3] = halfWidth * radiusNorm * Math.sin(phi)
      positions[index * 3 + 1] = y
      positions[index * 3 + 2] = halfDepth * radiusNorm * Math.cos(phi)

      uvs[index * 2] = i / radialSegments
      uvs[index * 2 + 1] = j / heightSegments
    }
  }

  for (let j = 0; j < heightSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * cols + i
      const b = a + cols
      // Winding: outward-facing when viewed from outside (phi runs clockwise from +Y).
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

export interface HairCurtainOptions {
  radiusX: number
  radiusZ: number
  /** Vertical drop of the curtain from its origin (which sits at the top edge). */
  length: number
  /** Angle (radians from the front, +Z) where the curtain starts on each side. */
  startAngle: number
  /** Radial growth at the hem as a fraction (0.04 = +4%). */
  flare?: number
  segmentsAround?: number
  segmentsDown?: number
}

/**
 * Open elliptical tube hanging from the head — the back/side mass of a bob or
 * long haircut. Use with a double-sided material.
 */
export function createHairCurtainGeometry({
  radiusX,
  radiusZ,
  length,
  startAngle,
  flare = 0,
  segmentsAround = 30,
  segmentsDown = 12,
}: HairCurtainOptions): BufferGeometry {
  const endAngle = Math.PI * 2 - startAngle
  const cols = segmentsAround + 1
  const rows = segmentsDown + 1
  const positions = new Float32Array(cols * rows * 3)
  const normals = new Float32Array(cols * rows * 3)
  const uvs = new Float32Array(cols * rows * 2)
  const indices: number[] = []

  for (let j = 0; j < rows; j++) {
    const t = j / segmentsDown
    const shape = 1 + flare * t
    for (let i = 0; i < cols; i++) {
      const alpha = lerp(startAngle, endAngle, i / segmentsAround)
      const x = radiusX * Math.sin(alpha) * shape
      const z = radiusZ * Math.cos(alpha) * shape
      const y = -length * t

      const index = j * cols + i
      positions[index * 3] = x
      positions[index * 3 + 1] = y
      positions[index * 3 + 2] = z

      let nx = x / (radiusX * radiusX)
      let nz = z / (radiusZ * radiusZ)
      const len = Math.hypot(nx, nz) || 1
      nx /= len
      nz /= len
      normals[index * 3] = nx
      normals[index * 3 + 1] = 0
      normals[index * 3 + 2] = nz

      uvs[index * 2] = i / segmentsAround
      uvs[index * 2 + 1] = 1 - t
    }
  }

  for (let j = 0; j < segmentsDown; j++) {
    for (let i = 0; i < segmentsAround; i++) {
      const a = j * cols + i
      const b = a + cols
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  return geometry
}

/** Free every BufferGeometry under `root`. Materials are left untouched. */
export function disposeGeometries(root: Object3D): void {
  root.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.geometry) mesh.geometry.dispose()
  })
}

/** Free geometries and materials under `root`, then detach it from its parent. */
export function disposeObjectTree(root: Object3D): void {
  root.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const material = mesh.material as Material | Material[] | undefined
    if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
    else if (material) material.dispose()
  })
  root.removeFromParent()
}
