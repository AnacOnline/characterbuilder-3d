import { CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry, type Scene } from 'three'
import { FLOOR_Y, STAGE_HEIGHT, STAGE_RADIUS } from '../constants'
import type { SceneMoodPreset } from '../types'

/** Circular studio platform with a thin emissive accent ring. */
export class Stage {
  private readonly scene: Scene
  private readonly floorGeometry: CylinderGeometry
  private readonly ringGeometry: TorusGeometry
  private readonly rimGeometry: TorusGeometry
  private readonly floorMaterial: MeshStandardMaterial
  private readonly ringMaterial: MeshStandardMaterial
  private readonly rimMaterial: MeshStandardMaterial
  private readonly floor: Mesh
  private readonly ring: Mesh
  private readonly rim: Mesh

  constructor(scene: Scene) {
    this.scene = scene

    this.floorGeometry = new CylinderGeometry(STAGE_RADIUS, STAGE_RADIUS + 0.09, STAGE_HEIGHT, 96, 1)
    this.floorMaterial = new MeshStandardMaterial({
      color: '#232b3f',
      roughness: 0.58,
      metalness: 0.22,
    })
    this.floor = new Mesh(this.floorGeometry, this.floorMaterial)
    this.floor.position.y = FLOOR_Y - STAGE_HEIGHT / 2
    this.floor.receiveShadow = true

    this.ringGeometry = new TorusGeometry(STAGE_RADIUS - 0.3, 0.0075, 12, 180)
    this.ringMaterial = new MeshStandardMaterial({
      color: '#c8f250',
      emissive: '#c8f250',
      emissiveIntensity: 1.15,
      roughness: 0.35,
      metalness: 0.1,
      toneMapped: false,
    })
    this.ring = new Mesh(this.ringGeometry, this.ringMaterial)
    this.ring.rotation.x = Math.PI / 2
    this.ring.position.y = FLOOR_Y + 0.003

    this.rimGeometry = new TorusGeometry(STAGE_RADIUS + 0.088, 0.006, 8, 180)
    this.rimMaterial = new MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.4,
      metalness: 0.3,
      transparent: true,
      opacity: 0.18,
      toneMapped: false,
    })
    this.rim = new Mesh(this.rimGeometry, this.rimMaterial)
    this.rim.rotation.x = Math.PI / 2
    this.rim.position.y = FLOOR_Y + 0.001

    scene.add(this.floor, this.ring, this.rim)
  }

  apply(preset: SceneMoodPreset): void {
    this.floorMaterial.color.set(preset.floorColor)
    this.ringMaterial.color.set(preset.ringColor)
    this.ringMaterial.emissive.set(preset.ringColor)
    this.ringMaterial.emissiveIntensity = preset.ringEmissiveIntensity
  }

  dispose(): void {
    this.scene.remove(this.floor, this.ring, this.rim)
    this.floorGeometry.dispose()
    this.ringGeometry.dispose()
    this.rimGeometry.dispose()
    this.floorMaterial.dispose()
    this.ringMaterial.dispose()
    this.rimMaterial.dispose()
  }
}
