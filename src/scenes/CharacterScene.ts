import Phaser from 'phaser'
import { gameState } from '../gameState'
import { ensurePlayerFrames } from '../utils/sprites'
import type { CharAppearance } from '../utils/sprites'

const HAT_COLORS = [
  { hex: 0xcc2820, label: 'Red'    },
  { hex: 0x1a6aab, label: 'Blue'   },
  { hex: 0x2d8a3e, label: 'Forest' },
  { hex: 0xab8a1a, label: 'Amber'  },
  { hex: 0x6a3aab, label: 'Violet' },
  { hex: 0x1a8a8a, label: 'Teal'   },
  { hex: 0x222222, label: 'Black'  },
  { hex: 0xdddddd, label: 'White'  },
]

const OUTFIT_COLORS = [
  { hex: 0x1a6aab, label: 'Blue'   },
  { hex: 0xcc2820, label: 'Red'    },
  { hex: 0x2d8a3e, label: 'Green'  },
  { hex: 0xab3a5a, label: 'Rose'   },
  { hex: 0x5a7a7a, label: 'Slate'  },
  { hex: 0x8a5a2a, label: 'Earth'  },
  { hex: 0x333366, label: 'Navy'   },
  { hex: 0x444444, label: 'Dark'   },
]

const HAIR_COLORS = [
  { hex: 0x1a0800, label: 'Black'  },
  { hex: 0x4a2a0a, label: 'Brown'  },
  { hex: 0xd4a030, label: 'Blonde' },
  { hex: 0xcc3010, label: 'Auburn' },
  { hex: 0x888888, label: 'Gray'   },
  { hex: 0xff6688, label: 'Pink'   },
  { hex: 0x2244cc, label: 'Blue'   },
  { hex: 0x22aa44, label: 'Green'  },
]

const SKIN_TONES = [
  { hex: 0xf8d8b8, label: 'Fair'   },
  { hex: 0xe8b888, label: 'Light'  },
  { hex: 0xd4a070, label: 'Medium' },
  { hex: 0xb87848, label: 'Tan'    },
  { hex: 0x8a5030, label: 'Brown'  },
  { hex: 0x5a2e10, label: 'Deep'   },
]

export class CharacterScene extends Phaser.Scene {
  constructor() { super('CharacterScene') }

  create() {
    const { width, height } = this.scale
    this.add.rectangle(0, 0, width, height, 0x030a03).setOrigin(0)

    // Header
    this.add.text(width / 2, 28, 'FIELD RESEARCHER PROFILE', {
      fontSize: '13px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 5,
    }).setOrigin(0.5)
    this.add.text(width / 2, 48, 'WILDS Research Division — Entry Form', {
      fontSize: '10px', color: '#1a3a1a', fontFamily: 'monospace',
    }).setOrigin(0.5)
    this.add.rectangle(width / 2, 62, width - 60, 1, 0x1a3a1a).setOrigin(0.5)

    // ── State ─────────────────────────────────────────────────────────────────
    let name = ''
    let showCursor = true
    let appearance: CharAppearance = {
      hatColor:    HAT_COLORS[0].hex,
      outfitColor: OUTFIT_COLORS[0].hex,
      hairColor:   HAIR_COLORS[0].hex,
      skinTone:    SKIN_TONES[2].hex,
    }

    // ── Name field ────────────────────────────────────────────────────────────
    this.add.text(30, 72, 'NAME', {
      fontSize: '9px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 4,
    })
    const nameDisplay = this.add.text(30, 88, '|', {
      fontSize: '20px', color: '#8fc88f', fontFamily: 'Georgia, serif',
    })
    const nameUnderline = this.add.rectangle(30, 113, 260, 1, 0x2a5a2a).setOrigin(0)
    const nameHint = this.add.text(30, 117, 'type your name', {
      fontSize: '9px', color: '#1a3a1a', fontFamily: 'monospace',
    })

    const updateNameDisplay = () => {
      nameDisplay.setText(name + (showCursor ? '|' : ' '))
      nameHint.setVisible(name.length === 0)
      nameUnderline.setFillStyle(name.length > 0 ? 0x4caf50 : 0x2a5a2a)
    }

    this.time.addEvent({
      delay: 500,
      callback: () => { showCursor = !showCursor; updateNameDisplay() },
      loop: true,
    })

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Backspace') {
        name = name.slice(0, -1)
      } else if (e.key === 'Enter') {
        tryBegin()
      } else if (e.key.length === 1 && /[\w\s\-.]/.test(e.key) && name.length < 16) {
        name += e.key
      }
      updateNameDisplay()
    })

    // ── Divider ───────────────────────────────────────────────────────────────
    this.add.rectangle(width / 2, 134, width - 60, 1, 0x1a3a1a).setOrigin(0.5)

    // ── Two-column layout: pickers left, preview right ────────────────────────
    const colLeft  = 30
    const colRight = width / 2 + 20
    const previewX = colRight + 70

    // ── Color picker rows ─────────────────────────────────────────────────────
    const swatchSz = 20
    const swatchGap = 6

    // Preview sprite container (updated whenever appearance changes)
    let previewFrameIdx = 0
    let previewImg: Phaser.GameObjects.Image | null = null

    const rebuildPreview = () => {
      const frames = ensurePlayerFrames(this, appearance)
      const key = frames[previewFrameIdx % 4]
      if (previewImg) {
        previewImg.setTexture(key)
      } else {
        previewImg = this.add.image(previewX, 290, key).setDisplaySize(64, 96)
      }
    }

    // Animate preview idle (frame 0→2→0... is still, frames 1 and 3 are steps)
    const walkSeq = [0, 1, 0, 3]
    let walkTick = 0
    this.time.addEvent({
      delay: 280,
      callback: () => {
        walkTick = (walkTick + 1) % walkSeq.length
        previewFrameIdx = walkSeq[walkTick]
        if (previewImg) {
          const frames = ensurePlayerFrames(this, appearance)
          previewImg.setTexture(frames[previewFrameIdx])
        }
      },
      loop: true,
    })

    const makePickerRow = (
      label: string,
      options: { hex: number; label: string }[],
      yTop: number,
      getVal: () => number,
      setVal: (v: number) => void,
    ) => {
      this.add.text(colLeft, yTop, label, {
        fontSize: '9px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 3,
      })

      const outlines: Phaser.GameObjects.Rectangle[] = []
      options.forEach((c, i) => {
        const sx = colLeft + i * (swatchSz + swatchGap) + swatchSz / 2
        const sy = yTop + 20

        const outline = this.add.rectangle(sx, sy, swatchSz + 4, swatchSz + 4, 0x4caf50)
          .setVisible(c.hex === getVal())
        outlines.push(outline)

        const swatch = this.add.rectangle(sx, sy, swatchSz, swatchSz, c.hex).setInteractive()
        swatch.on('pointerdown', () => {
          setVal(c.hex)
          outlines.forEach((o, oi) => o.setVisible(options[oi].hex === getVal()))
          rebuildPreview()
        })
        swatch.on('pointerover', () => swatch.setAlpha(0.75))
        swatch.on('pointerout', () => swatch.setAlpha(1))
      })
    }

    makePickerRow('HAT',    HAT_COLORS,   142, () => appearance.hatColor,    v => { appearance = { ...appearance, hatColor: v } })
    makePickerRow('OUTFIT', OUTFIT_COLORS, 182, () => appearance.outfitColor, v => { appearance = { ...appearance, outfitColor: v } })
    makePickerRow('HAIR',   HAIR_COLORS,   222, () => appearance.hairColor,   v => { appearance = { ...appearance, hairColor: v } })
    makePickerRow('SKIN',   SKIN_TONES,    262, () => appearance.skinTone,    v => { appearance = { ...appearance, skinTone: v } })

    // ── Preview panel ─────────────────────────────────────────────────────────
    this.add.rectangle(previewX, 290, 90, 130, 0x0a1a0a).setStrokeStyle(1, 0x1a4a1a)
    this.add.text(previewX, 237, 'PREVIEW', {
      fontSize: '9px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 3,
    }).setOrigin(0.5)

    // Shadow under sprite
    this.add.ellipse(previewX, 342, 40, 8, 0x000000, 0.3)

    // Initial preview render
    rebuildPreview()

    // Name display in preview
    const previewName = this.add.text(previewX, 360, '?', {
      fontSize: '10px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5)

    this.time.addEvent({
      delay: 100,
      callback: () => previewName.setText(name.trim()[0]?.toUpperCase() ?? '?'),
      loop: true,
    })

    // ── Divider ───────────────────────────────────────────────────────────────
    this.add.rectangle(width / 2, height - 100, width - 60, 1, 0x1a3a1a).setOrigin(0.5)

    // ── Begin button ──────────────────────────────────────────────────────────
    const btnBg = this.add.rectangle(width / 2, height - 56, 240, 44, 0x0d2a0d)
      .setStrokeStyle(1, 0x2a5a2a).setInteractive()
    const btnLbl = this.add.text(width / 2, height - 56, 'Begin Field Work  →', {
      fontSize: '14px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5)
    const btnHint = this.add.text(width / 2, height - 28, 'enter your name to continue', {
      fontSize: '10px', color: '#1a3a1a', fontFamily: 'monospace',
    }).setOrigin(0.5)

    btnBg.on('pointerover', () => { btnBg.setFillStyle(0x1a4a1a); btnLbl.setColor('#d4f1d4') })
    btnBg.on('pointerout',  () => { btnBg.setFillStyle(0x0d2a0d); btnLbl.setColor('#8fc88f') })
    btnBg.on('pointerdown', () => tryBegin())

    const tryBegin = () => {
      if (!name.trim()) {
        this.tweens.add({ targets: nameDisplay, x: nameDisplay.x + 6, duration: 40, yoyo: true, repeat: 3 })
        return
      }
      gameState.character = {
        name: name.trim(),
        color: appearance.outfitColor,
        hatColor: appearance.hatColor,
        hairColor: appearance.hairColor,
        skinTone: appearance.skinTone,
      }
      btnHint.setVisible(false)
      this.cameras.main.fadeOut(400, 0, 0, 0)
      this.time.delayedCall(420, () => this.scene.start('StarterScene'))
    }

    this.time.addEvent({
      delay: 100,
      callback: () => btnHint.setVisible(name.trim().length === 0),
      loop: true,
    })

    // Back
    const back = this.add.text(40, height - 36, '← Back', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setInteractive()
    back.on('pointerover', () => back.setColor('#8fc88f'))
    back.on('pointerout',  () => back.setColor('#527a52'))
    back.on('pointerdown', () => this.scene.start('IntroScene'))
  }
}
