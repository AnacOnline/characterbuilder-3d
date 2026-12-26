import { DirectionalLight, HemisphereLight, type Scene } from 'three'
import type { SceneMoodPreset } from '../types'

/**
 * Three-point lighting rig: soft hemisphere ambient, a warm key light that
 * casts the character's shadow onto the platform, a cool fill and a rim light
 * for the silhouette. The shadow frustum covers the whole circular plane.
 */
export class LightRig {
  private readonly scene: Scene
  private readonly hemi: HemisphereLight
  private readonly key: DirectionalLight
  private readonly fill: DirectionalLight
  private readonly rim: DirectionalLight

  constructor(scene: Scene) {
    this.scene = scene

    this.hemi = new HemisphereLight('#d6e4ff', '#2a3040', 0.78)

    this.key = new DirectionalLight('#fff3e2', 2.55)
    this.key.position.set(3.6, 6.4, 4.8)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    this.key.shadow.camera.left = -3.7
    this.key.shadow.camera.right = 3.7
    this.key.shadow.camera.top = 3.7
    this.key.shadow.camera.bottom = -3.7
    this.key.shadow.camera.near = 0.5
    this.key.shadow.camera.far = 20
    this.key.shadow.bias = -0.0004
    this.key.shadow.normalBias = 0.024
    this.key.shadow.radius = 3
    this.key.target.position.set(0, 0.9, 0)

    this.fill = new DirectionalLight('#9cc2ff', 0.85)
    this.fill.position.set(-4.4, 2.4, 3.2)

    this.rim = new DirectionalLight('#b9d4ff', 2.3)
    this.rim.position.set(-2.4, 3.6, -4.8)

    scene.add(this.hemi, this.key, this.key.target, this.fill, this.rim)
  }

  apply(preset: SceneMoodPreset): void {
    this.hemi.color.set(preset.hemiSky)
    this.hemi.groundColor.set(preset.hemiGround)
    this.hemi.intensity = preset.hemiIntensity

    this.key.color.set(preset.keyColor)
    this.key.intensity = preset.keyIntensity

    this.fill.color.set(preset.fillColor)
    this.fill.intensity = preset.fillIntensity

    this.rim.color.set(preset.rimColor)
    this.rim.intensity = preset.rimIntensity
  }

  dispose(): void {
    this.key.shadow.dispose()
    this.scene.remove(this.hemi, this.key, this.key.target, this.fill, this.rim)
    this.hemi.dispose()
    this.key.dispose()
    this.fill.dispose()
    this.rim.dispose()
  }
}
