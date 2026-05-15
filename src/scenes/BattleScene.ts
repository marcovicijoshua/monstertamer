import Phaser from 'phaser'
import { gameState } from '../gameState'
import { MONSTERS } from '../data/monsters'
import { MOVES } from '../data/moves'
import { createMonster } from '../utils/monster'
import { calcDamage, effectivenessText, poisonDamage, typeMultiplier, xpForLevel } from '../utils/battle'
import { audio } from '../audio/GameAudio'
import { ensureMonsterTexture } from '../utils/sprites'
import type { Monster, Move, BattleData } from '../types'

const TYPE_BG: Record<string, number> = {
  Mammal: 0x1a1208, Plant: 0x081a08, Insect: 0x1a1808,
  Reptile: 0x081408, Fish: 0x080e18,
}
const TYPE_COLOR: Record<string, number> = {
  Mammal: 0x795548, Plant: 0x388e3c, Insect: 0x8d8a1a,
  Reptile: 0x00695c, Fish: 0x0277bd,
}

// Track fun-fact rotation per species across battles
const funFactIndex = new Map<string, number>()

type BattleState = 'player-action' | 'player-move' | 'resolving' | 'over'

export class BattleScene extends Phaser.Scene {
  private playerMon!: Monster
  private enemyMon!: Monster
  private state: BattleState = 'player-action'
  private battleFrom: 'explore' | 'overworld' = 'explore'
  private isBoss = false
  private isTrainer = false
  private trainerName = ''
  private trainerId = ''

  // UI refs
  private playerNameText!: Phaser.GameObjects.Text
  private playerTypeText!: Phaser.GameObjects.Text
  private enemyHpBar!: Phaser.GameObjects.Rectangle
  private enemyHpText!: Phaser.GameObjects.Text
  private enemySprite!: Phaser.GameObjects.Image
  private playerHpBar!: Phaser.GameObjects.Rectangle
  private playerHpText!: Phaser.GameObjects.Text
  private playerSprite!: Phaser.GameObjects.Image
  private logText!: Phaser.GameObjects.Text
  private menuContainer!: Phaser.GameObjects.Container
  private xpBar!: Phaser.GameObjects.Rectangle

  constructor() { super('BattleScene') }

  init(data: BattleData) {
    this.state = 'player-action'
    this.battleFrom = data.from ?? 'explore'
    this.isBoss = data.isBoss ?? false
    this.isTrainer = data.isTrainer ?? false
    this.trainerName = data.trainerName ?? ''
    this.trainerId = data.trainerId ?? ''
    const species = MONSTERS[data.wildSpeciesId]
    if (!gameState.encounteredSpecies.includes(data.wildSpeciesId)) {
      gameState.encounteredSpecies.push(data.wildSpeciesId)
    }
    this.enemyMon = createMonster(species, data.wildLevel)
    this.playerMon = gameState.party[0]
    // Reset per-battle state
    this.playerMon.ultimateReady = true
    this.playerMon.attackMult = 1
    this.playerMon.defenseMult = 1
    this.playerMon.status = 'none'
  }

  create() {
    const { width, height } = this.scale
    const bgColor = TYPE_BG[this.enemyMon.species.type] ?? 0x0a0f0a

    this.add.rectangle(0, 0, width, height * 0.58, bgColor).setOrigin(0)
    this.add.rectangle(0, height * 0.58, width, height * 0.42, 0x070d07).setOrigin(0)
    this.add.rectangle(0, height * 0.58, width, 1, 0x1a4a1a).setOrigin(0)

    this.buildEnemyUI()
    this.buildPlayerUI()
    this.buildLog()
    this.buildMenu()

    // Intro log with fun fact
    const funFact = this.getNextFunFact(this.enemyMon.species.id, this.enemyMon.species.funFacts)
    const intro = this.isBoss
      ? `⚠ ${this.enemyMon.species.name} appeared! (Lv.${this.enemyMon.level})`
      : this.isTrainer
      ? `Trainer ${this.trainerName} sends out ${this.enemyMon.species.name}! (Lv.${this.enemyMon.level})`
      : `A wild ${this.enemyMon.species.name} appeared! (Lv.${this.enemyMon.level})`

    this.showLog(intro)
    if (funFact) {
      this.time.delayedCall(1200, () => {
        if (this.state !== 'over') this.appendLog(`\n📖 ${funFact}`)
      })
    }

    this.time.delayedCall(funFact ? 2800 : 800, () => {
      if (this.state !== 'over') this.showActionMenu()
    })
  }

  private getNextFunFact(speciesId: string, facts?: string[]): string | null {
    if (!facts || facts.length === 0) return null
    const idx = funFactIndex.get(speciesId) ?? 0
    funFactIndex.set(speciesId, (idx + 1) % facts.length)
    return facts[idx]
  }

  // ── UI builders ──────────────────────────────────────────────────────────────

  private buildEnemyUI() {
    const { width } = this.scale
    const monKey = ensureMonsterTexture(this, this.enemyMon.species)
    const typeColor = TYPE_COLOR[this.enemyMon.species.type] ?? 0x388e3c

    this.add.rectangle(175, 70, 310, 80, 0x050f05, 0.8).setStrokeStyle(1, 0x1a3a1a)
    this.add.text(30, 36, `${this.enemyMon.species.name}`, {
      fontSize: '17px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
    })
    this.add.text(30, 58, `Lv.${this.enemyMon.level}  ${this.enemyMon.species.type}`, {
      fontSize: '10px', color: '#527a52', fontFamily: 'monospace',
    })
    if (this.isBoss) {
      this.add.rectangle(210, 50, 66, 20, 0x5a0000)
      this.add.text(210, 50, '⚠ BOSS', { fontSize: '9px', color: '#ff7777', fontFamily: 'monospace' }).setOrigin(0.5)
    } else if (this.isTrainer) {
      this.add.rectangle(220, 50, 110, 20, 0x0a2a4a)
      this.add.text(220, 50, `⚔ ${this.trainerName}`, { fontSize: '9px', color: '#7ab4f0', fontFamily: 'monospace' }).setOrigin(0.5)
    }

    const barW = 240
    this.add.rectangle(30, 82, barW, 10, 0x152415).setOrigin(0)
    this.enemyHpBar = this.add.rectangle(30, 82, barW, 10, 0x4caf50).setOrigin(0)
    this.enemyHpText = this.add.text(30 + barW + 6, 79, this.hpString(this.enemyMon), {
      fontSize: '10px', color: '#527a52', fontFamily: 'monospace',
    })

    // Type-color aura glow disc behind sprite
    const aura = this.add.circle(width - 120, 100, 58, typeColor, 0.12)
    this.tweens.add({ targets: aura, scaleX: 1.12, scaleY: 1.12, alpha: 0.06, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })

    this.enemySprite = this.add.image(width - 120, 100, monKey).setDisplaySize(90, 90)
    // Idle float
    this.tweens.add({ targets: this.enemySprite, y: 93, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  private buildPlayerUI() {
    const { width, height } = this.scale
    const panelTop = height * 0.58
    const monKey = ensureMonsterTexture(this, this.playerMon.species)
    const typeColor = TYPE_COLOR[this.playerMon.species.type] ?? 0x388e3c

    // Aura
    const aura = this.add.circle(160, panelTop - 80, 52, typeColor, 0.10)
    this.tweens.add({ targets: aura, scaleX: 1.1, scaleY: 1.1, alpha: 0.05, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 400 })

    this.playerSprite = this.add.image(160, panelTop - 80, monKey).setDisplaySize(90, 90)
    // Idle float (slower, offset phase from enemy)
    this.tweens.add({ targets: this.playerSprite, y: panelTop - 87, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 600 })

    const bx = width - 175
    this.add.rectangle(bx, panelTop - 55, 300, 80, 0x050f05, 0.8).setStrokeStyle(1, 0x1a3a1a)
    this.playerNameText = this.add.text(bx - 138, panelTop - 88, `${this.playerMon.species.name}`, {
      fontSize: '17px', color: '#d4f1d4', fontFamily: 'Georgia, serif',
    })
    this.playerTypeText = this.add.text(bx - 138, panelTop - 68, `Lv.${this.playerMon.level}  ${this.playerMon.species.type}`, {
      fontSize: '10px', color: '#527a52', fontFamily: 'monospace',
    })

    const barW = 240
    const barX = bx - 138
    this.add.rectangle(barX, panelTop - 44, barW, 10, 0x152415).setOrigin(0)
    this.playerHpBar = this.add.rectangle(barX, panelTop - 44, barW, 10, 0x4caf50).setOrigin(0)
    this.playerHpText = this.add.text(barX + barW + 6, panelTop - 47, this.hpString(this.playerMon), {
      fontSize: '10px', color: '#527a52', fontFamily: 'monospace',
    })

    // XP bar
    this.add.rectangle(barX, panelTop - 30, barW, 4, 0x0a150a).setOrigin(0)
    this.xpBar = this.add.rectangle(barX, panelTop - 30, 0, 4, 0x4a8aff).setOrigin(0)
    this.updateXpBar()
  }

  private buildLog() {
    const { width, height } = this.scale
    const logY = height * 0.58 + 10
    this.logText = this.add.text(20, logY, '', {
      fontSize: '13px', color: '#8fc88f', fontFamily: 'monospace',
      wordWrap: { width: width - 40 },
    })
  }

  private buildMenu() {
    this.menuContainer = this.add.container(0, 0)
  }

  private updatePlayerLabels() {
    this.playerNameText?.setText(this.playerMon.species.name)
    this.playerTypeText?.setText(`Lv.${this.playerMon.level}  ${this.playerMon.species.type}`)
  }

  // ── Menus ─────────────────────────────────────────────────────────────────────

  private clearMenu() { this.menuContainer.removeAll(true) }

  private showActionMenu() {
    if (this.state === 'over') return
    this.state = 'player-action'
    this.clearMenu()
    const { height } = this.scale
    const menuY = height * 0.58 + 80

    const hasSwap = gameState.party.filter(m => m !== this.playerMon && m.currentHp > 0).length > 0
    type Btn = { label: string; bx: number; cb: () => void }
    const buttons: Btn[] = this.isBoss
      ? [
          { label: 'Fight', bx: 160, cb: () => this.showMoveMenu() },
          ...(hasSwap ? [{ label: 'Swap', bx: 390, cb: () => this.showSwapMenu() }] : []),
          { label: 'Run',   bx: hasSwap ? 620 : 440, cb: () => this.attemptRun() },
        ]
      : [
          { label: 'Fight', bx: 90,  cb: () => this.showMoveMenu() },
          { label: 'Items', bx: 280, cb: () => this.showItemMenu() },
          ...(hasSwap ? [{ label: 'Swap', bx: 470, cb: () => this.showSwapMenu() }] : []),
          { label: 'Run',   bx: hasSwap ? 660 : 470, cb: () => this.attemptRun() },
        ]

    buttons.forEach(a => {
      const bg = this.add.rectangle(a.bx, menuY, 180, 44, 0x0d2a0d)
        .setStrokeStyle(1, 0x1a5a1a).setInteractive()
      const lbl = this.add.text(a.bx, menuY, a.label, {
        fontSize: '15px', color: '#8fc88f', fontFamily: 'monospace',
      }).setOrigin(0.5)
      bg.on('pointerover', () => { bg.setFillStyle(0x1a4a1a); lbl.setColor('#d4f1d4') })
      bg.on('pointerout',  () => { bg.setFillStyle(0x0d2a0d); lbl.setColor('#8fc88f') })
      bg.on('pointerdown', () => { if (this.state === 'player-action') { this.state = 'resolving'; a.cb() } })
      this.menuContainer.add([bg, lbl])
    })
  }

  private showMoveMenu() {
    this.state = 'player-move'
    this.clearMenu()
    const { height, width } = this.scale
    const menuY = height * 0.58 + 80

    const moves = this.playerMon.learnedMoveIds.map(id => MOVES[id]).filter(Boolean)

    moves.forEach((mv, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const bx = 120 + col * 280
      const by = menuY + row * 56

      const isUlt = mv.isUltimate === true
      const ultReady = isUlt && this.playerMon.ultimateReady
      const unavailable = isUlt && !this.playerMon.ultimateReady

      const strokeCol = isUlt
        ? (ultReady ? 0xffd700 : 0x4a3a00)
        : (TYPE_COLOR[mv.type] ?? 0x1a5a1a)
      const fillCol  = isUlt ? (ultReady ? 0x1a1500 : 0x0d0d0d) : 0x0d2a0d
      const lblColor = unavailable ? '#4a4a3a' : (isUlt ? '#ffd700' : '#d4f1d4')

      const bg = this.add.rectangle(bx, by, 240, 44, fillCol)
        .setStrokeStyle(1, strokeCol).setInteractive()
      const lbl = this.add.text(bx, by - 6, mv.name, {
        fontSize: '13px', color: lblColor, fontFamily: 'monospace',
      }).setOrigin(0.5)
      const sub = this.add.text(bx, by + 10, mv.power > 0 ? `PWR ${mv.power}  ${mv.type}` : `${mv.type}  (status)`, {
        fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
      }).setOrigin(0.5)

      if (!unavailable) {
        bg.on('pointerover', () => { bg.setFillStyle(isUlt ? 0x2a2000 : 0x1a4a1a); lbl.setColor('#ffffff') })
        bg.on('pointerout',  () => { bg.setFillStyle(fillCol); lbl.setColor(lblColor) })
        bg.on('pointerdown', () => { if (this.state === 'player-move') this.playerUseMove(mv) })
      }

      this.menuContainer.add([bg, lbl, sub])
    })

    const back = this.add.text(width - 30, height - 30, '← Back', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(1, 1).setInteractive()
    back.on('pointerover', () => back.setColor('#8fc88f'))
    back.on('pointerout',  () => back.setColor('#527a52'))
    back.on('pointerdown', () => { if (this.state === 'player-move') this.showActionMenu() })
    this.menuContainer.add(back)
  }

  private showSwapMenu() {
    this.state = 'player-action'
    this.clearMenu()
    const { width, height } = this.scale
    const panelBase = height * 0.58

    this.menuContainer.add(this.add.text(width / 2, panelBase + 28, 'SWAP — choose a monster:', {
      fontSize: '11px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(0.5))

    const bench = gameState.party.filter(m => m !== this.playerMon && m.currentHp > 0)
    bench.forEach((mon, i) => {
      const bx = 120 + i * 200
      const by = panelBase + 88
      const monKey = ensureMonsterTexture(this, mon.species)

      const bg = this.add.rectangle(bx, by, 180, 60, 0x0d1a0d).setStrokeStyle(1, 0x2a5a2a).setInteractive()
      const img = this.add.image(bx - 54, by, monKey).setDisplaySize(44, 44)
      const nameT = this.add.text(bx + 4, by - 12, mon.species.name, {
        fontSize: '11px', color: '#d4f1d4', fontFamily: 'monospace',
      }).setOrigin(0, 0.5)
      const hpT = this.add.text(bx + 4, by + 8, `HP ${mon.currentHp}/${mon.maxHp}  Lv.${mon.level}`, {
        fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
      }).setOrigin(0, 0.5)

      bg.on('pointerover', () => { bg.setFillStyle(0x1a3a1a) })
      bg.on('pointerout',  () => { bg.setFillStyle(0x0d1a0d) })
      bg.on('pointerdown', () => {
        if (this.state !== 'player-action') return
        this.state = 'resolving'
        // Swap: move mon to front of party, put current player mon back
        const idx = gameState.party.indexOf(mon)
        if (idx !== -1) {
          gameState.party.splice(idx, 1)
          gameState.party.unshift(mon)
        }
        const prevMon = this.playerMon
        this.playerMon = mon
        this.playerMon.ultimateReady = true
        this.playerSprite.setTexture(ensureMonsterTexture(this, this.playerMon.species))
        this.updateHpBar(this.playerMon, true)
        this.updateXpBar()
        this.updatePlayerLabels()
        this.showLog(`Go, ${mon.species.name}! (swapped from ${prevMon.species.name})`)
        this.time.delayedCall(800, () => this.showActionMenu())
      })

      this.menuContainer.add([bg, img, nameT, hpT])
    })

    const back = this.add.text(width - 30, height - 30, '← Back', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(1, 1).setInteractive()
    back.on('pointerover', () => back.setColor('#8fc88f'))
    back.on('pointerout',  () => back.setColor('#527a52'))
    back.on('pointerdown', () => { if (this.state === 'player-action') this.showActionMenu() })
    this.menuContainer.add(back)
  }

  private showItemMenu() {
    this.state = 'player-action'
    this.clearMenu()
    const { width, height } = this.scale
    const inv = gameState.inventory

    const makeBtn = (label: string, sub: string, bx: number, by: number, count: number, cb: () => void) => {
      const enabled = count > 0
      const bg = this.add.rectangle(bx, by, 195, 46, enabled ? 0x0d2a0d : 0x111111)
        .setStrokeStyle(1, enabled ? 0x2a6a2a : 0x222222).setInteractive()
      const lbl = this.add.text(bx, by - 8, `${label}  ×${count}`, {
        fontSize: '12px', color: enabled ? '#8fc88f' : '#444', fontFamily: 'monospace',
      }).setOrigin(0.5)
      const sl = this.add.text(bx, by + 9, sub, {
        fontSize: '9px', color: enabled ? '#527a52' : '#333', fontFamily: 'monospace',
      }).setOrigin(0.5)
      if (enabled) {
        bg.on('pointerover', () => { bg.setFillStyle(0x1a4a1a); lbl.setColor('#d4f1d4') })
        bg.on('pointerout',  () => { bg.setFillStyle(0x0d2a0d); lbl.setColor('#8fc88f') })
        bg.on('pointerdown', () => { if (this.state === 'player-action') { this.state = 'resolving'; cb() } })
      }
      this.menuContainer.add([bg, lbl, sl])
    }

    const panelBase = height * 0.58

    if (!this.isTrainer) {
      const catchY = panelBase + 62
      const monType = this.enemyMon.species.type
      const netValid   = ['Fish', 'Plant', 'Insect'].includes(monType as string)
      const treatValid = ['Mammal', 'Reptile'].includes(monType as string)
      makeBtn('Net',   'Fish · Plants · Insects', 195, catchY, inv.nets,
        () => this.attemptCatchWithItem('net', netValid))
      makeBtn('Treat', 'Mammals · Reptiles',       585, catchY, inv.treats,
        () => this.attemptCatchWithItem('treat', treatValid))
      if (this.enemyMon.currentHp / this.enemyMon.maxHp > 0.5) {
        this.menuContainer.add(this.add.text(width / 2, catchY + 34, 'Weaken first for better catch odds', {
          fontSize: '9px', color: '#2a4a2a', fontFamily: 'monospace',
        }).setOrigin(0.5))
      }
    }

    const battleY = this.isTrainer ? panelBase + 100 : panelBase + 138
    makeBtn('Potion',     '+60 HP',        155, battleY, inv.potions,    () => this.useBattleItem('potion'))
    makeBtn('Atk Boost',  'Attack ×1.5',   400, battleY, inv.atkBoosts,  () => this.useBattleItem('atkBoost'))
    makeBtn('Def Shield', 'Defense ×1.5',  645, battleY, inv.defShields, () => this.useBattleItem('defShield'))

    const totalItems = inv.nets + inv.treats + inv.potions + inv.atkBoosts + inv.defShields
    if (totalItems === 0) {
      this.menuContainer.add(this.add.text(width / 2, panelBase + 90, 'No items — visit the Shop in the Outpost.', {
        fontSize: '11px', color: '#6a5a2a', fontFamily: 'monospace',
      }).setOrigin(0.5))
    }

    const back = this.add.text(width - 30, height - 30, '← Back', {
      fontSize: '12px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(1, 1).setInteractive()
    back.on('pointerover', () => back.setColor('#8fc88f'))
    back.on('pointerout',  () => back.setColor('#527a52'))
    back.on('pointerdown', () => { if (this.state === 'player-action') this.showActionMenu() })
    this.menuContainer.add(back)
  }

  private useBattleItem(type: 'potion' | 'atkBoost' | 'defShield') {
    const inv = gameState.inventory
    this.clearMenu()
    if (type === 'potion') {
      const healed = Math.min(60, this.playerMon.maxHp - this.playerMon.currentHp)
      if (healed <= 0) {
        this.state = 'player-action'
        this.showLog(`${this.playerMon.species.name} is already at full HP!`)
        this.time.delayedCall(900, () => { if (this.state === 'player-action') this.showItemMenu() })
        return
      }
      inv.potions--
      this.playerMon.currentHp += healed
      this.updateHpBar(this.playerMon, true)
      this.showLog(`Used Potion! ${this.playerMon.species.name} recovered ${healed} HP!`)
    } else if (type === 'atkBoost') {
      inv.atkBoosts--
      this.playerMon.attackMult = Math.min(3, this.playerMon.attackMult * 1.5)
      this.showLog(`Atk Boost! ${this.playerMon.species.name}'s attack rose!`)
    } else {
      inv.defShields--
      this.playerMon.defenseMult = Math.min(3, this.playerMon.defenseMult * 1.5)
      this.showLog(`Def Shield! ${this.playerMon.species.name}'s defense rose!`)
    }
    this.time.delayedCall(900, () => {
      this.enemyTurn().then(() => {
        if (this.state !== 'over') {
          this.applyEndOfTurnEffects().then(() => {
            if (this.state !== 'over') this.showActionMenu()
          })
        }
      })
    })
  }

  private attemptCatchWithItem(itemType: 'net' | 'treat', validType: boolean) {
    const inv = gameState.inventory
    if (!validType) {
      const wrong = itemType === 'net' ? 'Net' : 'Treat'
      const right  = itemType === 'net' ? 'Treat' : 'Net'
      this.showLog(`A ${wrong} won't work on a ${this.enemyMon.species.type}. Try a ${right}!`)
      this.state = 'player-action'
      this.time.delayedCall(1400, () => { if (this.state === 'player-action') this.showItemMenu() })
      return
    }
    if (gameState.party.length >= 6) {
      this.showLog('Your party is full!')
      this.state = 'player-action'
      this.time.delayedCall(1200, () => { if (this.state === 'player-action') this.showActionMenu() })
      return
    }
    if (itemType === 'net') inv.nets--; else inv.treats--

    const hpFrac  = this.enemyMon.currentHp / this.enemyMon.maxHp
    const catchProb = Math.max(0, this.enemyMon.species.catchRate * (1 - hpFrac * 1.5))
    const caught  = Math.random() < catchProb

    this.showLog(itemType === 'net' ? 'You cast a net...' : 'You offer a treat...')
    this.time.delayedCall(800, () => {
      if (caught) {
        const newMon = createMonster(this.enemyMon.species, this.enemyMon.level)
        newMon.currentHp = this.enemyMon.currentHp
        gameState.party.push(newMon)
        audio.playCatch()
        this.showLog(`${this.enemyMon.species.name} was caught!`)
        this.time.delayedCall(1000, () => this.endBattle('caught'))
      } else {
        this.showLog("It broke free!")
        this.time.delayedCall(800, () => {
          this.enemyTurn().then(() => {
            if (this.state !== 'over') {
              this.applyEndOfTurnEffects().then(() => {
                if (this.state !== 'over') this.showActionMenu()
              })
            }
          })
        })
      }
    })
  }

  // ── Battle logic ─────────────────────────────────────────────────────────────

  private async playerUseMove(move: Move) {
    this.state = 'resolving'
    this.clearMenu()
    const faster = this.playerMon.speed >= this.enemyMon.speed
    if (faster) {
      const cont = await this.executeMove(this.playerMon, this.enemyMon, move, true)
      if (!cont) return
      if (this.enemyMon.currentHp > 0) await this.enemyTurn()
    } else {
      const cont = await this.enemyTurn()
      if (!cont) return
      if (this.playerMon.currentHp > 0) await this.executeMove(this.playerMon, this.enemyMon, move, true)
    }
    const s = this.state as BattleState
    if (s !== 'over') {
      await this.applyEndOfTurnEffects()
      if ((this.state as BattleState) !== 'over') this.showActionMenu()
    }
  }

  private async enemyTurn(): Promise<boolean> {
    const moveIds = this.enemyMon.species.moveIds
    const bestId = moveIds.reduce((best, id) => {
      const m = MOVES[id]; const bm = MOVES[best]
      if (!m || !bm) return best
      return typeMultiplier(m.type, this.playerMon.species.type) * m.power >
             typeMultiplier(bm.type, this.playerMon.species.type) * bm.power ? id : best
    }, moveIds[0])
    const useId = Math.random() < 0.7 ? bestId : moveIds[Math.floor(Math.random() * moveIds.length)]
    const move = MOVES[useId]
    if (!move) return true
    return this.executeMove(this.enemyMon, this.playerMon, move, false)
  }

  private async executeMove(attacker: Monster, defender: Monster, move: Move, isPlayer: boolean): Promise<boolean> {
    const wildTag = (n: string, isEnemy: boolean) =>
      isEnemy && !this.isBoss && !this.isTrainer ? `Wild ${n}` : n
    const attackerName = wildTag(attacker.species.name, !isPlayer)
    const defenderName = wildTag(defender.species.name,  isPlayer)

    this.showLog(`${attackerName} used ${move.name}!`)
    await this.animateAttack(isPlayer)

    // ── Ultimate special effects ────────────────────────────────────────────
    if (move.isUltimate && isPlayer) this.playerMon.ultimateReady = false

    if (move.effect === 'ultimate-mammal') {
      attacker.attackMult = Math.min(3, attacker.attackMult * 2.5)
      this.appendLog(`\n${attackerName} enters a Wild Fury! ATK ×2.5!`)
      audio.playHit()
      await this.pause(900)
      return true
    }
    if (move.effect === 'ultimate-reptile') {
      attacker.defenseMult = Math.min(3, attacker.defenseMult * 3)
      this.appendLog(`\n${attackerName} hardens their Stone Scales! DEF ×3!`)
      audio.playHit()
      await this.pause(900)
      return true
    }
    if (move.effect === 'ultimate-insect') {
      // 4-hit swarm
      let total = 0
      for (let hit = 0; hit < 4; hit++) {
        const hitDmg = calcDamage(attacker, defender, move, isPlayer)
        defender.currentHp = Math.max(0, defender.currentHp - hitDmg)
        total += hitDmg
        this.updateHpBar(isPlayer ? this.enemyMon : this.playerMon, !isPlayer)
        audio.playHit()
        await this.pause(120)
      }
      this.appendLog(`\nSwarm Strike hit 4 times! ${total} total damage!`)
      if (defender.currentHp <= 0) return this.handleFaint(!isPlayer)
      return true
    }

    // ── Normal damage ───────────────────────────────────────────────────────
    if (move.power > 0) {
      const dmg = calcDamage(attacker, defender, move, isPlayer)
      defender.currentHp = Math.max(0, defender.currentHp - dmg)
      this.updateHpBar(isPlayer ? this.enemyMon : this.playerMon, !isPlayer)
      audio.playHit()
      await this.showDamageNumber(dmg, !isPlayer)

      const effText = effectivenessText(move.type, defender.species.type)
      if (effText) { await this.pause(200); this.appendLog('\n' + effText); await this.pause(600) }

      if (move.effect === 'heal') {
        const healed = Math.floor(dmg * 0.3)
        attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + healed)
        this.updateHpBar(attacker, isPlayer)
        this.appendLog(`\n${attackerName} recovered ${healed} HP!`)
        await this.pause(500)
      }

      // Poison (including ultimate-plant which forces it)
      const poisonTrigger = move.effect === 'ultimate-plant'
        ? true
        : (move.effect === 'poison' && defender.status === 'none' && Math.random() < move.effectChance)
      if (poisonTrigger && defender.status === 'none') {
        defender.status = 'poisoned'
        audio.playPoison()
        this.appendLog(`\n${defenderName} was poisoned!`)
        await this.pause(500)
      }
    } else {
      // Status moves
      if (move.effect === 'raise-attack') {
        attacker.attackMult = Math.min(3, attacker.attackMult * 1.5)
        this.appendLog(`\n${attackerName}'s attack rose!`); await this.pause(600)
      } else if (move.effect === 'raise-defense') {
        attacker.defenseMult = Math.min(3, attacker.defenseMult * 1.5)
        this.appendLog(`\n${attackerName}'s defense rose!`); await this.pause(600)
      } else if (move.effect === 'lower-attack') {
        defender.attackMult = Math.max(0.25, defender.attackMult * 0.67)
        this.appendLog(`\n${defenderName}'s attack fell!`); await this.pause(600)
      }
    }

    if (defender.currentHp <= 0) return this.handleFaint(!isPlayer)
    return true
  }

  private async applyEndOfTurnEffects(): Promise<void> {
    for (const [mon, isPlayer] of [[this.playerMon, true], [this.enemyMon, false]] as [Monster, boolean][]) {
      if (mon.status === 'poisoned' && mon.currentHp > 0) {
        const dmg = poisonDamage(mon)
        mon.currentHp = Math.max(0, mon.currentHp - dmg)
        this.updateHpBar(mon, isPlayer)
        const name = isPlayer || this.isBoss || this.isTrainer ? mon.species.name : `Wild ${mon.species.name}`
        this.showLog(`${name} was hurt by poison! (${dmg})`)
        await this.pause(700)
        if (mon.currentHp <= 0) { await this.handleFaint(isPlayer); return }
      }
    }
  }

  private async handleFaint(isPlayer: boolean): Promise<boolean> {
    if (!isPlayer) {
      audio.playFaint()
      this.showLog(`${this.isBoss || this.isTrainer ? '' : 'Wild '}${this.enemyMon.species.name} fainted!`)
      await this.animateFaint(false)
      await this.pause(400)
      audio.playVictory()

      // Award XP
      const xpGained = this.enemyMon.level * 12
      this.playerMon.xp += xpGained
      this.showLog(`${this.playerMon.species.name} gained ${xpGained} XP!`)
      this.updateXpBar()
      await this.pause(600)

      // Level up loop
      while (this.playerMon.xp >= this.playerMon.xpToNext) {
        this.playerMon.xp -= this.playerMon.xpToNext
        this.playerMon.level++
        this.playerMon.xpToNext = xpForLevel(this.playerMon.level)
        // Auto stat bump
        this.playerMon.maxHp += 5
        this.playerMon.currentHp = Math.min(this.playerMon.maxHp, this.playerMon.currentHp + 5)
        this.playerMon.attack   += 2
        this.playerMon.defense  += 2
        this.playerMon.speed    += 2
        this.showLog(`✦ ${this.playerMon.species.name} reached Lv.${this.playerMon.level}!`)
        this.updateHpBar(this.playerMon, true)
        this.updateXpBar()
        await this.pause(500)
        await this.showLevelUpUI()

        // Skill point every 3 levels (up to 9)
        if (this.playerMon.level % 3 === 0 && this.playerMon.level <= 9) {
          await this.showSkillPointUI()
        }

        // Ultimate unlock at level 10
        const ultId = `ultimate-${this.playerMon.species.type.toLowerCase()}`
        if (this.playerMon.level >= 10 && !this.playerMon.learnedMoveIds.includes(ultId)) {
          // Replace the 4th slot (or add)
          if (this.playerMon.learnedMoveIds.length < 4) {
            this.playerMon.learnedMoveIds.push(ultId)
          } else {
            this.playerMon.learnedMoveIds[3] = ultId
          }
          const ultName = MOVES[ultId]?.name ?? 'Ultimate'
          this.showLog(`★ ${this.playerMon.species.name} unlocked ${ultName}!`)
          await this.pause(1600)
        }
      }

      const coinsEarned = this.isBoss ? 5 : this.isTrainer ? 3 : 2
      gameState.inventory.coins += coinsEarned
      this.showLog(`+${coinsEarned} coins`)
      await this.pause(900)
      this.endBattle('win')
      return false
    } else {
      // Player monster fainted
      const next = gameState.party.findIndex(m => m.currentHp > 0 && m !== this.playerMon)
      if (next === -1) {
        audio.playFaint()
        this.showLog(`${this.playerMon.species.name} fainted! All monsters down...`)
        await this.animateFaint(true)
        await this.pause(400)
        const lossXp = Math.max(1, Math.floor(this.enemyMon.level * 4))
        gameState.party.forEach(m => {
          m.xp += lossXp
          m.currentHp = m.maxHp
          m.status = 'none'
          m.attackMult = 1
          m.defenseMult = 1
        })
        this.showLog(`+${lossXp} XP (consolation). Party healed — returning to Base Camp.`)
        await this.pause(1400)
        this.endBattle('loss')
        return false
      }
      // Let the player choose which mon to send out
      const alive = gameState.party.filter(m => m.currentHp > 0 && m !== this.playerMon)
      this.showLog(`${this.playerMon.species.name} fainted! Choose your next monster!`)
      await this.animateFaint(true)
      await this.pause(400)
      let chosen: Monster
      if (alive.length === 1) {
        chosen = alive[0]
      } else {
        chosen = await this.showFaintSwapMenu(alive)
        this.clearMenu()
      }
      const chosenIdx = gameState.party.indexOf(chosen)
      gameState.party.splice(chosenIdx, 1)
      gameState.party.unshift(chosen)
      this.playerMon = chosen
      this.playerMon.ultimateReady = true
      this.playerSprite.setTexture(ensureMonsterTexture(this, this.playerMon.species))
      this.updateHpBar(this.playerMon, true)
      this.updateXpBar()
      this.updatePlayerLabels()
      this.showLog(`Go, ${chosen.species.name}!`)
      await this.pause(600)
      return true
    }
  }

  // ── Level-up UI ──────────────────────────────────────────────────────────────

  private showLevelUpUI(): Promise<void> {
    return new Promise(resolve => {
      this.clearMenu()
      const { height } = this.scale
      const cy = height * 0.58 + 96

      this.showLog(`Choose a bonus stat for ${this.playerMon.species.name}:`)

      const bonuses = [
        { label: 'HP +15',  apply: () => { this.playerMon.maxHp += 15; this.playerMon.currentHp = Math.min(this.playerMon.maxHp, this.playerMon.currentHp + 15) } },
        { label: 'ATK +6',  apply: () => { this.playerMon.attack   += 6 } },
        { label: 'DEF +6',  apply: () => { this.playerMon.defense  += 6 } },
        { label: 'SPD +6',  apply: () => { this.playerMon.speed    += 6 } },
      ]

      bonuses.forEach((b, i) => {
        const bx = 90 + i * 190
        const bg = this.add.rectangle(bx, cy, 170, 44, 0x0a2a0a).setStrokeStyle(1, 0x2a6a2a).setInteractive()
        const lbl = this.add.text(bx, cy, b.label, {
          fontSize: '14px', color: '#8fc88f', fontFamily: 'monospace',
        }).setOrigin(0.5)
        bg.on('pointerover', () => { bg.setFillStyle(0x1a4a1a); lbl.setColor('#d4f1d4') })
        bg.on('pointerout',  () => { bg.setFillStyle(0x0a2a0a); lbl.setColor('#8fc88f') })
        bg.on('pointerdown', () => {
          b.apply()
          this.updateHpBar(this.playerMon, true)
          this.menuContainer.removeAll(true)
          resolve()
        })
        this.menuContainer.add([bg, lbl])
      })
    })
  }

  private showSkillPointUI(): Promise<void> {
    return new Promise(resolve => {
      this.clearMenu()
      const { height } = this.scale
      const cy = height * 0.58 + 96

      const type = this.playerMon.species.type
      const allMoves = Object.values(MOVES).filter(m => m.type === type && !m.isUltimate)
      const learnable = allMoves.filter(m => !this.playerMon.learnedMoveIds.includes(m.id))

      if (learnable.length === 0) { resolve(); return }

      const choices = [...learnable].sort(() => Math.random() - 0.5).slice(0, Math.min(2, learnable.length))
      this.showLog(`Skill Point! ${this.playerMon.species.name} can learn a new move:`)

      choices.forEach((mv, i) => {
        const bx = i === 0 ? 195 : 570
        const bg = this.add.rectangle(bx, cy, 300, 52, 0x080e1a).setStrokeStyle(1, 0x2a4a8a).setInteractive()
        const lbl = this.add.text(bx, cy - 9, mv.name, {
          fontSize: '14px', color: '#90caf9', fontFamily: 'monospace',
        }).setOrigin(0.5)
        const sub = this.add.text(bx, cy + 11, `PWR ${mv.power > 0 ? mv.power : '—'}  ${mv.type}`, {
          fontSize: '9px', color: '#3a5a8a', fontFamily: 'monospace',
        }).setOrigin(0.5)
        bg.on('pointerover', () => { bg.setFillStyle(0x14263a); lbl.setColor('#d0e8ff') })
        bg.on('pointerout',  () => { bg.setFillStyle(0x080e1a); lbl.setColor('#90caf9') })
        bg.on('pointerdown', () => {
          if (this.playerMon.learnedMoveIds.length < 4) {
            this.playerMon.learnedMoveIds.push(mv.id)
          } else {
            // Replace lowest-power non-ultimate move
            let lowestIdx = 0
            let lowestPow = 9999
            this.playerMon.learnedMoveIds.forEach((id, idx) => {
              const m = MOVES[id]
              if (m && !m.isUltimate && m.power < lowestPow) { lowestPow = m.power; lowestIdx = idx }
            })
            this.playerMon.learnedMoveIds[lowestIdx] = mv.id
          }
          this.showLog(`${this.playerMon.species.name} learned ${mv.name}!`)
          this.menuContainer.removeAll(true)
          this.time.delayedCall(700, () => resolve())
        })
        this.menuContainer.add([bg, lbl, sub])
      })
    })
  }

  private showFaintSwapMenu(bench: Monster[]): Promise<Monster> {
    return new Promise(resolve => {
      this.state = 'player-action'
      this.clearMenu()
      const { width, height } = this.scale
      const panelBase = height * 0.58

      this.menuContainer.add(this.add.text(width / 2, panelBase + 16, 'Choose your next monster:', {
        fontSize: '11px', color: '#d4f1d4', fontFamily: 'monospace',
      }).setOrigin(0.5))

      bench.forEach((mon, i) => {
        const bx = 90 + i * 190
        const by = panelBase + 80
        const monKey = ensureMonsterTexture(this, mon.species)
        const bg = this.add.rectangle(bx, by, 172, 62, 0x0d1a0d).setStrokeStyle(1, 0x2a5a2a).setInteractive()
        const img = this.add.image(bx - 52, by, monKey).setDisplaySize(44, 44)
        const nameT = this.add.text(bx + 4, by - 13, mon.species.name, {
          fontSize: '11px', color: '#d4f1d4', fontFamily: 'monospace',
        }).setOrigin(0, 0.5)
        const hpT = this.add.text(bx + 4, by + 5, `HP ${mon.currentHp}/${mon.maxHp}`, {
          fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
        }).setOrigin(0, 0.5)
        const lvT = this.add.text(bx + 4, by + 19, `Lv.${mon.level}  ${mon.species.type}`, {
          fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace',
        }).setOrigin(0, 0.5)
        bg.on('pointerover', () => bg.setFillStyle(0x1a3a1a))
        bg.on('pointerout',  () => bg.setFillStyle(0x0d1a0d))
        bg.on('pointerdown', () => { this.state = 'resolving'; resolve(mon) })
        this.menuContainer.add([bg, img, nameT, hpT, lvT])
      })
    })
  }

  private attemptRun() {
    this.clearMenu()
    const escaped = Math.random() < 0.6
    if (escaped) {
      this.showLog('Got away safely!')
      this.time.delayedCall(800, () => this.endBattle('ran'))
    } else {
      this.showLog("Can't escape!")
      this.time.delayedCall(600, () => {
        this.enemyTurn().then(() => {
          if (this.state !== 'over') {
            this.applyEndOfTurnEffects().then(() => {
              if (this.state !== 'over') this.showActionMenu()
            })
          }
        })
      })
    }
  }

  private endBattle(result: 'win' | 'loss' | 'ran' | 'caught') {
    this.state = 'over'
    if (result === 'caught') gameState.caughtTotal++
    if (result === 'win' || result === 'caught') gameState.encountersTotal++
    if (result === 'win' && this.isBoss) gameState.bossDefeated = true
    if (result === 'win' && this.isTrainer) gameState.defeatedTrainers.push(this.trainerId)
    const caughtName = result === 'caught' ? this.enemyMon.species.name : undefined
    const returnScene = result === 'loss'
      ? 'CampScene'
      : this.battleFrom === 'overworld' ? 'OverworldScene' : 'ExploreScene'
    this.time.delayedCall(600, () => {
      this.scene.start(returnScene, {
        result, caughtName, wasBoss: this.isBoss,
        trainerId: this.isTrainer ? this.trainerId : undefined,
        fromLoss: result === 'loss',
      })
    })
  }

  // ── HP / XP bar helpers ───────────────────────────────────────────────────────

  private updateHpBar(mon: Monster, isPlayer: boolean) {
    const bar  = isPlayer ? this.playerHpBar  : this.enemyHpBar
    const text = isPlayer ? this.playerHpText : this.enemyHpText
    const barW = 240
    const frac = Math.max(0, mon.currentHp / mon.maxHp)
    const color = frac > 0.5 ? 0x4caf50 : frac > 0.25 ? 0xffb300 : 0xf44336
    bar.setSize(frac * barW, 10).setFillStyle(color)
    text.setText(this.hpString(mon))
  }

  private updateXpBar() {
    if (!this.xpBar) return
    const barW = 240
    const frac = Math.min(1, this.playerMon.xp / this.playerMon.xpToNext)
    this.xpBar.setSize(frac * barW, 4)
  }

  private hpString(mon: Monster): string {
    return `${mon.currentHp}/${mon.maxHp}`
  }

  // ── Animations ───────────────────────────────────────────────────────────────

  private animateAttack(isPlayer: boolean): Promise<void> {
    const sprite = isPlayer ? this.playerSprite : this.enemySprite
    const dir = isPlayer ? 80 : -80
    return new Promise(resolve => {
      this.tweens.add({
        targets: sprite, x: sprite.x + dir, duration: 120, yoyo: true, ease: 'Cubic.easeOut',
        onComplete: () => resolve(),
      })
    })
  }

  private animateFaint(isPlayer: boolean): Promise<void> {
    const sprite = isPlayer ? this.playerSprite : this.enemySprite
    return new Promise(resolve => {
      this.tweens.add({
        targets: sprite, alpha: 0, y: sprite.y + 30, duration: 500, ease: 'Cubic.easeIn',
        onComplete: () => resolve(),
      })
    })
  }

  private showDamageNumber(dmg: number, isPlayer: boolean): Promise<void> {
    const { width } = this.scale
    const x = isPlayer ? 120 : width - 120
    const txt = this.add.text(x, 140, `-${dmg}`, {
      fontSize: '24px', color: '#f44336', fontFamily: 'monospace',
    }).setOrigin(0.5)
    return new Promise(resolve => {
      this.tweens.add({
        targets: txt, y: 100, alpha: 0, duration: 700, ease: 'Cubic.easeOut',
        onComplete: () => { txt.destroy(); resolve() },
      })
    })
  }

  private pause(ms: number): Promise<void> {
    return new Promise(resolve => this.time.delayedCall(ms, resolve))
  }

  // ── Log ──────────────────────────────────────────────────────────────────────

  private showLog(msg: string)   { this.logText.setText(msg) }
  private appendLog(msg: string) { this.logText.setText(this.logText.text + msg) }
}
