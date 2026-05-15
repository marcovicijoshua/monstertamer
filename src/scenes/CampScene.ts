import Phaser from 'phaser'
import { gameState } from '../gameState'
import { MONSTERS, MONSTER_LIST } from '../data/monsters'
import { audio } from '../audio/GameAudio'
import { ensureMonsterTexture, ensureTentTexture, ensureBarrelTexture, ensureLogTexture } from '../utils/sprites'
import type { Monster } from '../types'

export class CampScene extends Phaser.Scene {
  private visitedThisSession = new Set<number>()
  private fromLoss = false

  constructor() { super('CampScene') }

  init(data?: { fromLoss?: boolean }) {
    this.fromLoss = data?.fromLoss ?? false
  }

  create() {
    audio.play('explore')
    const { width, height } = this.scale

    // ── Sprite-based camp background ─────────────────────────────────────────
    ensureTentTexture(this, 0x7a4a1a)
    ensureTentTexture(this, 0x2a5a3a)
    ensureBarrelTexture(this)
    ensureLogTexture(this)

    // Night sky
    this.add.rectangle(0, 0, width, height, 0x060a12).setOrigin(0)

    // Stars (seeded so they don't change)
    const rng = (() => { let s = 42; return () => { s ^= s<<13; s ^= s>>>17; s ^= s<<5; return (s>>>0)/0x100000000 } })()
    for (let i = 0; i < 60; i++) {
      const sx = rng() * width, sy = rng() * (height * 0.45)
      const alpha = 0.3 + rng() * 0.6
      this.add.circle(sx, sy, rng() < 0.15 ? 1.5 : 1, 0xffffff, alpha)
    }

    // Ground plane
    this.add.rectangle(0, height * 0.48, width, height * 0.52, 0x2a1e0a).setOrigin(0)
    // Ground highlight line
    this.add.rectangle(0, height * 0.48, width, 2, 0x4a3818).setOrigin(0)

    // Back-left tent
    this.add.image(90, height * 0.46, 'spr_tent_7a4a1a').setOrigin(0.5, 1).setScale(1.1).setDepth(1)
    // Back-right tent
    this.add.image(width - 90, height * 0.46, 'spr_tent_2a5a3a').setOrigin(0.5, 1).setScale(1.1).setDepth(1).setFlipX(true)

    // Log benches (left and right of campfire)
    this.add.image(width / 2 - 110, height * 0.52, 'spr_log').setOrigin(0.5, 0.5).setDepth(2).setScale(1.2)
    this.add.image(width / 2 + 110, height * 0.52, 'spr_log').setOrigin(0.5, 0.5).setDepth(2).setScale(1.2)

    // Barrels near tents
    this.add.image(140, height * 0.48, 'spr_barrel').setOrigin(0.5, 1).setDepth(2)
    this.add.image(width - 145, height * 0.48, 'spr_barrel').setOrigin(0.5, 1).setDepth(2)

    // Campfire glow + fire
    const fireX = width / 2, fireY = height * 0.51
    const glow = this.add.circle(fireX, fireY, 55, 0xff7700, 0.10).setDepth(2)
    this.tweens.add({ targets: glow, scaleX: 1.3, scaleY: 1.3, alpha: 0.04, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    this.add.text(fireX, fireY - 10, '🔥', { fontSize: '26px' }).setOrigin(0.5).setDepth(3)

    // Header
    this.add.text(width / 2, 22, 'BASE CAMP', {
      fontSize: '18px', color: '#c8a020', fontFamily: 'Georgia, serif',
    }).setOrigin(0.5).setDepth(10)
    this.add.text(width / 2, 46, this.fromLoss
      ? 'Party defeated — all monsters healed to full HP'
      : 'Bond with your monsters  ·  reorder your party', {
      fontSize: '10px', color: this.fromLoss ? '#cc6644' : '#4a3a1a', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(10)
    this.add.rectangle(width / 2, 60, width - 60, 1, 0x2a2010).setDepth(10)

    this.layoutCards()
    this.buildLogButtons()

    const leave = this.add.rectangle(width / 2, height - 32, 230, 34, 0x0d2a0d)
      .setStrokeStyle(1, 0x2a6a2a).setInteractive().setScrollFactor(0).setDepth(10)
    const leaveTxt = this.add.text(width / 2, height - 32, '← Return to Overworld', {
      fontSize: '13px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(11)
    leave.on('pointerover', () => { leave.setFillStyle(0x1a4a1a); leaveTxt.setColor('#d4f1d4') })
    leave.on('pointerout',  () => { leave.setFillStyle(0x0d2a0d); leaveTxt.setColor('#8fc88f') })
    leave.on('pointerdown', () => {
      this.cameras.main.fadeOut(200, 0, 0, 0)
      this.time.delayedCall(220, () => this.scene.start('OverworldScene', { fromCamp: true }))
    })
  }

  private layoutCards() {
    const { width } = this.scale
    const total = gameState.party.length
    if (total === 0) {
      this.add.text(width / 2, 250, 'No monsters in your party yet.', {
        fontSize: '14px', color: '#3a3a3a', fontFamily: 'monospace',
      }).setOrigin(0.5).setDepth(10)
      return
    }

    const cols  = Math.min(3, total)
    const cardW = 200
    const cardH = 185
    const gapX  = 20
    const gapY  = 14
    const totalW = cols * cardW + (cols - 1) * gapX
    const startX = (width - totalW) / 2 + cardW / 2
    const startY = 78 + cardH / 2

    gameState.party.forEach((mon, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      this.buildCard(mon, i, startX + col * (cardW + gapX), startY + row * (cardH + gapY), cardW, cardH)
    })
  }

  private buildCard(mon: Monster, idx: number, cx: number, cy: number, cw: number, ch: number) {
    const isLead  = idx === 0
    const maxBond  = mon.bond >= 10
    const visited  = this.visitedThisSession.has(idx)
    const canBond  = !maxBond && !visited
    const fill     = isLead ? 0x0e1e0a : (canBond ? 0x0f1f0f : 0x0c0c0c)
    const stroke   = isLead ? 0x6ab040 : (canBond ? 0x2a5a2a : 0x1a1a1a)

    const bg = this.add.rectangle(cx, cy, cw, ch, fill).setStrokeStyle(isLead ? 2 : 1, stroke).setDepth(10)

    // Lead badge
    if (isLead) {
      this.add.rectangle(cx, cy - ch / 2 + 8, 58, 14, 0x2a5a1a).setDepth(11)
      this.add.text(cx, cy - ch / 2 + 8, '★ LEAD', {
        fontSize: '8px', color: '#8fc88f', fontFamily: 'monospace', letterSpacing: 1,
      }).setOrigin(0.5).setDepth(12)
    }

    const monKey = ensureMonsterTexture(this, mon.species)
    this.add.image(cx, cy - 58, monKey).setDisplaySize(56, 56).setDepth(11)
    this.add.text(cx, cy - 24, mon.species.name, {
      fontSize: '14px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
    }).setOrigin(0.5).setDepth(11)
    this.add.text(cx, cy - 8, `Lv.${mon.level}  ·  ${mon.species.type}`, {
      fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(11)

    // Bond dots
    const dots: Phaser.GameObjects.Arc[] = []
    for (let b = 0; b < 10; b++) {
      dots.push(this.add.circle(cx - 45 + b * 10, cy + 18, 3, b < mon.bond ? 0xc8a020 : 0x1e1e1e).setDepth(11))
    }
    const bondLabel = this.add.text(cx, cy + 32, `Bond  ${mon.bond}/10`, {
      fontSize: '8px', color: '#4a3a18', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(11)

    const statusColor = maxBond ? '#ffd700' : visited ? '#2a4a2a' : '#6a8a6a'
    const statusMsg   = maxBond ? '★ Max Bond' : visited ? '✓ Bonded today' : '[ Bond ]'
    const actionTxt   = this.add.text(cx, cy + 50, statusMsg, {
      fontSize: '10px', color: statusColor, fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(11)

    // Reorder buttons — swap position up or down in party
    const total = gameState.party.length
    const mkReorder = (label: string, bx: number, enabled: boolean, onClick: () => void) => {
      const fill = enabled ? 0x0a1a0a : 0x070707
      const stroke = enabled ? 0x2a4a2a : 0x111111
      const bg = this.add.rectangle(bx, cy + 72, 40, 22, fill).setStrokeStyle(1, stroke).setDepth(11)
      const lbl = this.add.text(bx, cy + 72, label, {
        fontSize: '10px', color: enabled ? '#527a52' : '#222', fontFamily: 'monospace',
      }).setOrigin(0.5).setDepth(12)
      if (enabled) {
        bg.setInteractive()
        bg.on('pointerover', () => { bg.setFillStyle(0x1a3a1a); lbl.setColor('#8fc88f') })
        bg.on('pointerout',  () => { bg.setFillStyle(fill); lbl.setColor('#527a52') })
        bg.on('pointerdown', onClick)
      }
    }
    mkReorder('▲', cx - 26, idx > 0, () => {
      ;[gameState.party[idx - 1], gameState.party[idx]] = [gameState.party[idx], gameState.party[idx - 1]]
      this.scene.restart()
    })
    mkReorder('▼', cx + 26, idx < total - 1, () => {
      ;[gameState.party[idx], gameState.party[idx + 1]] = [gameState.party[idx + 1], gameState.party[idx]]
      this.scene.restart()
    })

    if (!canBond) return

    bg.setInteractive()
    bg.on('pointerover', () => bg.setFillStyle(isLead ? 0x18301a : 0x1a3a1a))
    bg.on('pointerout',  () => bg.setFillStyle(fill))
    bg.on('pointerdown', () => {
      this.visitedThisSession.add(idx)
      mon.bond      = Math.min(10, mon.bond + 1)
      mon.maxHp    += 3
      mon.currentHp = Math.min(mon.maxHp, mon.currentHp + 3)
      mon.attack   += 1
      mon.defense  += 1
      mon.speed    += 1

      bg.setFillStyle(0x0c0c0c).setStrokeStyle(1, 0x1a1a1a).removeInteractive()
      actionTxt.setText('+3 HP  +1 ATK  +1 DEF  +1 SPD').setColor('#c8a020')
      bondLabel.setText(`Bond  ${mon.bond}/10`).setColor('#7a6030')
      if (mon.bond - 1 < dots.length) dots[mon.bond - 1].setFillStyle(0xc8a020)
    })
  }

  private buildLogButtons() {
    const { width, height } = this.scale
    const btnY = height - 76

    const mkBtn = (label: string, bx: number, onClick: () => void) => {
      const bg = this.add.rectangle(bx, btnY, 190, 34, 0x0d1a0d).setStrokeStyle(1, 0x2a4a2a).setInteractive().setDepth(10)
      const txt = this.add.text(bx, btnY, label, { fontSize: '12px', color: '#8fc88f', fontFamily: 'monospace' }).setOrigin(0.5).setDepth(11)
      bg.on('pointerover', () => { bg.setFillStyle(0x1a3a1a); txt.setColor('#d4f1d4') })
      bg.on('pointerout',  () => { bg.setFillStyle(0x0d1a0d); txt.setColor('#8fc88f') })
      bg.on('pointerdown', onClick)
    }

    mkBtn('Field Notes', width / 2 - 106, () => this.showBestiaryPanel())
    mkBtn('Type Guide',  width / 2 + 106, () => this.showTypeGuidePanel())
  }

  private showBestiaryPanel() {
    const { width, height } = this.scale
    const panel = this.add.container(0, 0).setDepth(20)
    const pa = (o: Phaser.GameObjects.GameObject) => { panel.add(o); return o }

    pa(this.add.rectangle(0, 0, width, height, 0x000000, 0.90).setOrigin(0).setInteractive())
    pa(this.add.rectangle(width / 2, height / 2, 600, height - 60, 0x060e06).setStrokeStyle(1, 0x2a5a2a))
    pa(this.add.text(width / 2, 34, 'FIELD NOTES', { fontSize: '16px', color: '#c8a020', fontFamily: 'Georgia, serif', letterSpacing: 4 }).setOrigin(0.5))
    pa(this.add.text(width / 2, 56, 'Species encountered in the wild', { fontSize: '9px', color: '#4a6a4a', fontFamily: 'monospace' }).setOrigin(0.5))
    pa(this.add.rectangle(width / 2, 68, 560, 1, 0x2a4a2a))

    const encountered = gameState.encounteredSpecies
    if (encountered.length === 0) {
      pa(this.add.text(width / 2, height / 2, 'No species encountered yet.\nExplore the overworld to fill your Field Notes.', {
        fontSize: '12px', color: '#3a5a3a', fontFamily: 'monospace', align: 'center', lineSpacing: 6,
      }).setOrigin(0.5))
    } else {
      const entryH = 52
      const startY = 80
      const cols = 2
      encountered.forEach((id, i) => {
        const species = MONSTERS[id] ?? MONSTER_LIST.find(m => m.id === id)
        if (!species) return
        const col = i % cols
        const row = Math.floor(i / cols)
        const ex = width / 2 - 270 + col * 290 + 20
        const ey = startY + row * entryH + entryH / 2
        pa(this.add.text(ex, ey, species.emoji, { fontSize: '20px' }).setOrigin(0, 0.5))
        pa(this.add.text(ex + 32, ey - 10, species.name, { fontSize: '13px', color: '#d4f1d4', fontFamily: 'Georgia, serif' }).setOrigin(0, 0.5))
        pa(this.add.text(ex + 32, ey + 7, `${species.type}  ·  ${species.description.length > 42 ? species.description.slice(0, 42) + '…' : species.description}`, { fontSize: '8px', color: '#3a5a3a', fontFamily: 'monospace' }).setOrigin(0, 0.5))
      })
    }

    const cBg = pa(this.add.rectangle(width / 2, height - 36, 160, 32, 0x0a0e0a).setStrokeStyle(1, 0x2a3a2a).setInteractive()) as Phaser.GameObjects.Rectangle
    const cTxt = pa(this.add.text(width / 2, height - 36, '× Close', { fontSize: '12px', color: '#6a7a6a', fontFamily: 'monospace' }).setOrigin(0.5)) as Phaser.GameObjects.Text
    cBg.on('pointerover', () => { cBg.setFillStyle(0x1a2a1a); cTxt.setColor('#c8d4c8') })
    cBg.on('pointerout',  () => { cBg.setFillStyle(0x0a0e0a); cTxt.setColor('#6a7a6a') })
    cBg.on('pointerdown', () => panel.destroy())
  }

  private showTypeGuidePanel() {
    const { width, height } = this.scale
    const panel = this.add.container(0, 0).setDepth(20)
    const pa = (o: Phaser.GameObjects.GameObject) => { panel.add(o); return o }

    pa(this.add.rectangle(0, 0, width, height, 0x000000, 0.90).setOrigin(0).setInteractive())
    pa(this.add.rectangle(width / 2, height / 2, 560, height - 60, 0x060e06).setStrokeStyle(1, 0x2a5a2a))
    pa(this.add.text(width / 2, 34, 'TYPE GUIDE', { fontSize: '16px', color: '#c8a020', fontFamily: 'Georgia, serif', letterSpacing: 4 }).setOrigin(0.5))
    pa(this.add.text(width / 2, 56, 'The attacker type deals ×2 damage to the defender type shown', { fontSize: '9px', color: '#4a6a4a', fontFamily: 'monospace' }).setOrigin(0.5))
    pa(this.add.rectangle(width / 2, 68, 520, 1, 0x2a4a2a))

    const TYPE_COLOR: Record<string, number> = { Mammal: 0x795548, Plant: 0x388e3c, Insect: 0x8d8a1a, Reptile: 0x00695c, Fish: 0x0277bd }
    const chart = [
      { atk: 'Plant',   def: 'Mammal',  atkEmoji: '🌿', defEmoji: '🐺' },
      { atk: 'Mammal',  def: 'Reptile', atkEmoji: '🐺', defEmoji: '🐍' },
      { atk: 'Reptile', def: 'Fish',    atkEmoji: '🐍', defEmoji: '🦈' },
      { atk: 'Fish',    def: 'Insect',  atkEmoji: '🦈', defEmoji: '🦟' },
      { atk: 'Insect',  def: 'Plant',   atkEmoji: '🦟', defEmoji: '🌿' },
    ]

    const rowH = 58
    const baseY = 86
    chart.forEach((row, i) => {
      const y = baseY + i * rowH
      const lx = width / 2 - 230

      pa(this.add.rectangle(lx + 80, y + rowH / 2, 148, 44, 0x0a140a).setStrokeStyle(1, TYPE_COLOR[row.atk] ?? 0x2a4a2a))
      pa(this.add.text(lx + 80, y + rowH / 2 - 8, `${row.atkEmoji}  ${row.atk}`, { fontSize: '13px', color: '#d4f1d4', fontFamily: 'monospace' }).setOrigin(0.5))
      pa(this.add.text(lx + 80, y + rowH / 2 + 10, 'attacker', { fontSize: '8px', color: '#3a5a3a', fontFamily: 'monospace' }).setOrigin(0.5))

      pa(this.add.text(lx + 192, y + rowH / 2, '→', { fontSize: '22px', color: '#c8a020', fontFamily: 'monospace' }).setOrigin(0.5))

      pa(this.add.rectangle(lx + 308, y + rowH / 2, 148, 44, 0x140a0a).setStrokeStyle(1, 0x7a2020))
      pa(this.add.text(lx + 308, y + rowH / 2 - 8, `${row.defEmoji}  ${row.def}`, { fontSize: '13px', color: '#d4a090', fontFamily: 'monospace' }).setOrigin(0.5))
      pa(this.add.text(lx + 308, y + rowH / 2 + 10, '×2 damage taken', { fontSize: '8px', color: '#5a3a3a', fontFamily: 'monospace' }).setOrigin(0.5))

      pa(this.add.text(lx + 430, y + rowH / 2, '×2', { fontSize: '20px', color: '#ff9800', fontFamily: 'monospace' }).setOrigin(0.5))
    })

    pa(this.add.rectangle(width / 2, baseY + chart.length * rowH + 8, 520, 1, 0x1a3a1a))
    pa(this.add.text(width / 2, baseY + chart.length * rowH + 22, 'The reverse matchup deals ×0.5 damage.  All other matchups are neutral (×1).', { fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace', align: 'center', wordWrap: { width: 500 } }).setOrigin(0.5))

    const cBg = pa(this.add.rectangle(width / 2, height - 36, 160, 32, 0x0a0e0a).setStrokeStyle(1, 0x2a3a2a).setInteractive()) as Phaser.GameObjects.Rectangle
    const cTxt = pa(this.add.text(width / 2, height - 36, '× Close', { fontSize: '12px', color: '#6a7a6a', fontFamily: 'monospace' }).setOrigin(0.5)) as Phaser.GameObjects.Text
    cBg.on('pointerover', () => { cBg.setFillStyle(0x1a2a1a); cTxt.setColor('#c8d4c8') })
    cBg.on('pointerout',  () => { cBg.setFillStyle(0x0a0e0a); cTxt.setColor('#6a7a6a') })
    cBg.on('pointerdown', () => panel.destroy())
  }
}
