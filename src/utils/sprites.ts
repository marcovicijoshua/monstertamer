import Phaser from 'phaser'
import type { MonsterSpecies } from '../types'

// ── 2× pixel helpers (logical coords → 2× canvas pixels) ─────────────────────
function px(g: Phaser.GameObjects.Graphics, x: number, y: number, col: number, a = 1) {
  g.fillStyle(col, a); g.fillRect(x * 2, y * 2, 2, 2)
}
function rect2(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, col: number, a = 1) {
  g.fillStyle(col, a); g.fillRect(x * 2, y * 2, w * 2, h * 2)
}
function ellipse2(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, col: number, a = 1) {
  g.fillStyle(col, a); g.fillEllipse(x * 2, y * 2, w * 2, h * 2)
}
function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`
}

function copyAsSilhouette(source: CanvasImageSource, w: number, h: number, col: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = hexCss(col)
  ctx.fillRect(0, 0, w, h)
  return canvas
}

function bakeOutlinedPixelTexture(scene: Phaser.Scene, rawKey: string, finalKey: string, w: number, h: number) {
  const src = scene.textures.get(rawKey).getSourceImage() as CanvasImageSource
  const tex = scene.textures.createCanvas(finalKey, w, h)
  if (!tex) return
  const canvas = tex.getSourceImage() as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  const outline = copyAsSilhouette(src, w, h, 0x2a1718)
  const deep = copyAsSilhouette(src, w, h, 0x120808)
  const outlineOffsets = [
    [-2, 0], [2, 0], [0, -2], [0, 2],
    [-2, -2], [2, -2], [-2, 2], [2, 2],
  ]
  for (const [ox, oy] of outlineOffsets) ctx.drawImage(outline, ox, oy)
  ctx.drawImage(deep, 0, 2)
  ctx.drawImage(src, 0, 0)
  tex.refresh()
  scene.textures.remove(rawKey)
}

export function darken(hex: number, amt: number): number {
  const r = Math.max(0, ((hex >> 16) & 0xff) - amt)
  const gr = Math.max(0, ((hex >> 8) & 0xff) - amt)
  const b = Math.max(0, (hex & 0xff) - amt)
  return (r << 16) | (gr << 8) | b
}
export function lighten(hex: number, amt: number): number {
  const r = Math.min(255, ((hex >> 16) & 0xff) + amt)
  const gr = Math.min(255, ((hex >> 8) & 0xff) + amt)
  const b = Math.min(255, (hex & 0xff) + amt)
  return (r << 16) | (gr << 8) | b
}

// ── Monster draw functions — 32×32 logical space on 64×64 canvas ──────────────
// ph=0: idle pose, ph=1: slight shift for 2-frame animation
type DrawFn = (g: Phaser.GameObjects.Graphics, ph: 0 | 1) => void

const MONSTERS_DRAW: Record<string, DrawFn> = {

  wolf: (g, ph) => {
    const body = 0x7a5c3a, dark = 0x3d2010, light = 0xc8a070, chest = 0xe8d8b8
    const bo = ph ? 1 : 0
    ellipse2(g, 16, 29, 18, 4, 0x000000, 0.3)
    // tail
    rect2(g, 5, 18 - bo, 3, 2, dark); rect2(g, 6, 16 - bo, 3, 2, dark)
    rect2(g, 7, 14 - bo, 4, 2, light); rect2(g, 9, 12 - bo, 3, 2, chest)
    // hind legs
    rect2(g, 9, 22, 3, 5, dark); rect2(g, 14, 22, 3, 5, dark)
    rect2(g, 8, 26, 5, 2, 0x1a1008); rect2(g, 14, 26, 5, 2, 0x1a1008)
    // body
    ellipse2(g, 15, 20 - bo, 16, 10, body)
    ellipse2(g, 18, 22 - bo, 7, 6, chest)
    // neck
    rect2(g, 19, 14 - bo, 5, 6, body)
    // head
    ellipse2(g, 23, 13 - bo, 11, 9, body)
    // snout
    rect2(g, 25, 14 - bo, 5, 4, light)
    px(g, 27, 15 - bo, 0x1a0a00); px(g, 26, 15 - bo, 0x1a0a00)
    // ears
    rect2(g, 20, 8 - bo, 3, 5, dark); rect2(g, 25, 8 - bo, 3, 5, dark)
    rect2(g, 21, 9 - bo, 2, 3, 0xd87070); rect2(g, 26, 9 - bo, 2, 3, 0xd87070)
    // eye
    px(g, 24, 12 - bo, 0xfff8e0); px(g, 25, 12 - bo, 0x1a0a00)
  },

  bear: (g, ph) => {
    const body = 0x6b4226, dark = 0x3d2010, light = 0xc8902a, muzzle = 0xe8c89a
    const bo = ph ? 1 : 0
    ellipse2(g, 16, 29, 22, 4, 0x000000, 0.3)
    rect2(g, 6, 22, 5, 6, dark); rect2(g, 15, 22, 5, 6, dark)
    rect2(g, 6, 27, 6, 2, 0x1a0800); rect2(g, 15, 27, 6, 2, 0x1a0800)
    ellipse2(g, 16, 20 - bo, 20, 14, body)
    ellipse2(g, 16, 22 - bo, 12, 8, light)
    rect2(g, 4, 15 - bo, 4, 9, dark); rect2(g, 22, 15 - bo, 4, 9, dark)
    rect2(g, 13, 13 - bo, 6, 5, body)
    ellipse2(g, 16, 11 - bo, 14, 11, body)
    ellipse2(g, 16, 14 - bo, 9, 5, muzzle)
    px(g, 15, 13 - bo, 0x1a0800); px(g, 17, 13 - bo, 0x1a0800)
    px(g, 16, 15 - bo, 0x2a1000)
    ellipse2(g, 10, 6 - bo, 6, 6, body); ellipse2(g, 22, 6 - bo, 6, 6, body)
    ellipse2(g, 10, 6 - bo, 3, 3, dark); ellipse2(g, 22, 6 - bo, 3, 3, dark)
    px(g, 13, 10 - bo, 0x1a0800); px(g, 18, 10 - bo, 0x1a0800)
    px(g, 13, 9 - bo, 0xfff8e0); px(g, 18, 9 - bo, 0xfff8e0)
  },

  bat: (g, ph) => {
    const wing = 0x3a2060, body = 0x5a3880, light = 0x8a60b0
    const spread = ph ? 3 : 0
    ellipse2(g, 16, 28, 14, 3, 0x000000, 0.25)
    g.fillStyle(wing, 0.9)
    g.fillTriangle(16*2, 20*2, 2*2, (13-spread)*2, 9*2, 22*2)
    g.fillTriangle(16*2, 20*2, 30*2, (13-spread)*2, 23*2, 22*2)
    g.fillStyle(0x2a1848, 0.5)
    g.fillTriangle(16*2, 20*2, 2*2, (13-spread)*2, 5*2, 20*2)
    g.fillTriangle(16*2, 20*2, 30*2, (13-spread)*2, 27*2, 20*2)
    ellipse2(g, 16, 19, 8, 10, body)
    ellipse2(g, 16, 18, 6, 7, light)
    ellipse2(g, 16, 13, 9, 8, body)
    g.fillStyle(0x2a1848)
    g.fillTriangle(22*2, 14*2, 25*2, 7*2, 28*2, 13*2)
    g.fillTriangle(10*2, 14*2, 7*2, 7*2, 4*2, 13*2)
    ellipse2(g, 13, 12, 4, 4, 0xff3388, 0.9); ellipse2(g, 19, 12, 4, 4, 0xff3388, 0.9)
    px(g, 13, 12, 0x1a0020); px(g, 19, 12, 0x1a0020)
    ellipse2(g, 16, 15, 5, 3, 0xd080a0)
    px(g, 15, 15, 0x1a0020); px(g, 17, 15, 0x1a0020)
  },

  flytrap: (g, ph) => {
    const stem = 0x2e7a1a, dark = 0x1a4a0a, trap = 0xcc2820, trapIn = 0xff6060
    const open = ph ? 3 : 0
    ellipse2(g, 16, 29, 16, 4, 0x000000, 0.25)
    rect2(g, 15, 16, 2, 13, stem)
    ellipse2(g, 9, 23, 10, 5, stem); ellipse2(g, 23, 22, 10, 5, dark)
    g.fillStyle(trap)
    g.fillTriangle(8*2, (16+open)*2, 24*2, (16+open)*2, 16*2, (23+open)*2)
    g.fillStyle(trapIn)
    g.fillTriangle(10*2, (16+open)*2, 22*2, (16+open)*2, 16*2, (21+open)*2)
    g.fillStyle(trap)
    g.fillTriangle(8*2, (16-open)*2, 24*2, (16-open)*2, 16*2, (9-open)*2)
    g.fillStyle(trapIn)
    g.fillTriangle(10*2, (16-open)*2, 22*2, (16-open)*2, 16*2, (11-open)*2)
    g.fillStyle(0xf8e8c0)
    for (let i = 0; i < 4; i++) {
      g.fillRect((10+i*3)*2, (16+open-1)*2, 2, 5)
      g.fillRect((10+i*3)*2, (13-open)*2, 2, 5)
    }
    rect2(g, 14, 16, 4, 1, dark)
  },

  cactus: (g, ph) => {
    const green = 0x3a9a1a, dark = 0x1a6008, light = 0x68c440
    const wo = ph ? 1 : 0
    ellipse2(g, 16, 29, 14, 4, 0x000000, 0.25)
    rect2(g, 12, 8, 8, 20, green); rect2(g, 13, 8, 2, 20, light)
    g.lineStyle(1, dark, 0.4)
    for (let y = 10; y < 26; y += 4) g.lineBetween(12*2, y*2, 20*2, y*2)
    rect2(g, 6, 13-wo, 6, 5, green); rect2(g, 6, 10-wo, 4, 5, green)
    rect2(g, 20, 15+wo, 6, 5, green); rect2(g, 22, 12+wo, 4, 5, green)
    g.fillStyle(0xe8e0a0)
    const spinePos = [[14,9],[18,9],[13,14],[19,14],[14,19],[18,19],[15,23],[17,23]]
    for (const [sx, sy] of spinePos) g.fillRect(sx*2-1, sy*2-3, 2, 6)
    ellipse2(g, 16, 9, 10, 6, light)
    ellipse2(g, 16, 7, 6, 5, 0xff88aa)
    ellipse2(g, 16, 7, 3, 3, 0xffee44)
  },

  mushroom: (g, ph) => {
    const cap = 0xcc2820, spot = 0xf8f0e0, stem = 0xe8dcc0, dark = 0x7a1410
    const wo = ph ? 1 : 0
    ellipse2(g, 16, 29, 14, 4, 0x000000, 0.25)
    rect2(g, 11, 17, 10, 10, stem)
    ellipse2(g, 16, 17, 12, 4, stem)
    g.lineStyle(1, 0xc0b098, 0.5)
    for (let i = 10; i <= 22; i += 3) g.lineBetween(i*2, 17*2, (i+1)*2, 20*2)
    ellipse2(g, 16, 13-wo, 22, 15, cap)
    ellipse2(g, 16, 14-wo, 20, 11, darken(cap, 20))
    ellipse2(g, 11, 10-wo, 6, 4, lighten(cap, 40))
    ellipse2(g, 13, 12-wo, 5, 4, spot)
    ellipse2(g, 20, 10-wo, 4, 3, spot)
    ellipse2(g, 17, 15-wo, 3, 3, spot)
    ellipse2(g, 16, 19, 7, 5, 0xf0d8a8)
    px(g, 14, 18, dark); px(g, 18, 18, dark)
    g.lineStyle(1, 0x3a1800)
    g.lineBetween(14*2, 20*2, 16*2, 21*2); g.lineBetween(16*2, 21*2, 18*2, 20*2)
  },

  mantis: (g, ph) => {
    const green = 0x2e8a18, dark = 0x1a5008, light = 0x5ab830, eye = 0xd4f040
    const raise = ph ? 2 : 0
    ellipse2(g, 16, 29, 10, 3, 0x000000, 0.25)
    ellipse2(g, 16, 24, 6, 10, green)
    g.lineStyle(1, dark, 0.5)
    for (let y = 20; y < 28; y += 2) g.lineBetween(13*2, y*2, 19*2, y*2)
    ellipse2(g, 16, 16, 6, 8, light)
    ellipse2(g, 16, 10, 8, 7, green)
    g.lineStyle(1, dark)
    g.lineBetween(13*2, 7*2, 7*2, 2*2); g.lineBetween(19*2, 7*2, 25*2, 2*2)
    ellipse2(g, 13, 9, 4, 4, eye); ellipse2(g, 19, 9, 4, 4, eye)
    px(g, 13, 9, dark); px(g, 19, 9, dark)
    g.fillStyle(dark)
    g.fillTriangle(12*2, 15*2, 4*2, (8-raise)*2, 9*2, 15*2)
    g.fillTriangle(20*2, 15*2, 28*2, (8-raise)*2, 23*2, 15*2)
    g.fillStyle(green)
    g.fillTriangle(12*2, 15*2, 5*2, (10-raise)*2, 10*2, 15*2)
    g.fillTriangle(20*2, 15*2, 27*2, (10-raise)*2, 22*2, 15*2)
    g.lineStyle(2, dark)
    g.lineBetween(12*2, 18*2, 6*2, 23*2); g.lineBetween(20*2, 18*2, 26*2, 23*2)
    g.lineBetween(13*2, 21*2, 8*2, 27*2); g.lineBetween(19*2, 21*2, 24*2, 27*2)
  },

  dragonfly: (g, ph) => {
    const body = 0x1a80c0, dark = 0x0a4880, tail = 0x0a5090
    const flap = ph ? 2 : 0
    ellipse2(g, 16, 27, 10, 3, 0x000000, 0.22)
    for (let i = 0; i < 5; i++) ellipse2(g, 16, 19+i*2, 5-i, 3, i % 2 === 0 ? body : tail)
    ellipse2(g, 16, 16, 7, 9, body)
    ellipse2(g, 16, 15, 5, 7, lighten(body, 30))
    g.fillStyle(0x80c8f0, 0.7)
    g.fillTriangle(16*2, 13*2, 3*2, (9-flap)*2, 14*2, 16*2)
    g.fillTriangle(16*2, 13*2, 29*2, (9-flap)*2, 18*2, 16*2)
    g.fillStyle(0xb0e0f8, 0.6)
    g.fillTriangle(16*2, 15*2, 5*2, (13-flap)*2, 14*2, 18*2)
    g.fillTriangle(16*2, 15*2, 27*2, (13-flap)*2, 18*2, 18*2)
    g.lineStyle(1, dark, 0.4)
    g.lineBetween(16*2, 13*2, 3*2, (9-flap)*2); g.lineBetween(16*2, 13*2, 29*2, (9-flap)*2)
    ellipse2(g, 16, 11, 8, 7, body)
    ellipse2(g, 12, 10, 5, 5, 0x80ff40); ellipse2(g, 20, 10, 5, 5, 0x80ff40)
    px(g, 12, 10, 0x1a2800); px(g, 20, 10, 0x1a2800)
  },

  beetle: (g, ph) => {
    const shell = 0x3a2810, dark = 0x1a1008, shine = 0x8a6030
    const bo = ph ? 1 : 0
    ellipse2(g, 16, 29, 20, 4, 0x000000, 0.3)
    g.lineStyle(3, dark)
    g.lineBetween(10*2, 22*2, 5*2, 27*2); g.lineBetween(14*2, 23*2, 11*2, 27*2)
    g.lineBetween(22*2, 22*2, 27*2, 27*2); g.lineBetween(18*2, 23*2, 21*2, 27*2)
    g.lineBetween(12*2, 22*2, 8*2, 26*2); g.lineBetween(20*2, 22*2, 24*2, 26*2)
    ellipse2(g, 16, 20-bo, 20, 14, shell)
    g.lineStyle(1, dark, 0.6)
    g.lineBetween(16*2, (13-bo)*2, 16*2, (26-bo)*2)
    ellipse2(g, 11, 15-bo, 5, 4, shine, 0.6)
    ellipse2(g, 21, 15-bo, 4, 3, shine, 0.4)
    ellipse2(g, 16, 13-bo, 10, 8, darken(shell, 10))
    rect2(g, 15, 7-bo, 3, 7, 0x5a4820)
    rect2(g, 20, 9-bo, 2, 5, 0x5a4820); rect2(g, 19, 9-bo, 4, 2, 0x5a4820)
    ellipse2(g, 12, 13-bo, 3, 3, 0x80c020); ellipse2(g, 20, 13-bo, 3, 3, 0x80c020)
    px(g, 12, 13-bo, dark); px(g, 20, 13-bo, dark)
  },

  cobra: (g, ph) => {
    const body = 0x1a6028, dark = 0x0a3010, belly = 0xe8d878, hood = 0x2a8040
    const sw = ph ? 2 : -2
    ellipse2(g, 16, 29, 14, 4, 0x000000, 0.25)
    ellipse2(g, 16, 25, 16, 8, dark)
    ellipse2(g, 16, 24, 12, 6, body)
    rect2(g, 14+Math.round(sw/2), 14, 4, 11, body)
    rect2(g, 15+Math.round(sw/2), 14, 2, 11, belly)
    g.lineStyle(1, dark, 0.3)
    for (let y = 15; y < 24; y += 2) g.lineBetween((14+Math.round(sw/2))*2, y*2, (18+Math.round(sw/2))*2, y*2)
    g.fillStyle(hood)
    g.fillTriangle((10+sw)*2, 9*2, (22+sw)*2, 9*2, (16+sw)*2, 18*2)
    g.fillStyle(dark, 0.35)
    g.fillTriangle((12+sw)*2, 10*2, (20+sw)*2, 10*2, (16+sw)*2, 16*2)
    ellipse2(g, 16+sw, 10, 10, 7, body)
    ellipse2(g, 13+sw, 9, 3, 3, 0xf8e040); ellipse2(g, 19+sw, 9, 3, 3, 0xf8e040)
    px(g, 13+sw, 9, dark); px(g, 19+sw, 9, dark)
    g.lineStyle(1, 0xe02030)
    g.lineBetween((16+sw)*2, 13*2, (14+sw)*2, 15*2)
    g.lineBetween((16+sw)*2, 13*2, (18+sw)*2, 15*2)
  },

  crocodile: (g, ph) => {
    const body = 0x2d6820, dark = 0x1a3f10, belly = 0xc8c878
    const jaw = ph ? 2 : 0
    ellipse2(g, 16, 29, 26, 4, 0x000000, 0.3)
    rect2(g, 2, 19, 6, 5, dark)
    ellipse2(g, 16, 21, 22, 10, body)
    ellipse2(g, 16, 22, 16, 7, belly)
    for (let i = 0; i < 5; i++) ellipse2(g, 8+i*4, 17, 3, 3, 0x1a4a0e)
    rect2(g, 6, 23, 5, 5, dark); rect2(g, 20, 23, 5, 5, dark)
    rect2(g, 6, 27, 6, 2, 0x1a1000); rect2(g, 20, 27, 6, 2, 0x1a1000)
    rect2(g, 21, 17, 5, 5, body)
    rect2(g, 22, 13-jaw, 9, 5, body)
    rect2(g, 22, 17+jaw, 9, 4, belly)
    g.fillStyle(0xf8f0d0)
    for (let i = 0; i < 3; i++) {
      g.fillRect((23+i*3)*2, (17+jaw-1)*2, 2, 4)
      g.fillRect((23+i*3)*2, (13-jaw+4)*2, 2, -4)
    }
    ellipse2(g, 24, 14-jaw, 3, 3, 0xd8f020)
    px(g, 24, 14-jaw, dark)
  },

  chameleon: (g, ph) => {
    const body = 0x3aab28, dark = 0x1a6010, light = 0x70d840
    const cw = ph ? 1 : 0
    ellipse2(g, 16, 29, 14, 3, 0x000000, 0.22)
    g.lineStyle(4, dark)
    g.lineBetween(6*2, 22*2, 4*2, 18*2); g.lineBetween(4*2, 18*2, 5*2, 14*2)
    g.lineBetween(5*2, 14*2, 7*2, 12*2)
    g.lineStyle(3, body)
    g.lineBetween(6*2, 22*2, 4*2, 18*2); g.lineBetween(4*2, 18*2, 5*2, 14*2)
    g.lineBetween(5*2, 14*2, 7*2, 12*2)
    g.lineStyle(3, dark)
    g.lineBetween(11*2, 20*2, 8*2, 25*2); g.lineBetween(19*2, 20*2, 22*2, 25*2)
    g.lineBetween(13*2, 20*2, 10*2, 24*2); g.lineBetween(17*2, 20*2, 20*2, 24*2)
    ellipse2(g, 15, 20, 14, 8, body)
    rect2(g, 10, 18, 3, 4, cw > 0 ? lighten(body, 30) : dark)
    rect2(g, 17, 18, 3, 4, cw > 0 ? dark : lighten(body, 30))
    g.fillStyle(dark)
    for (let i = 0; i < 5; i++) g.fillTriangle((11+i*2)*2, 17*2, (12+i*2)*2, 14*2, (13+i*2)*2, 17*2)
    rect2(g, 18, 15, 5, 6, body)
    ellipse2(g, 22, 13, 10, 8, body)
    g.fillStyle(dark)
    g.fillTriangle(18*2, 10*2, 26*2, 10*2, 22*2, 6*2)
    g.fillStyle(light, 0.5)
    g.fillTriangle(19*2, 10*2, 25*2, 10*2, 22*2, 7*2)
    ellipse2(g, 24, 13, 5, 5, 0xf0c020)
    ellipse2(g, 24, 13, 3, 3, 0x1a0800)
    g.lineStyle(1, 0xe02030)
    g.lineBetween(28*2, 14*2, 31*2, 14*2)
    ellipse2(g, 31, 14, 2, 2, 0xff4040)
  },

  shark: (g, ph) => {
    const body = 0x5080b0, dark = 0x2a5080, belly = 0xf0f0f8, fin = 0x406898
    const sw = ph ? 1 : -1
    ellipse2(g, 16, 29, 22, 4, 0x000000, 0.25)
    g.fillStyle(fin)
    g.fillTriangle(4*2, 22*2, 2*2, 17*2, 6*2, 22*2)
    g.fillTriangle(4*2, 22*2, 2*2, 27*2, 6*2, 22*2)
    ellipse2(g, 17, 21+sw, 22, 11, body)
    ellipse2(g, 17, 23+sw, 18, 7, belly)
    g.fillStyle(fin)
    g.fillTriangle(16*2, (14+sw)*2, 13*2, (19+sw)*2, 20*2, (19+sw)*2)
    g.fillTriangle(13*2, (22+sw)*2, 9*2, (26+sw)*2, 17*2, (23+sw)*2)
    g.fillStyle(dark)
    g.fillTriangle(27*2, (18+sw)*2, 31*2, (21+sw)*2, 27*2, (24+sw)*2)
    g.lineStyle(1, dark, 0.6)
    g.lineBetween(23*2, (17+sw)*2, 22*2, (23+sw)*2)
    g.lineBetween(21*2, (17+sw)*2, 20*2, (23+sw)*2)
    ellipse2(g, 26, 19+sw, 3, 3, 0xf8f8f8)
    px(g, 26, 19+sw, 0x080810)
    g.fillStyle(0xf8f0d8)
    for (let i = 0; i < 3; i++) g.fillRect((28+i)*2, (22+sw)*2, 2, 3)
  },

  eel: (g, ph) => {
    const body = 0xd4a820, belly = 0xf8d878, spark = 0x60d8ff, dark = 0x8a6010
    const wave = ph ? 2 : -2
    ellipse2(g, 16, 29, 10, 3, 0x000000, 0.22)
    g.fillStyle(body)
    g.fillTriangle(19*2, 28*2, 23*2, 26*2, 15*2, 4*2)
    g.fillTriangle(13*2, 28*2, 9*2, 26*2, 17*2, 4*2)
    g.fillStyle(belly)
    g.fillTriangle(18*2, 27*2, 21*2, 25*2, 15*2, 5*2)
    g.fillTriangle(14*2, 27*2, 11*2, 25*2, 17*2, 5*2)
    ellipse2(g, 16+wave, 16, 11, 15, spark, 0.15)
    g.lineStyle(2, dark, 0.4)
    for (let y = 8; y < 26; y += 4) g.lineBetween((14+Math.round(wave/4))*2, y*2, (18+Math.round(wave/4))*2, y*2)
    ellipse2(g, 16+wave, 6, 9, 7, body)
    g.fillStyle(dark, 0.7)
    g.fillTriangle((14+wave)*2, 7*2, (9+wave)*2, 2*2, (15+wave)*2, 9*2)
    ellipse2(g, 14+wave, 5, 3, 3, 0x1a0800)
    ellipse2(g, 14+wave, 5, 2, 2, spark)
    g.lineStyle(1, spark, ph ? 0.9 : 0.3)
    g.lineBetween((13+wave)*2, 14*2, (10+wave)*2, 12*2)
    g.lineBetween((19+wave)*2, 18*2, (22+wave)*2, 16*2)
  },

  pufferfish: (g, ph) => {
    const body = 0xe8c020, dark = 0x8a6800, belly = 0xf8e878
    const puff = ph ? 2 : 0
    ellipse2(g, 16, 29, 14, 3, 0x000000, 0.25)
    g.fillStyle(dark)
    g.fillTriangle(5*2, 20*2, 2*2, 17*2, 2*2, 23*2)
    ellipse2(g, 17, 19, 18+puff*2, 17+puff*2, body)
    ellipse2(g, 17, 21, 12+puff, 10+puff, belly)
    ellipse2(g, 13, 16, 4, 3, dark, 0.5)
    ellipse2(g, 20, 14, 3, 3, dark, 0.5)
    ellipse2(g, 22, 21, 3, 4, dark, 0.5)
    ellipse2(g, 13, 23, 4, 3, dark, 0.5)
    g.fillStyle(darken(body, 20))
    const spines = [[11,12],[15,10],[20,11],[23,16],[22,22],[16,25],[11,24],[8,19],[9,14]] as [number,number][]
    for (const [sx, sy] of spines) {
      const dx = sx - 17, dy = sy - 19
      const len = Math.sqrt(dx*dx+dy*dy) || 1
      const ex = Math.round(sx + (dx/len) * (3+puff))
      const ey = Math.round(sy + (dy/len) * (3+puff))
      g.lineStyle(2, darken(body, 20)); g.lineBetween(sx*2, sy*2, ex*2, ey*2)
    }
    g.fillStyle(dark, 0.7)
    g.fillTriangle(7*2, 19*2, 5*2, 15*2, 9*2, 23*2)
    g.fillTriangle(26*2, 18*2, 28*2, 15*2, 27*2, 23*2)
    ellipse2(g, 22, 17, 5, 5, 0xf8f8e8)
    ellipse2(g, 22, 17, 3, 3, 0x1a1400)
    px(g, 21, 16, 0xf8f8f8)
    g.lineStyle(1, 0xb08010)
    g.lineBetween(7*2, 20*2, 9*2, 19*2); g.lineBetween(7*2, 20*2, 9*2, 21*2)
  },

  giant_bear: (g, ph) => {
    const body = 0x4a3020, dark = 0x2a1808, belly = 0x7878a0, shark = 0x5070a0
    const bo = ph ? 1 : 0
    ellipse2(g, 16, 30, 26, 5, 0x000000, 0.4)
    rect2(g, 4, 23, 6, 7, dark); rect2(g, 13, 23, 6, 7, dark)
    rect2(g, 4, 29, 7, 2, 0x1a0800); rect2(g, 13, 29, 7, 2, 0x1a0800)
    ellipse2(g, 16, 21-bo, 22, 16, body)
    ellipse2(g, 16, 24-bo, 14, 8, belly)
    g.fillStyle(shark)
    g.fillTriangle(8*2, (14-bo)*2, 5*2, (7-bo)*2, 11*2, (14-bo)*2)
    rect2(g, 2, 15-bo, 5, 10, dark); rect2(g, 23, 15-bo, 5, 10, dark)
    rect2(g, 12, 12-bo, 8, 6, body)
    ellipse2(g, 16, 10-bo, 18, 14, body)
    ellipse2(g, 8, 4-bo, 6, 6, body); ellipse2(g, 24, 4-bo, 6, 6, body)
    ellipse2(g, 8, 4-bo, 3, 3, dark); ellipse2(g, 24, 4-bo, 3, 3, dark)
    g.fillStyle(belly)
    g.fillTriangle(9*2, (14-bo)*2, 23*2, (14-bo)*2, 16*2, (19-bo)*2)
    g.fillStyle(0xf8f0d8)
    for (let i = 0; i < 5; i++) {
      g.fillRect((10+i*3)*2, (14-bo)*2, 4, 5)
      g.fillRect((10+i*3)*2, (13-bo)*2, 4, -4)
    }
    ellipse2(g, 11, 9-bo, 4, 4, 0x800000); ellipse2(g, 21, 9-bo, 4, 4, 0x800000)
    px(g, 11, 9-bo, 0xff2020); px(g, 21, 9-bo, 0xff2020)
    g.lineStyle(1, shark, 0.7)
    for (let i = 0; i < 3; i++) g.lineBetween((10+i)*2, 15*2, (10+i)*2, 19*2)
    for (let i = 0; i < 3; i++) g.lineBetween((19+i)*2, 15*2, (19+i)*2, 19*2)
  },
}

// ── Hybrid sprite — blends two parent draw functions with fusion aura ─────────
const KNOWN_IDS = ['giant_bear','wolf','bear','bat','flytrap','cactus','mushroom',
  'mantis','dragonfly','beetle','cobra','crocodile','chameleon','shark','eel','pufferfish']

function parseHybridIds(id: string): [string, string] | null {
  const rest = id.replace(/^hybrid_/, '')
  for (const a of KNOWN_IDS) {
    if (rest.startsWith(a + '_')) {
      const b = rest.slice(a.length + 1)
      if (KNOWN_IDS.includes(b)) return [a, b]
    }
  }
  return null
}

// Primary colors per species for tint overlay
const SPECIES_COLOR: Record<string, number> = {
  wolf: 0x7a5c3a, bear: 0x6b4226, bat: 0x5a3880,
  flytrap: 0x2e7a1a, cactus: 0x3a9a1a, mushroom: 0xcc2820,
  mantis: 0x2e8a18, dragonfly: 0x1a80c0, beetle: 0x3a2810,
  cobra: 0x1a6028, crocodile: 0x2d6820, chameleon: 0x3aab28,
  shark: 0x5080b0, eel: 0xd4a820, pufferfish: 0xe8c020,
  giant_bear: 0x4a3020,
}

function drawHybrid(g: Phaser.GameObjects.Graphics, ph: 0 | 1, idA: string, idB: string) {
  MONSTERS_DRAW[idA]?.(g, ph)
  // Tint overlay using B's primary color
  const bCol = SPECIES_COLOR[idB] ?? 0x9c27b0
  ellipse2(g, 16, 14, 16, 12, bCol, 0.30)
  // Fusion aura rings — phase 1 pulses them outward
  const rOff = ph ? 1 : 0
  g.lineStyle(2, 0xd040fb, 0.55)
  g.strokeEllipse(32, 28, 52 + rOff * 2, 46 + rOff * 2)
  g.lineStyle(1, 0x9c27b0, 0.30)
  g.strokeEllipse(32, 28, 42 + rOff * 4, 36 + rOff * 4)
  // Sparkle pixels
  const sparkles = ph
    ? [[3,3],[29,3],[3,27],[29,27],[16,1],[1,16],[31,16]] as [number,number][]
    : [[5,5],[27,5],[5,25],[27,25],[16,2],[2,14],[30,14]] as [number,number][]
  g.fillStyle(0xe040fb, 0.8)
  for (const [sx, sy] of sparkles) g.fillRect(sx * 2, sy * 2, 2, 2)
}

// ── ensureMonsterFrames — returns [frame0Key, frame1Key] on 64×64 textures ────
export function ensureMonsterFrames(scene: Phaser.Scene, species: MonsterSpecies): [string, string] {
  const keys: [string, string] = [`mon2_${species.id}_0`, `mon2_${species.id}_1`]
  const drawFn = MONSTERS_DRAW[species.id]
  const hybridIds = species.id.startsWith('hybrid_') ? parseHybridIds(species.id) : null
  for (let ph = 0; ph < 2; ph++) {
    const key = keys[ph]
    if (scene.textures.exists(key)) continue
    const rawKey = `${key}_raw`
    if (scene.textures.exists(rawKey)) scene.textures.remove(rawKey)
    const g = scene.make.graphics({}, false)
    if (drawFn) {
      drawFn(g, ph as 0 | 1)
    } else if (hybridIds) {
      drawHybrid(g, ph as 0 | 1, hybridIds[0], hybridIds[1])
    } else {
      ellipse2(g, 16, 16, 20, 20, 0x3a5a2a)
      rect2(g, 12, 10, 8, 12, 0x5a8a4a)
    }
    g.generateTexture(rawKey, 64, 64)
    g.destroy()
    bakeOutlinedPixelTexture(scene, rawKey, key, 64, 64)
  }
  return keys
}

// Back-compat: returns frame-0 pixel-art texture
export function ensureMonsterTexture(scene: Phaser.Scene, species: MonsterSpecies): string {
  return ensureMonsterFrames(scene, species)[0]
}

// ── RSE-style character sprites — 32×48 canvas (16×24 logical at 2×) ─────────
export interface CharAppearance {
  hatColor: number
  outfitColor: number
  hairColor: number
  skinTone: number
}

function drawCharFrame(g: Phaser.GameObjects.Graphics, a: CharAppearance, frame: number) {
  const { hatColor, outfitColor, hairColor, skinTone } = a
  const hatDark  = darken(hatColor, 50)
  const hatLight = lighten(hatColor, 40)
  const outDark  = darken(outfitColor, 50)
  const stepL = frame === 1
  const stepR = frame === 3

  // shadow
  ellipse2(g, 8, 23, 10, 3, 0x000000, 0.3)

  // legs
  const lly = stepL ? -1 : (stepR ? 1 : 0)
  const rly = stepR ? -1 : (stepL ? 1 : 0)
  rect2(g, 4, 17+lly, 3, 5, outDark)
  rect2(g, 9, 17+rly, 3, 5, outDark)
  rect2(g, 3, 21+lly, 5, 2, 0x2a1a08)
  rect2(g, 8, 21+rly, 5, 2, 0x2a1a08)

  // body
  rect2(g, 4, 11, 9, 7, outfitColor)
  rect2(g, 4, 16, 9, 2, outDark)
  rect2(g, 7, 11, 3, 2, lighten(outfitColor, 25))

  // arms
  const laOff = stepL ? 1 : (stepR ? -1 : 0)
  const raOff = stepR ? 1 : (stepL ? -1 : 0)
  rect2(g, 2, 11+laOff, 2, 6, outDark)
  rect2(g, 13, 11+raOff, 2, 6, outDark)
  rect2(g, 2, 16+laOff, 2, 2, skinTone)
  rect2(g, 13, 16+raOff, 2, 2, skinTone)

  // neck
  rect2(g, 7, 9, 3, 3, skinTone)

  // head — big rounded RSE-style
  rect2(g, 3, 4, 11, 7, skinTone)
  rect2(g, 4, 3, 9, 2, skinTone)
  rect2(g, 5, 2, 7, 2, skinTone)
  rect2(g, 2, 5, 2, 4, skinTone)   // left ear
  rect2(g, 13, 5, 2, 4, skinTone)  // right ear

  // hair (side burns below hat brim)
  rect2(g, 3, 8, 2, 3, hairColor)
  rect2(g, 12, 8, 2, 3, hairColor)

  // eyes — center of face, RSE single-color
  px(g, 5, 7, 0x1a0a00); px(g, 11, 7, 0x1a0a00)
  px(g, 5, 6, 0xf8f0e8); px(g, 11, 6, 0xf8f0e8)  // catchlight

  // mouth
  px(g, 8, 10, 0xc07060)

  // hat brim
  rect2(g, 2, 4, 13, 2, hatDark)
  // hat crown
  rect2(g, 4, 0, 9, 5, hatColor)
  rect2(g, 5, 1, 5, 2, hatLight)  // crown highlight
  rect2(g, 4, 4, 9, 1, hatDark)   // band
}

// Returns 4 frame keys: [idle, step-left, idle, step-right]
export function ensurePlayerFrames(scene: Phaser.Scene, a: CharAppearance): [string, string, string, string] {
  const base = `spr_player_${a.hatColor}_${a.outfitColor}_${a.hairColor}_${a.skinTone}`
  const keys = [0,1,2,3].map(i => `${base}_f${i}`) as [string, string, string, string]
  for (let f = 0; f < 4; f++) {
    const key = keys[f]
    if (scene.textures.exists(key)) continue
    const g = scene.make.graphics({}, false)
    drawCharFrame(g, a, f)
    g.generateTexture(key, 32, 48)
    g.destroy()
  }
  return keys
}

// Back-compat for OverworldScene (idle frame)
export function ensurePlayerTexture(scene: Phaser.Scene, colorHex: number): string {
  const a: CharAppearance = {
    hatColor: colorHex,
    outfitColor: colorHex,
    hairColor: darken(colorHex, 60),
    skinTone: 0xd4a878,
  }
  return ensurePlayerFrames(scene, a)[0]
}

// ── RSE-style trainer sprites ─────────────────────────────────────────────────
const TRAINER_APPEARANCES: Record<string, CharAppearance> = {
  trainer_bob:  { hatColor: 0x5a3010, outfitColor: 0x8a5a20, hairColor: 0x1a0800, skinTone: 0xb87848 },
  trainer_maya: { hatColor: 0xaa1a50, outfitColor: 0x1a5a30, hairColor: 0x080808, skinTone: 0xd4a070 },
  trainer_rex:  { hatColor: 0x3a0808, outfitColor: 0x8a1818, hairColor: 0x080800, skinTone: 0xc09070 },
  trainer_nova: { hatColor: 0x0a2050, outfitColor: 0x1a50a0, hairColor: 0x5a4020, skinTone: 0xd0a878 },
}

export function ensureTrainerTexture(scene: Phaser.Scene, trainerId: string): string {
  const key = `spr_${trainerId}`
  if (scene.textures.exists(key)) return key
  const a = TRAINER_APPEARANCES[trainerId] ?? { hatColor: 0x2a2a2a, outfitColor: 0x4a4a4a, hairColor: 0x0a0a0a, skinTone: 0xb87848 }
  const g = scene.make.graphics({}, false)
  drawCharFrame(g, a, 0)
  g.generateTexture(key, 32, 48)
  g.destroy()
  return key
}

// ── Overworld sprites ─────────────────────────────────────────────────────────
export function ensureTreeTexture(scene: Phaser.Scene): string {
  const key = 'spr_tree'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  g.fillStyle(0x102610, 0.32); g.fillEllipse(16, 49, 27, 7)
  g.fillStyle(0x4a2410); g.fillRect(11, 37, 10, 13)
  g.fillStyle(0x7a3f1c); g.fillRect(13, 37, 4, 12)
  g.fillStyle(0x173b18); g.fillTriangle(16, 17, 1, 42, 31, 42)
  g.fillStyle(0x245a22); g.fillTriangle(16, 11, 3, 33, 29, 33)
  g.fillStyle(0x3b842e); g.fillTriangle(16, 6, 5, 24, 27, 24)
  g.fillStyle(0x8ed640); g.fillTriangle(16, 1, 8, 15, 24, 15)
  g.fillStyle(0xcdf25d, 0.95); g.fillRect(13, 3, 5, 4); g.fillRect(10, 13, 4, 3); g.fillRect(20, 20, 4, 3)
  g.fillStyle(0x113a1b, 0.7); g.fillRect(5, 39, 8, 4); g.fillRect(19, 33, 7, 4)
  g.generateTexture(key, 32, 52)
  g.destroy()
  return key
}

export function ensureRockTexture(scene: Phaser.Scene): string {
  const key = 'spr_rock'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  g.fillStyle(0x102010, 0.25); g.fillEllipse(16, 26, 27, 7)
  g.fillStyle(0x403a46); g.fillRect(5, 12, 23, 12)
  g.fillStyle(0x6d6672); g.fillRect(4, 10, 20, 12)
  g.fillStyle(0x8b858e); g.fillRect(8, 7, 15, 9)
  g.fillStyle(0xb9b2bd); g.fillRect(10, 8, 6, 4)
  g.fillStyle(0x4f4955); g.fillRect(21, 15, 5, 6); g.fillRect(7, 20, 8, 3)
  g.generateTexture(key, 32, 28)
  g.destroy()
  return key
}

export function ensureWaterTileTexture(scene: Phaser.Scene): string {
  const key = 'spr_water_tile'
  if (scene.textures.exists(key)) return key
  const S = 32
  const tex = scene.textures.createCanvas(key, S, S)
  if (!tex) return key
  const canvas = tex.getSourceImage() as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#1598d8'; ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = '#42c7ee'
  for (let y = -4; y < S + 8; y += 8) {
    for (let x = -8; x < S + 8; x += 12) {
      ctx.fillRect(x + ((y / 8) % 2) * 6, y, 8, 2)
      ctx.fillRect(x + 2 + ((y / 8) % 2) * 6, y + 2, 4, 2)
    }
  }
  ctx.fillStyle = 'rgba(7,74,142,0.38)'
  for (let y = 5; y < S; y += 10) {
    for (let x = 2; x < S; x += 12) ctx.fillRect(x, y, 9, 2)
  }
  tex.refresh()
  return key
}

export function ensureGateTexture(scene: Phaser.Scene, type: 'town' | 'boss'): string {
  const key = `spr_gate_${type}`
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  const boss = type === 'boss'
  const stone = boss ? 0x34212a : 0x7b6b74
  const dark = boss ? 0x170810 : 0x3d3540
  const accent = boss ? 0xff3030 : 0xd9d4bc
  g.fillStyle(0x102010, 0.25); g.fillEllipse(16, 29, 27, 6)
  g.fillStyle(dark); g.fillRect(5, 8, 22, 21)
  g.fillStyle(stone); g.fillRect(7, 6, 18, 20)
  g.fillStyle(darken(stone, 24)); g.fillRect(9, 10, 14, 16)
  g.fillStyle(0x080808); g.fillRect(11, 12, 10, 14)
  g.fillStyle(accent); g.fillRect(9, 7, 14, 3)
  g.fillStyle(lighten(accent, 35)); g.fillRect(12, 7, 5, 2)
  if (boss) {
    g.fillStyle(0xff2020); g.fillRect(14, 13, 4, 4); g.fillRect(13, 14, 6, 2)
  }
  g.generateTexture(key, 32, 32)
  g.destroy()
  return key
}

export function ensureChestTexture(scene: Phaser.Scene): string {
  const key = 'spr_chest'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  g.fillStyle(0x102010, 0.22); g.fillEllipse(16, 27, 24, 6)
  g.fillStyle(0x35190b); g.fillRect(5, 12, 22, 14)
  g.fillStyle(0x8a4318); g.fillRect(7, 10, 18, 14)
  g.fillStyle(0xc87928); g.fillRect(8, 11, 16, 4)
  g.fillStyle(0x2a1408); g.fillRect(6, 18, 20, 3)
  g.fillStyle(0xf0c85a); g.fillRect(14, 16, 5, 6)
  g.fillStyle(0xffef9a); g.fillRect(15, 17, 2, 2)
  g.generateTexture(key, 32, 32)
  g.destroy()
  return key
}

export function ensureCampfireTexture(scene: Phaser.Scene): string {
  const key = 'spr_campfire'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  g.fillStyle(0x102010, 0.25); g.fillEllipse(16, 27, 27, 6)
  g.fillStyle(0x4a2410); g.fillRect(7, 23, 18, 4)
  g.fillStyle(0x7a3f18); g.fillRect(9, 21, 14, 4)
  g.fillStyle(0x9b1d10); g.fillTriangle(9, 22, 17, 5, 17, 24)
  g.fillStyle(0xff6622); g.fillTriangle(13, 23, 22, 7, 21, 24)
  g.fillStyle(0xffd84a); g.fillTriangle(14, 22, 17, 11, 20, 23)
  g.fillStyle(0xffffff, 0.65); g.fillRect(17, 13, 2, 3)
  g.generateTexture(key, 32, 32)
  g.destroy()
  return key
}

// ── Tent sprite — for camp scene ─────────────────────────────────────────────
export function ensureTentTexture(scene: Phaser.Scene, colorHex = 0x7a4a1a): string {
  const key = `spr_tent_${colorHex.toString(16)}`
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  const dark = darken(colorHex, 40), light = lighten(colorHex, 30)
  // Shadow
  g.fillStyle(0x000000, 0.2); g.fillEllipse(32, 61, 44, 8)
  // Back wall
  g.fillStyle(darken(colorHex, 20))
  g.fillRect(6, 32, 52, 28)
  // Roof left panel
  g.fillStyle(colorHex)
  g.fillTriangle(0, 60, 32, 8, 32, 60)
  // Roof right panel
  g.fillStyle(dark)
  g.fillTriangle(32, 8, 64, 60, 32, 60)
  // Ridge highlight
  g.lineStyle(2, light, 0.8)
  g.lineBetween(32, 8, 32, 60)
  // Door opening
  g.fillStyle(0x0a0806)
  g.fillRect(24, 38, 16, 22)
  // Door arch
  g.fillStyle(dark, 0.6)
  g.fillEllipse(32, 38, 16, 8)
  // Rope pegs
  g.fillStyle(darken(colorHex, 10))
  g.fillRect(4, 34, 4, 4); g.fillRect(56, 34, 4, 4)
  g.lineStyle(1, light, 0.4)
  g.lineBetween(8, 36, 32, 24); g.lineBetween(60, 36, 32, 24)
  g.generateTexture(key, 64, 64)
  g.destroy()
  return key
}

// ── Barrel sprite ─────────────────────────────────────────────────────────────
export function ensureBarrelTexture(scene: Phaser.Scene): string {
  const key = 'spr_barrel'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  const body = 0x6a3e10, dark = 0x3a1e06, hoop = 0x2a1808, light = 0xa06030
  g.fillStyle(0x000000, 0.2); g.fillEllipse(16, 31, 24, 6)
  g.fillStyle(body); g.fillRect(4, 8, 24, 22)
  g.fillStyle(light, 0.5); g.fillRect(5, 9, 6, 20)
  g.fillStyle(darken(body, 20)); g.fillEllipse(16, 8, 24, 8)
  g.fillStyle(body); g.fillEllipse(16, 8, 20, 6)
  g.fillStyle(body); g.fillEllipse(16, 30, 24, 8)
  g.fillStyle(hoop); g.fillRect(3, 11, 26, 3); g.fillRect(3, 24, 26, 3)
  g.fillStyle(dark, 0.4); g.fillEllipse(16, 30, 20, 5)
  g.lineStyle(1, hoop, 0.6)
  for (let i = 5; i < 28; i += 5) g.lineBetween(4, 8+i, 28, 8+i)
  g.generateTexture(key, 32, 36)
  g.destroy()
  return key
}

// ── Log bench sprite ──────────────────────────────────────────────────────────
export function ensureLogTexture(scene: Phaser.Scene): string {
  const key = 'spr_log'
  if (scene.textures.exists(key)) return key
  const g = scene.make.graphics({}, false)
  const wood = 0x5a3010, dark = 0x3a1e06, ring = 0x7a4a20
  g.fillStyle(0x000000, 0.15); g.fillEllipse(32, 17, 60, 8)
  g.fillStyle(wood); g.fillRect(4, 4, 56, 10)
  g.fillStyle(dark); g.fillEllipse(4, 9, 10, 12)
  g.fillStyle(ring); g.strokeEllipse(4*2, 9*2, 10*2, 12*2, 12) // ring on end
  g.fillStyle(wood); g.fillEllipse(60, 9, 10, 12)
  g.lineStyle(1, dark, 0.5)
  g.lineBetween(4, 6, 60, 6); g.lineBetween(4, 12, 60, 12)
  g.fillStyle(lighten(wood, 20), 0.4); g.fillRect(4, 5, 56, 3)
  g.generateTexture(key, 64, 18)
  g.destroy()
  return key
}

// ── Outpost building sprites — shop front and lab front ───────────────────────
export function ensureBuildingTexture(scene: Phaser.Scene, type: 'shop' | 'lab'): string {
  const key = `spr_building_${type}`
  if (scene.textures.exists(key)) return key
  const W = 160, H = 120
  const g = scene.make.graphics({}, false)

  if (type === 'shop') {
    const wall = 0x8a6a30, dark = 0x4a3810, roof = 0x4a1a08, trim = 0xd4a050
    // Wall
    g.fillStyle(wall); g.fillRect(0, 30, W, H - 30)
    g.fillStyle(lighten(wall, 15), 0.4); g.fillRect(2, 32, 20, H - 34)
    // Roof
    g.fillStyle(roof); g.fillTriangle(0, 30, W/2, 0, W, 30)
    g.fillStyle(darken(roof, 20)); g.fillTriangle(W/2, 0, W, 30, W, 30)
    // Trim
    g.lineStyle(3, trim); g.lineBetween(0, 30, W, 30)
    // Windows
    for (const wx of [25, W - 55]) {
      g.fillStyle(0x0d1a2a); g.fillRect(wx, 45, 30, 24)
      g.fillStyle(0x4a88cc, 0.5); g.fillRect(wx+2, 47, 12, 10)
      g.fillStyle(0x6aacee, 0.3); g.fillRect(wx+16, 47, 12, 10)
      g.lineStyle(1, trim, 0.6); g.strokeRect(wx, 45, 30, 24)
    }
    // Door
    g.fillStyle(dark); g.fillRect(W/2 - 16, 70, 32, H - 70)
    g.fillStyle(0xc8901a, 0.3); g.fillRect(W/2 - 14, 72, 12, H - 74)
    g.lineStyle(2, trim, 0.8); g.strokeRect(W/2 - 16, 70, 32, H - 70)
    // Sign above door
    g.fillStyle(0x2a1a06); g.fillRect(W/2 - 24, 54, 48, 14)
    g.lineStyle(1, trim, 0.8); g.strokeRect(W/2 - 24, 54, 48, 14)
  } else {
    const wall = 0x2a3a5a, dark = 0x0e1828, roof = 0x1a2a1a, trim = 0x4a80c0
    // Wall
    g.fillStyle(wall); g.fillRect(0, 30, W, H - 30)
    g.fillStyle(lighten(wall, 15), 0.3); g.fillRect(2, 32, 16, H - 34)
    // Roof
    g.fillStyle(roof); g.fillTriangle(0, 30, W/2, 2, W, 30)
    g.fillStyle(darken(roof, 15)); g.fillTriangle(W/2, 2, W, 30, W, 30)
    g.lineStyle(2, trim); g.lineBetween(0, 30, W, 30)
    // Large lab window (glowing)
    g.fillStyle(0x0a1a2a); g.fillRect(20, 42, 50, 38)
    g.fillStyle(0x2060d0, 0.35); g.fillRect(22, 44, 46, 34)
    g.fillStyle(0x80c0ff, 0.18); g.fillEllipse(45, 56, 38, 24)
    g.lineStyle(1, trim, 0.7); g.strokeRect(20, 42, 50, 38)
    // Grid on window
    g.lineStyle(1, trim, 0.2)
    g.lineBetween(45, 42, 45, 80); g.lineBetween(20, 61, 70, 61)
    // Door
    g.fillStyle(dark); g.fillRect(W/2 + 10, 68, 28, H - 68)
    g.fillStyle(0x2060d0, 0.3); g.fillRect(W/2 + 12, 70, 24, H - 72)
    g.lineStyle(2, trim, 0.8); g.strokeRect(W/2 + 10, 68, 28, H - 68)
    // Antenna
    g.lineStyle(2, trim, 0.7); g.lineBetween(W - 20, 30, W - 20, 4)
    g.fillStyle(trim); g.fillCircle(W - 20, 4, 3)
    g.lineStyle(1, trim, 0.4)
    for (let i = 0; i < 4; i++) g.lineBetween(W - 20, 8 + i*5, W - 12 + i*2, 8 + i*5)
  }
  g.generateTexture(key, W, H)
  g.destroy()
  return key
}

// ── Seeded RNG — unchanged ────────────────────────────────────────────────────
export function seededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5
    return (s >>> 0) / 0x100000000
  }
}
