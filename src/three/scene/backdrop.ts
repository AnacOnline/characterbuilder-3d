import { CanvasTexture, Fog, LinearFilter, SRGBColorSpace, type Scene } from 'three'
import { withAlpha } from '../../utils'
import type { SceneMoodPreset } from '../types'

const TEXTURE_WIDTH = 64
const TEXTURE_HEIGHT = 512
/** Distance fog starts well behind the orbit camera so the character never washes out. */
const FOG_NEAR = 15
const FOG_FAR = 38

/** Paint a soft vertical gradient with a central glow into a small canvas texture. */
function createBackdropTexture(preset: SceneMoodPreset): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = TEXTURE_WIDTH
  canvas.height = TEXTURE_HEIGHT
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, TEXTURE_HEIGHT)
    gradient.addColorStop(0, preset.backgroundTop)
    gradient.addColorStop(0.56, preset.backgroundMid)
    gradient.addColorStop(1, preset.backgroundBottom)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT)

    const cx = TEXTURE_WIDTH / 2
    const cy = TEXTURE_HEIGHT * 0.44
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, TEXTURE_HEIGHT * 0.46)
    glow.addColorStop(0, withAlpha(preset.backgroundGlow, preset.backgroundGlowStrength))
    glow.addColorStop(0.55, withAlpha(preset.backgroundGlow, preset.backgroundGlowStrength * 0.35))
    glow.addColorStop(1, withAlpha(preset.backgroundGlow, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

/** Screen-space gradient background + matching distance fog. */
export class Backdrop {
  private readonly scene: Scene
  private texture: CanvasTexture | null = null

  constructor(scene: Scene) {
    this.scene = scene
  }

  apply(preset: SceneMoodPreset): void {
    const next = createBackdropTexture(preset)
    this.texture?.dispose()
    this.texture = next
    this.scene.background = next
    this.scene.fog = new Fog(preset.fogColor, FOG_NEAR, FOG_FAR)
  }

  dispose(): void {
    this.texture?.dispose()
    this.texture = null
    this.scene.background = null
    this.scene.fog = null
  }
}
