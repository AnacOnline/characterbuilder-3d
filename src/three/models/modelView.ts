import { Group, MeshBasicMaterial, MeshStandardMaterial, type Mesh, type Object3D } from 'three'
import { LOW_POLY_LEVELS } from '../../data'
import type { LowPolyLevel } from '../../types'
import { EYE_COLOR, WIREFRAME_COLOR } from '../constants'
import { createCharacterRig, type ModelRig, type RigPose } from './characterRig'
import { cloneModelTemplate, getMeshKind, type ModelAsset } from './modelAssets'

/**
 * One character on the stage: the source GLB mesh plus its three low-poly
 * variants, all sharing a positioned root and a rotating pivot. Every variant
 * carries its own procedural rig (the shipped Mixamo skeleton for the male
 * base, a generated one for the static female base) so the Dynamics tab can
 * pose whatever layer is visible.
 *
 * Layer rules:
 *  - source only   → smooth shaded source mesh
 *  - low-poly only → flat shaded low-poly mesh (eyes keep their smooth material)
 *  - both          → low-poly body renders as a wireframe cage over the source
 *                    so the two surfaces never z-fight and topology is easy to
 *                    compare; the source eyes stand in for the unchanged low eyes
 *  - neither       → nothing is drawn (the stage stays empty)
 */
export class ModelView {
  readonly root = new Group()
  private readonly pivot = new Group()
  private readonly source: Object3D
  private readonly low = {} as Record<LowPolyLevel, Object3D>
  private readonly lowBodyMeshes = {} as Record<LowPolyLevel, Mesh[]>
  private readonly lowEyeMeshes = {} as Record<LowPolyLevel, Mesh[]>
  private readonly rigs: ModelRig[] = []

  private readonly bodyMaterial: MeshStandardMaterial
  private readonly lowBodyMaterial: MeshStandardMaterial
  private readonly wireMaterial: MeshBasicMaterial
  private readonly eyeMaterial: MeshStandardMaterial

  constructor(asset: ModelAsset) {
    this.root.name = `character-${asset.id}`
    this.pivot.name = 'character-pivot'
    this.root.add(this.pivot)

    this.bodyMaterial = new MeshStandardMaterial({
      color: '#e0a97f',
      roughness: 0.6,
      metalness: 0,
    })
    this.lowBodyMaterial = new MeshStandardMaterial({
      color: '#e0a97f',
      roughness: 0.74,
      metalness: 0,
      flatShading: true,
    })
    this.wireMaterial = new MeshBasicMaterial({
      color: WIREFRAME_COLOR,
      wireframe: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
    })
    this.eyeMaterial = new MeshStandardMaterial({
      color: EYE_COLOR,
      roughness: 0.28,
      metalness: 0.05,
    })

    /* Source mesh ---------------------------------------------------------- */
    this.source = this.attachRig(asset, asset.templates.source, 'source-mesh', {
      castShadow: true,
      receiveShadow: false,
      lowPoly: false,
    })

    /* Low-poly variants ---------------------------------------------------- */
    for (const level of LOW_POLY_LEVELS) {
      const lowRoot = this.attachRig(asset, asset.templates.low[level], `low-poly-${level}`, {
        castShadow: false,
        receiveShadow: false,
        lowPoly: true,
      })
      lowRoot.visible = false
      this.low[level] = lowRoot
      const bodyMeshes: Mesh[] = []
      const eyeMeshes: Mesh[] = []
      lowRoot.traverse((object) => {
        const mesh = object as Mesh
        if (!mesh.isMesh) return
        if (getMeshKind(mesh) === 'eyes') {
          mesh.material = this.eyeMaterial
          eyeMeshes.push(mesh)
        } else {
          mesh.material = this.lowBodyMaterial
          bodyMeshes.push(mesh)
        }
      })
      this.lowBodyMeshes[level] = bodyMeshes
      this.lowEyeMeshes[level] = eyeMeshes
    }
  }

  /** Clone one template, wrap it in its own rig and attach it to the pivot. */
  private attachRig(
    asset: ModelAsset,
    template: Object3D,
    name: string,
    options: { castShadow: boolean; receiveShadow: boolean; lowPoly: boolean },
  ): Object3D {
    const rig = createCharacterRig(asset.id, cloneModelTemplate(template))
    const rigRoot = rig.root
    rigRoot.name = name
    this.rigs.push(rig)
    this.pivot.add(rigRoot)

    rigRoot.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh) return
      mesh.material =
        getMeshKind(mesh) === 'eyes'
          ? this.eyeMaterial
          : options.lowPoly
            ? this.lowBodyMaterial
            : this.bodyMaterial
      mesh.castShadow = options.castShadow
      mesh.receiveShadow = options.receiveShadow
      // Skinned bounds are computed in bind space; skip culling so they never clip.
      mesh.frustumCulled = false
    })
    return rigRoot
  }

  /** Apply the skin tint to both the smooth and the flat-shaded body materials. */
  setSkinTone(hex: string): void {
    this.bodyMaterial.color.set(hex)
    this.lowBodyMaterial.color.set(hex)
  }

  /**
   * Show or hide the source mesh and the low-poly proxy. When both are visible
   * the low-poly body switches to its wireframe cage material (and its eyes
   * step aside because the source eyes already show that unchanged geometry).
   */
  setLayers(showMesh: boolean, showLowPoly: boolean, level: LowPolyLevel): void {
    this.source.visible = showMesh

    for (const current of LOW_POLY_LEVELS) {
      const active = showLowPoly && current === level
      this.low[current].visible = active
      if (!active) continue

      const overlay = showMesh
      for (const mesh of this.lowBodyMeshes[current] ?? []) {
        mesh.material = overlay ? this.wireMaterial : this.lowBodyMaterial
        mesh.castShadow = !overlay
      }
      for (const mesh of this.lowEyeMeshes[current] ?? []) {
        mesh.visible = !overlay
        mesh.material = this.eyeMaterial
      }
    }
  }

  /** Yaw the character around the vertical axis (radians). */
  setRotation(yawRadians: number): void {
    this.pivot.rotation.y = yawRadians
  }

  /** Place the character on the plane (world X / Z). */
  setPosition(x: number, z: number): void {
    this.root.position.set(x, 0, z)
  }

  /** Drive every variant's skeleton with the procedural gait pose. */
  setPose(pose: RigPose): void {
    for (const rig of this.rigs) rig.apply(pose)
  }

  /** Dispose per-engine materials, generated rigs and detach from the scene graph. */
  dispose(): void {
    this.root.removeFromParent()
    this.pivot.clear()
    for (const rig of this.rigs) rig.dispose()
    this.rigs.length = 0
    this.bodyMaterial.dispose()
    this.lowBodyMaterial.dispose()
    this.wireMaterial.dispose()
    this.eyeMaterial.dispose()
  }
}
