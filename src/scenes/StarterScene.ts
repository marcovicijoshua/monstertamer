import Phaser from 'phaser'
import { MONSTERS } from '../data/monsters'
import { MOVES } from '../data/moves'
import { createMonster } from '../utils/monster'
import { gameState } from '../gameState'
import { ensureMonsterTexture } from '../utils/sprites'

const TYPE_COLOR: Record<string, number> = {
  Mammal: 0x795548, Plant: 0x388e3c, Insect: 0x8d8a1a,
  Reptile: 0x00695c, Fish: 0x0277bd,
}

const STARTERS = ['wolf', 'flytrap', 'mantis']

export class StarterScene extends Phaser.Scene {
  constructor() { super('StarterScene') }

  create() {
    const { width, height } = this.scale
    this.add.rectangle(0, 0, width, height, 0x050f05).setOrigin(0)

    this.add.text(width / 2, 28, 'Choose your starter', {
      fontSize: '26px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
    }).setOrigin(0.5)

    this.add.text(width / 2, 60, 'This creature will journey with you into the wild.', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(0.5)

    // Card layout: 3 cards across, centered
    const cardW = 210
    const cardH = 330
    const gap = 28
    const totalW = STARTERS.length * cardW + (STARTERS.length - 1) * gap
    const startX = (width - totalW) / 2
    const cy = height / 2 + 30  // card vertical center

    STARTERS.forEach((id, i) => {
      const species = MONSTERS[id]
      const cx = startX + i * (cardW + gap) + cardW / 2

      // Card background
      const card = this.add.rectangle(cx, cy, cardW, cardH, 0x0d1f0d)
        .setStrokeStyle(1, 0x1a4a1a)
        .setInteractive()

      // Type accent bar at card top
      const top = cy - cardH / 2
      this.add.rectangle(cx, top + 3, cardW, 5, TYPE_COLOR[species.type] ?? 0x388e3c).setOrigin(0.5, 0)

      // Monster sprite
      const monKey = ensureMonsterTexture(this, species)
      const monImg = this.add.image(cx, top + 78, monKey).setDisplaySize(88, 88)
      // Gentle idle float on card
      this.tweens.add({ targets: monImg, y: top + 73, duration: 1800 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })

      // Name
      this.add.text(cx, top + 148, species.name, {
        fontSize: '17px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
      }).setOrigin(0.5)

      // Type badge
      this.add.rectangle(cx, top + 175, 80, 22, TYPE_COLOR[species.type] ?? 0x388e3c, 0.25)
      this.add.text(cx, top + 175, species.type.toUpperCase(), {
        fontSize: '10px', color: '#8fc88f', fontFamily: 'monospace', letterSpacing: 2,
      }).setOrigin(0.5)

      // Stat bars (HP, ATK, SPD — 3 bars)
      const statsY = top + 205
      const statDefs = [
        { label: 'HP',  val: species.baseHp,      max: 100 },
        { label: 'ATK', val: species.baseAttack,   max: 35 },
        { label: 'SPD', val: species.baseSpeed,    max: 35 },
      ]
      statDefs.forEach((s, si) => {
        const rowY = statsY + si * 20
        this.add.text(cx - 80, rowY, s.label, {
          fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
        }).setOrigin(0, 0.5)
        const barW = 110
        const barX = cx + 5
        const fill = Math.min(1, s.val / s.max)
        this.add.rectangle(barX, rowY, barW, 7, 0x1a3a1a).setOrigin(0.5, 0.5)
        if (fill > 0) {
          this.add.rectangle(barX - barW / 2 + (fill * barW) / 2, rowY, fill * barW, 7, 0x3a7a3a).setOrigin(0.5, 0.5)
        }
      })

      // Moves
      const movesY = top + 274
      this.add.text(cx, movesY, 'Moves', {
        fontSize: '9px', color: '#2a4a2a', fontFamily: 'monospace', letterSpacing: 2,
      }).setOrigin(0.5)
      const moveNames = species.moveIds.map(mid => MOVES[mid]?.name ?? mid).join('  ·  ')
      this.add.text(cx, movesY + 14, moveNames, {
        fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
        wordWrap: { width: cardW - 20 }, align: 'center',
      }).setOrigin(0.5, 0)

      // Hover / select
      card.on('pointerover', () => card.setStrokeStyle(2, 0x4caf50))
      card.on('pointerout',  () => card.setStrokeStyle(1, 0x1a4a1a))
      card.on('pointerdown', () => {
        gameState.party = [createMonster(species, 1)]
        this.scene.start('OverworldScene')
      })
    })

    // Back
    const back = this.add.text(40, height - 36, '← Back', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setInteractive()
    back.on('pointerover', () => back.setColor('#8fc88f'))
    back.on('pointerout',  () => back.setColor('#527a52'))
    back.on('pointerdown', () => this.scene.start('CharacterScene'))
  }
}
