import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Scene,
} from 'three'
import { FLOOR_Y, MOVE_RADIUS, STAGE_HEIGHT, DISC_RADIUS } from '../constants'
import type { SceneMoodPreset } from '../types'

/** Surface offset for the guide overlays so they sit above the floor without z-fighting. */
const GUIDE_Y = FLOOR_Y + 0.004
const GUIDE_COLOR = '#cfdbf7'
const BOUNDARY_COLOR = '#c8f250'
const BOUNDARY_DASHES = 44
const SPOKE_COUNT = 8
const GUIDE_RING_RADII = [0.466, 0.933, DISC_RADIUS - 0.3] as const
const CARDINAL_ANGLES = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2] as const

/**
 * Circular studio platform the character stands and walks on.
 *
 * The top surface is a flat disc at `FLOOR_Y`; guides drawn on top mark
 * concentric distances, compass spokes, the dashed movement boundary
 * (`MOVE_RADIUS`) and its centre. Everything is grouped so the whole stage
 * can be recoloured per mood and disposed in one place.
 */
export class Stage {
  private readonly scene: Scene
  private readonly root = new Group()
  private readonly guides = new Group()
  private readonly geometries: BufferGeometry[] = []
  private readonly materials: Material[] = []

  private readonly floorMaterial: MeshStandardMaterial
  private readonly ringMaterial: MeshStandardMaterial
  private readonly rimMaterial: MeshStandardMaterial
  private readonly guideMaterial: MeshBasicMaterial
  private readonly boundaryMaterial: MeshBasicMaterial

  constructor(scene: Scene) {
    this.scene = scene
    this.root.name = 'circular-stage'

    /* Floor disc ---------------------------------------------------------- */
    this.floorMaterial = this.own(
      new MeshStandardMaterial({ color: '#232b3f', roughness: 0.62, metalness: 0.18 }),
    )
    const floor = this.addMesh(
      new CylinderGeometry(DISC_RADIUS, DISC_RADIUS + 0.045, STAGE_HEIGHT, 128, 1),
      this.floorMaterial,
      this.root,
    )
    floor.position.y = FLOOR_Y - STAGE_HEIGHT / 2
    floor.receiveShadow = true

    /* Emissive edge ring + hairline -------------------------------------- */
    this.ringMaterial = this.own(
      new MeshStandardMaterial({
        color: '#c8f250',
        emissive: '#c8f250',
        emissiveIntensity: 1.2,
        roughness: 0.35,
        metalness: 0.1,
        toneMapped: false,
      }),
    )
    const edge = this.addMesh(
      new TorusGeometry(DISC_RADIUS, 0.024, 12, 200),
      this.ringMaterial,
      this.root,
    )
    edge.rotation.x = Math.PI / 2
    edge.position.y = FLOOR_Y

    this.rimMaterial = this.own(
      new MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.4,
        metalness: 0.3,
        transparent: true,
        opacity: 0.22,
        toneMapped: false,
      }),
    )
    const hairline = this.addMesh(
      new TorusGeometry(DISC_RADIUS - 0.085, 0.006, 8, 200),
      this.rimMaterial,
      this.root,
    )
    hairline.rotation.x = Math.PI / 2
    hairline.position.y = FLOOR_Y + 0.001

    /* Guides (toggled from the Scene panel) ------------------------------- */
    this.guideMaterial = this.own(
      new MeshBasicMaterial({
        color: GUIDE_COLOR,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    this.boundaryMaterial = this.own(
      new MeshBasicMaterial({
        color: BOUNDARY_COLOR,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        toneMapped: false,
      }),
    )

    for (const radius of GUIDE_RING_RADII) {
      this.addGuide(new RingGeometry(radius - 0.006, radius + 0.006, 128), this.guideMaterial, {
        rotationX: -Math.PI / 2,
        y: GUIDE_Y,
      })
    }

    // 8 compass spokes from the centre ring out to the outer guide ring.
    const inner = 0.16
    const outer = DISC_RADIUS - 0.3
    const spokeLength = outer - inner
    const spokeMid = (outer + inner) / 2
    for (let i = 0; i < SPOKE_COUNT; i++) {
      const angle = (i / SPOKE_COUNT) * Math.PI * 2
      this.addGuide(new BoxGeometry(0.011, 0.002, spokeLength), this.guideMaterial, {
        y: GUIDE_Y,
        x: Math.sin(angle) * spokeMid,
        z: Math.cos(angle) * spokeMid,
        rotationY: angle,
      })
    }

    // Dashed movement boundary at MOVE_RADIUS.
    const step = (Math.PI * 2) / BOUNDARY_DASHES
    for (let i = 0; i < BOUNDARY_DASHES; i++) {
      const start = i * step
      this.addGuide(
        new RingGeometry(MOVE_RADIUS - 0.013, MOVE_RADIUS + 0.013, 4, 1, start, step * 0.56),
        this.boundaryMaterial,
        { rotationX: -Math.PI / 2, y: GUIDE_Y + 0.001 },
      )
    }
    for (const angle of CARDINAL_ANGLES) {
      this.addGuide(new CircleGeometry(0.04, 20), this.boundaryMaterial, {
        rotationX: -Math.PI / 2,
        y: GUIDE_Y + 0.001,
        x: Math.sin(angle) * MOVE_RADIUS,
        z: Math.cos(angle) * MOVE_RADIUS,
      })
    }

    // Centre spawn marker.
    this.addGuide(new RingGeometry(0.14, 0.158, 56), this.guideMaterial, {
      rotationX: -Math.PI / 2,
      y: GUIDE_Y + 0.001,
    })
    this.addGuide(new CircleGeometry(0.03, 20), this.guideMaterial, {
      rotationX: -Math.PI / 2,
      y: GUIDE_Y + 0.001,
    })

    this.root.add(this.guides)
    scene.add(this.root)
  }

  /** Show or hide the guide rings, spokes and movement boundary. */
  setGuidesVisible(visible: boolean): void {
    this.guides.visible = visible
  }

  apply(preset: SceneMoodPreset): void {
    this.floorMaterial.color.set(preset.floorColor)
    this.ringMaterial.color.set(preset.ringColor)
    this.ringMaterial.emissive.set(preset.ringColor)
    this.ringMaterial.emissiveIntensity = preset.ringEmissiveIntensity
  }

  dispose(): void {
    this.scene.remove(this.root)
    this.root.clear()
    for (const geometry of this.geometries) geometry.dispose()
    for (const material of this.materials) material.dispose()
    this.geometries.length = 0
    this.materials.length = 0
  }

  /* ------------------------------- Internals ------------------------------ */

  private own<T extends Material>(material: T): T {
    this.materials.push(material)
    return material
  }

  private addMesh(
    geometry: BufferGeometry,
    material: Material,
    parent: Group,
    placement?: {
      x?: number
      y?: number
      z?: number
      rotationX?: number
      rotationY?: number
    },
  ): Mesh {
    this.geometries.push(geometry)
    const mesh = new Mesh(geometry, material)
    if (placement) {
      if (placement.x !== undefined) mesh.position.x = placement.x
      if (placement.y !== undefined) mesh.position.y = placement.y
      if (placement.z !== undefined) mesh.position.z = placement.z
      if (placement.rotationX !== undefined) mesh.rotation.x = placement.rotationX
      if (placement.rotationY !== undefined) mesh.rotation.y = placement.rotationY
    }
    parent.add(mesh)
    return mesh
  }

  private addGuide(
    geometry: BufferGeometry,
    material: Material,
    placement: {
      x?: number
      y?: number
      z?: number
      rotationX?: number
      rotationY?: number
    },
  ): Mesh {
    return this.addMesh(geometry, material, this.guides, placement)
  }
}
