import Phaser from 'phaser'
import { gameState } from '../gameState'
import { MONSTER_LIST } from '../data/monsters'
import { wildLevel } from '../utils/battle'
import { audio } from '../audio/GameAudio'
import type { BattleData } from '../types'

const FIELD_NOTES = [
  'New territory — proceed with caution.',
  'First contact made. More await in the wild.',
  'The creatures respond to companionship.',
  'Your team grows stronger with each encounter.',
  'The wild yields to those who persist.',
  'A full party. The wilderness is yours to explore.',
]

interface ExploreInit { result?: 'win' | 'loss' | 'ran' | 'caught'; caughtName?: string }

export class ExploreScene extends Phaser.Scene {
  constructor() { super('ExploreScene') }

  init(data: ExploreInit) {
    if (data?.result) {
      this.time.delayedCall(100, () => this.showResult(data))
    }
  }

  create() {
    audio.play('explore')

    const { width, height } = this.scale
    this.add.rectangle(0, 0, width, height, 0x050f05).setOrigin(0)

    // Header
    this.add.text(30, 30, 'WILDS', {
      fontSize: '22px', color: '#d4f1d4', fontFamily: 'Georgia, serif', letterSpacing: 8,
    })

    this.add.text(30, 58, `Party  ${gameState.party.length}/6`, {
      fontSize: '11px', color: '#527a52', fontFamily: 'monospace', letterSpacing: 2,
    })

    // Field journal stats
    const noteIdx = Math.min(gameState.caughtTotal, FIELD_NOTES.length - 1)
    this.add.text(width - 30, 30, `Encountered: ${gameState.encountersTotal}  Caught: ${gameState.caughtTotal}`, {
      fontSize: '10px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(1, 0)

    this.add.text(width - 30, 48, `"${FIELD_NOTES[noteIdx]}"`, {
      fontSize: '10px', color: '#2a4a2a', fontFamily: 'monospace', fontStyle: 'italic',
    }).setOrigin(1, 0)

    // Party list
    this.drawParty()

    // Action buttons
    this.makeVentureButton(width / 2, height - 110)
    this.makeRestButton(width / 2, height - 60)
  }

  private drawParty() {
    const { width } = this.scale
    const startY = 100
    const rowH = 62

    gameState.party.forEach((m, i) => {
      const y = startY + i * rowH
      const isActive = i === 0

      // Row bg
      this.add.rectangle(width / 2, y + rowH / 2 - 4, width - 60, rowH - 8, isActive ? 0x0d2a0d : 0x0a1a0a)
        .setStrokeStyle(1, isActive ? 0x2a5a2a : 0x152415)

      // Emoji
      this.add.text(60, y + rowH / 2 - 4, m.species.emoji, { fontSize: '28px' }).setOrigin(0.5)

      // Name + level
      this.add.text(90, y + 8, `${m.species.name}`, {
        fontSize: '14px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
      })
      this.add.text(90, y + 26, `Lv.${m.level}  ${m.species.type}`, {
        fontSize: '10px', color: '#527a52', fontFamily: 'monospace',
      })

      // HP bar
      const barW = 180
      const barX = width - 230
      const hpFrac = Math.max(0, m.currentHp / m.maxHp)
      const barColor = hpFrac > 0.5 ? 0x4caf50 : hpFrac > 0.25 ? 0xffb300 : 0xf44336
      this.add.rectangle(barX, y + 20, barW, 8, 0x152415)
      if (hpFrac > 0) this.add.rectangle(barX - barW / 2 + (hpFrac * barW) / 2, y + 20, hpFrac * barW, 8, barColor)
      this.add.text(barX, y + 32, `${m.currentHp}/${m.maxHp}`, {
        fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
      }).setOrigin(0.5)

      // Status
      if (m.status === 'poisoned') {
        this.add.text(barX + barW / 2 + 10, y + 18, 'PSN', {
          fontSize: '9px', color: '#ce93d8', fontFamily: 'monospace',
        })
      }

      // Active badge
      if (isActive) {
        this.add.text(width - 42, y + rowH / 2 - 4, 'ACTIVE', {
          fontSize: '9px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 1,
        }).setOrigin(1, 0.5)
      }
    })
  }

  private makeVentureButton(x: number, y: number) {
    const btn = this.add.rectangle(x, y, 260, 42, 0x1a3a1a).setInteractive()
      .setStrokeStyle(1, 0x2a6a2a)
    const lbl = this.add.text(x, y, 'Venture into the Wild', {
      fontSize: '15px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5)

    btn.on('pointerover', () => { btn.setFillStyle(0x2a5a2a); lbl.setColor('#d4f1d4') })
    btn.on('pointerout',  () => { btn.setFillStyle(0x1a3a1a); lbl.setColor('#8fc88f') })
    btn.on('pointerdown', () => this.startEncounter())
  }

  private makeRestButton(x: number, y: number) {
    const btn = this.add.rectangle(x, y, 180, 30, 0x0a1a0a).setInteractive()
      .setStrokeStyle(1, 0x1a3a1a)
    const lbl = this.add.text(x, y, 'Rest  (restore HP)', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(0.5)

    btn.on('pointerover', () => { btn.setFillStyle(0x0d2a0d); lbl.setColor('#8fc88f') })
    btn.on('pointerout',  () => { btn.setFillStyle(0x0a1a0a); lbl.setColor('#527a52') })
    btn.on('pointerdown', () => {
      gameState.party.forEach(m => {
        m.currentHp = m.maxHp
        m.status = 'none'
        m.attackMult = 1
        m.defenseMult = 1
      })
      this.scene.restart()
    })
  }

  private startEncounter() {
    const maxLevel = Math.max(...gameState.party.map(m => m.level))
    const wild = MONSTER_LIST[Math.floor(Math.random() * MONSTER_LIST.length)]
    const level = wildLevel(maxLevel)
    audio.play('battle')
    const data: BattleData = { wildSpeciesId: wild.id, wildLevel: level }
    this.scene.start('BattleScene', data)
  }

  private showResult(data: ExploreInit) {
    const { width } = this.scale
    let msg = ''
    if (data.result === 'win')    msg = 'Victory!'
    if (data.result === 'loss')   msg = 'Your party was defeated. You rested and recovered.'
    if (data.result === 'ran')    msg = 'Got away safely.'
    if (data.result === 'caught') msg = `${data.caughtName ?? 'Monster'} was caught!`

    const banner = this.add.rectangle(width / 2, 22, width, 36, 0x0d2a0d).setAlpha(0.95)
    const txt = this.add.text(width / 2, 22, msg, {
      fontSize: '13px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5).setAlpha(0)

    this.tweens.add({ targets: [banner, txt], alpha: 1, duration: 300 })
    this.time.delayedCall(2500, () => {
      this.tweens.add({ targets: [banner, txt], alpha: 0, duration: 400 })
    })
  }
}
