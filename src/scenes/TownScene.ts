import Phaser from 'phaser'
import { gameState } from '../gameState'
import { createMonster } from '../utils/monster'
import { audio } from '../audio/GameAudio'
import { ensureMonsterTexture, ensureBuildingTexture, ensureBarrelTexture } from '../utils/sprites'
import type { Monster, MonsterSpecies } from '../types'

const TILE = 40
const COLS = 20
const ROWS = 15
const FUSION_COST    = 10
const NET_COST       = 1
const TREAT_COST     = 1
const POTION_COST    = 2
const ATKBOOST_COST  = 8
const DEFSHIELD_COST = 8

const TT = { STONE: 0, WALL: 1, BUILDING: 2, SHOP_DOOR: 3, LAB_DOOR: 4, EXIT: 5 } as const
type TownTile = typeof TT[keyof typeof TT]


function buildTownMap(): TownTile[][] {
  const { STONE: S, WALL: W, BUILDING: B, SHOP_DOOR: SD, LAB_DOOR: LD, EXIT: E } = TT
  const map = Array.from({ length: ROWS }, () => Array<TownTile>(COLS).fill(S))
  for (let r = 0; r < ROWS; r++) { map[r][0] = W; map[r][COLS-1] = W }
  for (let c = 0; c < COLS; c++) { map[0][c] = W; map[ROWS-1][c] = W }
  // Shop: rows 1-3, cols 2-6
  for (let r = 1; r <= 3; r++) for (let c = 2; c <= 6; c++) map[r][c] = B
  map[4][4] = SD
  // Lab: rows 1-3, cols 13-17
  for (let r = 1; r <= 3; r++) for (let c = 13; c <= 17; c++) map[r][c] = B
  map[4][15] = LD
  // Exit: row 13, cols 9-10
  map[13][9] = E; map[13][10] = E
  return map
}

function fusionSpecies(a: Monster, b: Monster): MonsterSpecies {
  const avg = (x: number, y: number) => Math.round((x + y) / 2 * 1.3)
  const moveIds = [...new Set([...a.species.moveIds.slice(0,2), ...b.species.moveIds.slice(0,2)])]
  return {
    id:          `hybrid_${a.species.id}_${b.species.id}`,
    name:        `${a.species.name}-${b.species.name}`,
    emoji:       a.species.emoji + b.species.emoji,
    type:        a.species.type,
    baseHp:      avg(a.species.baseHp,      b.species.baseHp),
    baseAttack:  avg(a.species.baseAttack,  b.species.baseAttack),
    baseDefense: avg(a.species.baseDefense, b.species.baseDefense),
    baseSpeed:   avg(a.species.baseSpeed,   b.species.baseSpeed),
    moveIds,
    catchRate:   (a.species.catchRate + b.species.catchRate) / 2 * 0.8,
    description: `A fusion of ${a.species.name} and ${b.species.name}.`,
  }
}

export class TownScene extends Phaser.Scene {
  private townMap!: TownTile[][]
  private px = 0
  private py = 0
  private playerContainer!: Phaser.GameObjects.Container
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd!: { up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key }
  private panelOpen = false
  private activePanel: 'shop' | 'lab' | null = null
  private panelContainer!: Phaser.GameObjects.Container
  private dialogueContainer!: Phaser.GameObjects.Container
  private dialogueTimer: Phaser.Time.TimerEvent | null = null
  private selectedA: number | null = null
  private selectedB: number | null = null

  constructor() { super('TownScene') }

  create() {
    ensureBuildingTexture(this, 'shop')
    ensureBuildingTexture(this, 'lab')
    ensureBarrelTexture(this)
    this.townMap = buildTownMap()
    this.drawMap()
    this.addBuildingLabels()
    this.addNPCs()

    this.px = 9.5 * TILE
    this.py = 10.5 * TILE
    this.playerContainer = this.buildPlayer()
    this.playerContainer.setPosition(this.px, this.py)

    this.cursors = this.input.keyboard!.createCursorKeys()
    this.wasd = {
      up:    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down:  this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left:  this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    }
    this.buildHUD()
    this.panelContainer = this.add.container(0, 0).setDepth(50).setVisible(false)
    this.dialogueContainer = this.add.container(0, 0).setDepth(55).setVisible(false)
  }

  update() {
    if (this.panelOpen) return
    let vx = 0, vy = 0
    if (this.cursors.left.isDown  || this.wasd.left.isDown)  vx = -2
    if (this.cursors.right.isDown || this.wasd.right.isDown) vx =  2
    if (this.cursors.up.isDown    || this.wasd.up.isDown)    vy = -2
    if (this.cursors.down.isDown  || this.wasd.down.isDown)  vy =  2
    if (vx !== 0 || vy !== 0) {
      const nx = this.px + vx, ny = this.py + vy
      if (this.canMoveTo(nx, this.py)) this.px = nx
      if (this.canMoveTo(this.px, ny)) this.py = ny
      this.playerContainer.setPosition(this.px, this.py)
      const tile = this.tileAt(this.px, this.py)
      if (tile === TT.SHOP_DOOR) { this.openShopPanel(); return }
      if (tile === TT.LAB_DOOR)  { this.openLabPanel();  return }
      if (tile === TT.EXIT) {
        this.cameras.main.fadeOut(300, 0, 0, 0)
        this.time.delayedCall(320, () => this.scene.start('OverworldScene', { fromTown: true }))
      }
    }
  }

  // ── Map ──────────────────────────────────────────────────────────────────────

  private drawMap() {
    const { width, height } = this.scale
    // Sky gradient background
    this.add.rectangle(0, 0, width, height, 0x0a0e14).setOrigin(0)
    // Stone ground
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = this.townMap[r][c]
        const x = c * TILE, y = r * TILE
        if (tile === TT.STONE) {
          this.add.rectangle(x + TILE/2, y + TILE/2, TILE - 1, TILE - 1, 0x2a2820)
          if ((r + c) % 2 === 0) this.add.rectangle(x + TILE/2, y + TILE/2, TILE - 2, TILE - 2, 0x242220, 0.4)
        } else if (tile === TT.WALL) {
          this.add.rectangle(x + TILE/2, y + TILE/2, TILE, TILE, 0x181510)
          this.add.rectangle(x + TILE/2, y + TILE/2, TILE - 4, TILE - 4, 0x282420, 0.6)
        } else if (tile === TT.EXIT) {
          this.add.rectangle(x + TILE/2, y + TILE/2, TILE - 1, TILE - 1, 0x10280e)
          this.add.text(x + TILE/2, y + TILE/2, '🚪', { fontSize: '22px' }).setOrigin(0.5)
        } else if (tile === TT.SHOP_DOOR || tile === TT.LAB_DOOR) {
          this.add.rectangle(x + TILE/2, y + TILE/2, TILE - 1, TILE - 1, 0x1a1610)
        }
      }
    }

    // Shop building sprite (cols 2-6, rows 1-3 → x=80 to x=280, y=40 to y=160)
    const shopX = 2 * TILE, shopY = 1 * TILE
    this.add.image(shopX + 100, shopY + 60, 'spr_building_shop').setOrigin(0.5).setDepth(1)

    // Lab building sprite (cols 13-17, rows 1-3)
    const labX = 13 * TILE, labY = 1 * TILE
    this.add.image(labX + 100, labY + 60, 'spr_building_lab').setOrigin(0.5).setDepth(1)

    // Barrels near shop and lab
    this.add.image(7 * TILE + 10, 4 * TILE + 10, 'spr_barrel').setOrigin(0.5).setDepth(2)
    this.add.image(7 * TILE + 36, 4 * TILE + 10, 'spr_barrel').setOrigin(0.5).setDepth(2)
    this.add.image(12 * TILE + 10, 4 * TILE + 10, 'spr_barrel').setOrigin(0.5).setDepth(2)

    // Stone path accent lines
    const terrain = this.add.graphics().setDepth(0)
    terrain.lineStyle(1, 0x3a3630, 0.4)
    for (let r = 5; r < ROWS - 1; r++) terrain.lineBetween(TILE, r * TILE, (COLS - 1) * TILE, r * TILE)
  }

  private addBuildingLabels() {
    const sx = 4 * TILE + TILE / 2
    this.add.text(sx, 2 * TILE, '🏪', { fontSize: '28px' }).setOrigin(0.5)
    this.add.text(sx, 2 * TILE + 32, 'SHOP', { fontSize: '9px', color: '#c8a86a', fontFamily: 'monospace', letterSpacing: 3 }).setOrigin(0.5)

    const lx = 15 * TILE + TILE / 2
    this.add.text(lx, 2 * TILE, '🧪', { fontSize: '28px' }).setOrigin(0.5)
    this.add.text(lx, 2 * TILE + 32, 'LABORATORY', { fontSize: '9px', color: '#7aaac8', fontFamily: 'monospace', letterSpacing: 2 }).setOrigin(0.5)

    this.add.text(9.5 * TILE + TILE / 2, 12.2 * TILE, '← back to wilderness', {
      fontSize: '8px', color: '#3a5a3a', fontFamily: 'monospace',
    }).setOrigin(0.5)
  }

  private addNPCs() {
    const npcs = [
      { cx: 4  * TILE + 20, cy: 5 * TILE + 20, badgeColor: 0x6a3a10, emoji: '🧑',   name: 'Trader',
        text: 'Nets catch Fish, Plants & Insects. Treats work on Mammals & Reptiles. The weaker the creature, the better your odds of catching it!' },
      { cx: 15 * TILE + 20, cy: 5 * TILE + 20, badgeColor: 0x103a6a, emoji: '👨‍🔬', name: 'Dr. Voss',
        text: 'Two creatures can be fused into a hybrid in my lab. The result surpasses either parent. As your monsters level up they can learn new moves and unlock devastating ultimate abilities!' },
      { cx: 9  * TILE + 20, cy: 8 * TILE + 20, badgeColor: 0x3a3060, emoji: '👩',   name: 'Resident',
        text: 'A giant bear has claimed the eastern forest. Several trainers are out there too — defeat them and they give you coins. I would not go east unprepared...' },
    ]
    npcs.forEach(npc => {
      const circ = this.add.circle(npc.cx, npc.cy, 15, npc.badgeColor).setStrokeStyle(2, 0x7a7a6a).setInteractive()
      this.add.text(npc.cx, npc.cy, npc.emoji, { fontSize: '16px' }).setOrigin(0.5)
      this.add.text(npc.cx, npc.cy - 26, npc.name, { fontSize: '8px', color: '#8a8a7a', fontFamily: 'monospace' }).setOrigin(0.5)
      circ.on('pointerdown', () => { if (!this.panelOpen) this.showDialogue(npc.name, npc.badgeColor, npc.text) })
    })
  }

  private buildPlayer() {
    const color = gameState.character?.color ?? 0x2d8a3e
    const initial = (gameState.character?.name?.[0] ?? '?').toUpperCase()
    const c = this.add.container(0, 0)
    c.add([
      this.add.circle(1, 3, 13, 0x000000, 0.25),
      this.add.circle(0, 0, 14, color).setStrokeStyle(2, 0xffffff, 0.5),
      this.add.text(0, 0, initial, { fontSize: '14px', color: '#ffffff', fontFamily: 'Georgia, serif' }).setOrigin(0.5),
    ])
    return c.setDepth(10)
  }

  private buildHUD() {
    const { width } = this.scale
    this.add.rectangle(0, 0, width, 30, 0x000000, 0.7).setOrigin(0).setDepth(20)
    this.add.text(width / 2, 8, 'RESEARCH OUTPOST', {
      fontSize: '11px', color: '#c8a86a', fontFamily: 'monospace', letterSpacing: 4,
    }).setOrigin(0.5, 0).setDepth(21)
  }

  showDialogue(name: string, badgeColor: number, text: string) {
    if (this.dialogueTimer) { this.dialogueTimer.remove(); this.dialogueTimer = null }
    this.dialogueContainer.removeAll(true)
    this.dialogueContainer.setVisible(true)

    const { width, height } = this.scale
    const boxH = 110
    const boxY = height - boxH

    const bg = this.add.rectangle(0, boxY, width, boxH, 0x06090d, 0.94).setOrigin(0).setStrokeStyle(1, 0x2a3a4a)
    const badge = this.add.rectangle(18, boxY + 14, name.length * 8 + 18, 22, badgeColor).setOrigin(0)
    const nameTxt = this.add.text(27, boxY + 25, name, {
      fontSize: '11px', color: '#e8e4d4', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0, 0.5)
    const bodyTxt = this.add.text(16, boxY + 44, text, {
      fontSize: '12px', color: '#c8c4b4', fontFamily: 'monospace',
      wordWrap: { width: width - 32 },
      lineSpacing: 4,
    })
    const hint = this.add.text(width - 14, boxY + boxH - 10, '▼ tap to close', {
      fontSize: '8px', color: '#3a4a5a', fontFamily: 'monospace',
    }).setOrigin(1, 1)

    this.dialogueContainer.add([bg, badge, nameTxt, bodyTxt, hint])

    const close = () => {
      if (this.dialogueTimer) { this.dialogueTimer.remove(); this.dialogueTimer = null }
      this.dialogueContainer.setVisible(false)
      this.dialogueContainer.removeAll(true)
    }

    bg.setInteractive().on('pointerdown', close)
    this.dialogueTimer = this.time.delayedCall(5000, close)
  }

  private canMoveTo(x: number, y: number): boolean {
    const m = 10
    return [[x-m,y-m],[x+m,y-m],[x-m,y+m],[x+m,y+m]].every(([cx,cy]) => {
      const t = this.tileAt(cx, cy)
      return t !== TT.WALL && t !== TT.BUILDING && t !== undefined
    })
  }

  private tileAt(x: number, y: number): TownTile | undefined {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE)
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return undefined
    return this.townMap[r][c]
  }

  // ── Panel helpers ─────────────────────────────────────────────────────────────

  private pa(obj: Phaser.GameObjects.GameObject) { this.panelContainer.add(obj); return obj }

  private closePanel(retX: number, retY: number) {
    this.panelContainer.removeAll(true)
    this.panelContainer.setVisible(false)
    this.panelOpen = false
    this.activePanel = null
    this.selectedA = null; this.selectedB = null
    this.px = retX; this.py = retY
    this.playerContainer.setPosition(this.px, this.py)
  }

  // ── Shop Panel ────────────────────────────────────────────────────────────────

  private openShopPanel() {
    this.activePanel = 'shop'; this.panelOpen = true
    this.panelContainer.removeAll(true)
    this.panelContainer.setVisible(true)
    const { width, height } = this.scale
    const cx = width / 2, cy = height / 2

    this.pa(this.add.rectangle(0, 0, width, height, 0x000000, 0.84).setOrigin(0))
    this.pa(this.add.rectangle(cx, cy, 580, 490, 0x080e08).setStrokeStyle(1, 0x2a4a1a))
    this.pa(this.add.text(cx, cy - 218, '🏪  SHOP', { fontSize: '16px', color: '#c8a86a', fontFamily: 'monospace', letterSpacing: 3 }).setOrigin(0.5))
    this.pa(this.add.rectangle(cx, cy - 196, 520, 1, 0x2a3a1a))

    const coinsLbl = this.pa(this.add.text(cx, cy - 176, `Coins: ${gameState.inventory.coins} 🪙`, {
      fontSize: '13px', color: '#c8a020', fontFamily: 'monospace',
    }).setOrigin(0.5)) as Phaser.GameObjects.Text
    this.time.addEvent({ delay: 300, loop: true, callback: () => {
      if (coinsLbl.active && this.activePanel === 'shop') coinsLbl.setText(`Coins: ${gameState.inventory.coins} 🪙`)
    }})

    this.pa(this.add.text(cx, cy - 146, '── CATCHING ──', { fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace' }).setOrigin(0.5))
    this.shopItem(cy - 112, 'Net', 'Catches Fish · Plants · Insects', NET_COST,
      () => gameState.inventory.nets, () => { gameState.inventory.nets++ })
    this.shopItem(cy - 56, 'Treat', 'Catches Mammals · Reptiles', TREAT_COST,
      () => gameState.inventory.treats, () => { gameState.inventory.treats++ })

    this.pa(this.add.rectangle(cx, cy - 10, 520, 1, 0x1a2a1a))
    this.pa(this.add.text(cx, cy + 12, '── BATTLE ITEMS ──', { fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace' }).setOrigin(0.5))

    this.shopItem(cy + 50, 'Potion', 'Restores 60 HP to active monster', POTION_COST,
      () => gameState.inventory.potions, () => { gameState.inventory.potions++ })
    this.shopItem(cy + 108, 'Atk Boost', 'Raises active monster\'s attack ×1.5', ATKBOOST_COST,
      () => gameState.inventory.atkBoosts, () => { gameState.inventory.atkBoosts++ })
    this.shopItem(cy + 166, 'Def Shield', 'Raises active monster\'s defense ×1.5', DEFSHIELD_COST,
      () => gameState.inventory.defShields, () => { gameState.inventory.defShields++ })

    this.pa(this.add.rectangle(cx, cy + 206, 520, 1, 0x1a2a1a))

    const cBg  = this.add.rectangle(cx, cy + 228, 160, 34, 0x0a0e0a).setStrokeStyle(1, 0x2a3a1a).setInteractive()
    const cLbl = this.add.text(cx, cy + 228, '× Close', { fontSize: '12px', color: '#6a7a6a', fontFamily: 'monospace' }).setOrigin(0.5)
    cBg.on('pointerover', () => { cBg.setFillStyle(0x1a2a1a); cLbl.setColor('#c8d4c8') })
    cBg.on('pointerout',  () => { cBg.setFillStyle(0x0a0e0a); cLbl.setColor('#6a7a6a') })
    cBg.on('pointerdown', () => this.closePanel(4 * TILE + 20, 6 * TILE + 20))
    this.pa(cBg); this.pa(cLbl)
  }

  private shopItem(cy: number, name: string, desc: string, cost: number,
    getCount: () => number, buy: () => void) {
    const { width } = this.scale
    const cx = width / 2
    this.pa(this.add.text(cx - 250, cy - 9, name, { fontSize: '14px', color: '#c8c8a0', fontFamily: 'Georgia, serif' }).setOrigin(0, 0.5))
    this.pa(this.add.text(cx - 250, cy + 11, desc, { fontSize: '9px', color: '#4a5a3a', fontFamily: 'monospace' }).setOrigin(0, 0.5))
    const cntLbl = this.pa(this.add.text(cx + 30, cy, `×${getCount()}`, {
      fontSize: '14px', color: '#7aaa6a', fontFamily: 'monospace',
    }).setOrigin(0.5)) as Phaser.GameObjects.Text
    const canAfford = () => gameState.inventory.coins >= cost
    const bBg  = this.add.rectangle(cx + 175, cy, 118, 30, 0x1a2a0a).setStrokeStyle(1, 0x3a5a1a).setInteractive()
    const bLbl = this.add.text(cx + 175, cy, `Buy  ${cost} 🪙`, { fontSize: '11px', color: '#8fc88f', fontFamily: 'monospace' }).setOrigin(0.5)
    const upd = () => {
      const ok = canAfford()
      bBg.setFillStyle(ok ? 0x1a2a0a : 0x0f0f0f); bBg.setStrokeStyle(1, ok ? 0x3a5a1a : 0x1f1f1f)
      bLbl.setColor(ok ? '#8fc88f' : '#444')
    }
    upd()
    bBg.on('pointerover', () => { if (canAfford()) { bBg.setFillStyle(0x2a4a1a); bLbl.setColor('#d4f1d4') } })
    bBg.on('pointerout', upd)
    bBg.on('pointerdown', () => {
      if (!canAfford()) return
      gameState.inventory.coins -= cost
      buy()
      cntLbl.setText(`×${getCount()}`); upd()
    })
    this.pa(bBg); this.pa(bLbl)
  }

  // ── Lab Panel ─────────────────────────────────────────────────────────────────

  private openLabPanel() {
    this.activePanel = 'lab'; this.panelOpen = true
    this.selectedA = null; this.selectedB = null
    this.buildLabPanel()
  }

  private buildLabPanel() {
    this.panelContainer.removeAll(true)
    this.panelContainer.setVisible(true)
    const { width, height } = this.scale
    const cx = width / 2

    this.pa(this.add.rectangle(0, 0, width, height, 0x000000, 0.88).setOrigin(0))
    this.pa(this.add.rectangle(cx, height / 2, 770, 540, 0x060a0e).setStrokeStyle(1, 0x1a3a5a))
    this.pa(this.add.text(cx, 44, '🧪  HYBRID LABORATORY', {
      fontSize: '15px', color: '#7aaac8', fontFamily: 'monospace', letterSpacing: 4,
    }).setOrigin(0.5))
    this.pa(this.add.text(cx, 70, `Fuse two party monsters into a more powerful hybrid  —  cost: ${FUSION_COST} coins`, {
      fontSize: '10px', color: '#2a4a6a', fontFamily: 'monospace',
    }).setOrigin(0.5))

    const coinsLbl = this.pa(this.add.text(cx + 365, 44, `Coins: ${gameState.inventory.coins}`, {
      fontSize: '11px', color: '#c8a020', fontFamily: 'monospace',
    }).setOrigin(1, 0.5)) as Phaser.GameObjects.Text
    this.time.addEvent({ delay: 300, loop: true, callback: () => {
      if (coinsLbl.active && this.activePanel === 'lab') coinsLbl.setText(`Coins: ${gameState.inventory.coins}`)
    }})

    this.pa(this.add.rectangle(cx, 88, 730, 1, 0x1a3a5a))

    if (gameState.party.length < 2) {
      this.pa(this.add.text(cx, height / 2, 'You need at least 2 monsters in your party to fuse.', {
        fontSize: '13px', color: '#3a5a6a', fontFamily: 'monospace',
      }).setOrigin(0.5))
    } else {
      this.buildLabCards()
      this.buildLabPreview()
    }

    const cBg  = this.add.rectangle(cx, height - 36, 160, 36, 0x060c08).setStrokeStyle(1, 0x1a3a2a).setInteractive()
    const cLbl = this.add.text(cx, height - 36, '× Close', { fontSize: '13px', color: '#4a7a6a', fontFamily: 'monospace' }).setOrigin(0.5)
    cBg.on('pointerover', () => { cBg.setFillStyle(0x10201a); cLbl.setColor('#8fc88f') })
    cBg.on('pointerout',  () => { cBg.setFillStyle(0x060c08); cLbl.setColor('#4a7a6a') })
    cBg.on('pointerdown', () => this.closePanel(15 * TILE + 20, 6 * TILE + 20))
    this.pa(cBg); this.pa(cLbl)
  }

  private buildLabCards() {
    const { width } = this.scale
    const party = gameState.party
    const N = party.length
    const cW = 108, cH = 80, gap = 8
    const startX = (width - (N * cW + (N - 1) * gap)) / 2 + cW / 2
    const cy = 165

    this.pa(this.add.text(width / 2, 104, 'SELECT TWO MONSTERS  (click to select A then B):', {
      fontSize: '9px', color: '#2a4a6a', fontFamily: 'monospace', letterSpacing: 2,
    }).setOrigin(0.5))

    party.forEach((m, i) => {
      const cx = startX + i * (cW + gap)
      const isA = i === this.selectedA, isB = i === this.selectedB
      const stroke = isA ? 0x4caf50 : isB ? 0x2196f3 : 0x1a2a3a
      const fill   = isA ? 0x0a180a : isB ? 0x080e1a : 0x0a0c10

      const bg = this.add.rectangle(cx, cy, cW, cH, fill).setStrokeStyle(2, stroke).setInteractive()
      bg.on('pointerover', () => { if (!isA && !isB) bg.setFillStyle(0x141820) })
      bg.on('pointerout',  () => { if (!isA && !isB) bg.setFillStyle(0x0a0c10) })
      bg.on('pointerdown', () => this.handleCardClick(i))
      this.pa(bg)

      this.pa(this.add.text(cx, cy - 22, m.species.emoji, { fontSize: '26px' }).setOrigin(0.5))
      this.pa(this.add.text(cx, cy + 16, m.species.name, {
        fontSize: '9px', color: isA ? '#4caf50' : isB ? '#90caf9' : '#8a9aaa', fontFamily: 'monospace',
      }).setOrigin(0.5))
      this.pa(this.add.text(cx, cy + 28, `Lv.${m.level}  ${m.species.type}`, {
        fontSize: '8px', color: '#3a4a5a', fontFamily: 'monospace',
      }).setOrigin(0.5))

      if (isA || isB) {
        const badge = this.add.rectangle(cx + cW / 2 - 10, cy - cH / 2 + 8, 16, 14, isA ? 0x1a5a1a : 0x0a3a6a)
        this.pa(badge)
        this.pa(this.add.text(cx + cW / 2 - 10, cy - cH / 2 + 8, isA ? 'A' : 'B', {
          fontSize: '8px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5))
      }
    })
  }

  private buildLabPreview() {
    const { width } = this.scale
    const divY = 218

    this.pa(this.add.rectangle(width / 2, divY, 730, 1, 0x1a3a5a))

    if (this.selectedA === null || this.selectedB === null) {
      this.pa(this.add.text(width / 2, 310, 'Select two monsters above to preview the fusion.', {
        fontSize: '11px', color: '#2a4a5a', fontFamily: 'monospace',
      }).setOrigin(0.5))
      return
    }

    const a = gameState.party[this.selectedA]
    const b = gameState.party[this.selectedB]
    const spec = fusionSpecies(a, b)
    const hybridLv = Math.max(a.level, b.level) + 2

    this.pa(this.add.text(width / 2, 234, 'FUSION RESULT', {
      fontSize: '10px', color: '#2a4a6a', fontFamily: 'monospace', letterSpacing: 3,
    }).setOrigin(0.5))

    // Mini cards: A + B = Hybrid
    this.miniCard(155, 290, a.species, a.species.name, a.level, 0x0a180a, 0x4caf50)
    this.pa(this.add.text(245, 290, '+', { fontSize: '26px', color: '#3a5a6a', fontFamily: 'monospace' }).setOrigin(0.5))
    this.miniCard(330, 290, b.species, b.species.name, b.level, 0x080e1a, 0x2196f3)
    this.pa(this.add.text(420, 290, '=', { fontSize: '26px', color: '#3a5a6a', fontFamily: 'monospace' }).setOrigin(0.5))
    this.miniCard(530, 284, null, spec.name, hybridLv, 0x120a1a, 0x9c27b0, 150, 88)
    this.pa(this.add.text(530, 274, '?', { fontSize: '28px', color: '#9c27b0', fontFamily: 'Georgia,serif' }).setOrigin(0.5))

    // Stat comparison (avg → hybrid)
    const avgOf = (x: number, y: number) => Math.round((x + y) / 2)
    const stats = [
      { lbl: 'HP',  avg: avgOf(a.species.baseHp,      b.species.baseHp),      h: spec.baseHp },
      { lbl: 'ATK', avg: avgOf(a.species.baseAttack,  b.species.baseAttack),  h: spec.baseAttack },
      { lbl: 'DEF', avg: avgOf(a.species.baseDefense, b.species.baseDefense), h: spec.baseDefense },
      { lbl: 'SPD', avg: avgOf(a.species.baseSpeed,   b.species.baseSpeed),   h: spec.baseSpeed },
    ]
    this.pa(this.add.text(120, 354, 'BASE STATS (avg → hybrid):', {
      fontSize: '8px', color: '#2a3a5a', fontFamily: 'monospace', letterSpacing: 2,
    }).setOrigin(0, 0.5))
    stats.forEach((s, si) => {
      const sx = 120 + si * 155
      this.pa(this.add.text(sx, 374, s.lbl, { fontSize: '9px', color: '#3a5a7a', fontFamily: 'monospace' }).setOrigin(0, 0.5))
      this.pa(this.add.text(sx, 392, `${s.avg} → ${s.h}`, { fontSize: '10px', color: '#90caf9', fontFamily: 'monospace' }).setOrigin(0, 0.5))
    })

    // Moves preview
    this.pa(this.add.text(120, 418, `Moves: ${spec.moveIds.join('  ·  ')}`, {
      fontSize: '9px', color: '#2a4a5a', fontFamily: 'monospace',
    }).setOrigin(0, 0.5))

    // Fuse button
    const canFuse = gameState.inventory.coins >= FUSION_COST
    const fBg  = this.add.rectangle(660, 385, 170, 44, canFuse ? 0x0a1a2a : 0x0f0f0f)
      .setStrokeStyle(1, canFuse ? 0x2a5a8a : 0x1f1f1f).setInteractive()
    const fLbl = this.add.text(660, 385, `FUSE  ${FUSION_COST} 🪙`, {
      fontSize: '13px', color: canFuse ? '#90caf9' : '#444', fontFamily: 'monospace',
    }).setOrigin(0.5)
    if (canFuse) {
      fBg.on('pointerover', () => { fBg.setFillStyle(0x1a3a5a); fLbl.setColor('#d0e8ff') })
      fBg.on('pointerout',  () => { fBg.setFillStyle(0x0a1a2a); fLbl.setColor('#90caf9') })
      fBg.on('pointerdown', () => this.performFusion())
    }
    this.pa(fBg); this.pa(fLbl)
  }

  private miniCard(cx: number, cy: number, species: MonsterSpecies | null, name: string, level: number, fill: number, stroke: number, w = 110, h = 76) {
    this.pa(this.add.rectangle(cx, cy, w, h, fill).setStrokeStyle(2, stroke))
    if (species) {
      const monKey = ensureMonsterTexture(this, species)
      this.pa(this.add.image(cx, cy - 18, monKey).setDisplaySize(36, 36))
    }
    this.pa(this.add.text(cx, cy + 16, name.length > 14 ? name.slice(0, 13) + '…' : name, {
      fontSize: '8px', color: '#8a9aaa', fontFamily: 'monospace',
    }).setOrigin(0.5))
    this.pa(this.add.text(cx, cy + 28, `Lv.${level}`, { fontSize: '8px', color: '#3a4a5a', fontFamily: 'monospace' }).setOrigin(0.5))
  }

  private handleCardClick(index: number) {
    if (index === this.selectedA) {
      this.selectedA = this.selectedB; this.selectedB = null
    } else if (index === this.selectedB) {
      this.selectedB = null
    } else if (this.selectedA === null) {
      this.selectedA = index
    } else if (this.selectedB === null) {
      this.selectedB = index
    } else {
      this.selectedA = this.selectedB; this.selectedB = index
    }
    this.buildLabPanel()
  }

  private performFusion() {
    if (this.selectedA === null || this.selectedB === null) return
    if (gameState.inventory.coins < FUSION_COST) return

    const a = gameState.party[this.selectedA]
    const b = gameState.party[this.selectedB]
    const spec = fusionSpecies(a, b)
    const hybrid = createMonster(spec, Math.max(a.level, b.level) + 2)

    gameState.inventory.coins -= FUSION_COST
    const [lo, hi] = this.selectedA < this.selectedB
      ? [this.selectedA, this.selectedB] : [this.selectedB, this.selectedA]
    gameState.party.splice(hi, 1)
    gameState.party.splice(lo, 1)
    gameState.party.unshift(hybrid)

    this.showFusionCinematic(spec, a, b)
  }

  private showFusionCinematic(spec: MonsterSpecies, a: Monster, b: Monster) {
    const { width, height } = this.scale
    const cx = width / 2, cy = height / 2
    this.panelContainer.removeAll(true)

    // Dimming overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0).setOrigin(0).setDepth(58)
    this.tweens.add({ targets: overlay, alpha: 0.92, duration: 400 })

    // Pre-generate hybrid sprite
    const hybridKey = ensureMonsterTexture(this, spec)
    const keyA = ensureMonsterTexture(this, a.species)
    const keyB = ensureMonsterTexture(this, b.species)

    // Start fusion music
    audio.play('fusion')

    // Parent sprites entering from sides
    const sprA = this.add.image(cx - 200, cy, keyA).setDisplaySize(90, 90).setAlpha(0).setDepth(62)
    const sprB = this.add.image(cx + 200, cy, keyB).setDisplaySize(90, 90).setAlpha(0).setDepth(62)

    // Name labels under each sprite
    const lblA = this.add.text(cx - 200, cy + 58, a.species.name, {
      fontSize: '11px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5).setAlpha(0).setDepth(62)
    const lblB = this.add.text(cx + 200, cy + 58, b.species.name, {
      fontSize: '11px', color: '#90caf9', fontFamily: 'monospace',
    }).setOrigin(0.5).setAlpha(0).setDepth(62)

    // Phase 1 — slide in
    this.tweens.add({ targets: [sprA, lblA], alpha: 1, x: cx - 180, duration: 500, ease: 'Back.easeOut' })
    this.tweens.add({ targets: [sprB, lblB], alpha: 1, x: cx + 180, duration: 500, ease: 'Back.easeOut' })

    // Energy rings expanding from center
    const ring1 = this.add.circle(cx, cy, 0, 0x9c27b0, 0).setStrokeStyle(3, 0xd040fb).setDepth(60)
    const ring2 = this.add.circle(cx, cy, 0, 0x9c27b0, 0).setStrokeStyle(1, 0x7b1fa2).setDepth(60)
    this.time.delayedCall(600, () => {
      this.tweens.add({ targets: ring1, radius: 120, alpha: 0, duration: 900, ease: 'Cubic.easeOut' })
      this.tweens.add({ targets: ring2, radius: 180, alpha: 0, duration: 1200, delay: 100, ease: 'Cubic.easeOut' })
    })

    // Phase 2 — converge to center (t=700ms)
    this.time.delayedCall(700, () => {
      audio.playFusion()
      this.tweens.add({ targets: [sprA, lblA], x: cx, alpha: 0.3, scaleX: 0.4, scaleY: 0.4, duration: 600, ease: 'Cubic.easeIn' })
      this.tweens.add({ targets: [sprB, lblB], x: cx, alpha: 0.3, scaleX: 0.4, scaleY: 0.4, duration: 600, ease: 'Cubic.easeIn' })

      // Particle burst on converge
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2
        const particle = this.add.rectangle(cx, cy, 4, 4, i % 2 === 0 ? 0xd040fb : 0xfff176).setDepth(63)
        const dist = 80 + Math.random() * 60
        this.tweens.add({
          targets: particle,
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          alpha: 0, scaleX: 0, scaleY: 0,
          duration: 700 + Math.random() * 300,
          delay: 600,
          ease: 'Cubic.easeOut',
          onComplete: () => particle.destroy(),
        })
      }
    })

    // Phase 3 — white flash + reveal hybrid (t=1400ms)
    this.time.delayedCall(1400, () => {
      sprA.destroy(); sprB.destroy(); lblA.destroy(); lblB.destroy()
      const flash = this.add.rectangle(0, 0, width, height, 0xffffff, 0).setOrigin(0).setDepth(70)
      this.tweens.add({ targets: flash, alpha: 0.9, duration: 80, yoyo: true, repeat: 1,
        onComplete: () => flash.destroy() })

      // Hybrid sprite — pops in and pulses
      const hybridSpr = this.add.image(cx, cy, hybridKey).setDisplaySize(120, 120).setScale(0).setDepth(65)
      this.tweens.add({ targets: hybridSpr, scaleX: 1, scaleY: 1, duration: 300, ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: hybridSpr, scaleX: 1.08, scaleY: 1.08, duration: 300, yoyo: true, repeat: 2 })
        }
      })

      // Aura glow behind hybrid
      const aura = this.add.circle(cx, cy, 70, 0x9c27b0, 0.18).setDepth(64)
      this.tweens.add({ targets: aura, scaleX: 1.3, scaleY: 1.3, alpha: 0, duration: 1200, ease: 'Cubic.easeOut' })

      // Orbiting sparkles
      for (let i = 0; i < 6; i++) {
        const spark = this.add.circle(cx + 60, cy, 4, i % 2 === 0 ? 0xe040fb : 0xffd700, 0.9).setDepth(66)
        this.tweens.add({
          targets: spark,
          angle: 360,
          radius: 60,
          alpha: 0,
          duration: 1500,
          delay: i * 120,
          ease: 'Linear',
          onComplete: () => spark.destroy(),
        })
      }

      // Text: name + complete
      const titleTxt = this.add.text(cx, cy - 90, '✦  FUSION COMPLETE  ✦', {
        fontSize: '16px', color: '#9c27b0', fontFamily: 'Georgia, serif',
      }).setOrigin(0.5).setAlpha(0).setDepth(67)
      const nameTxt = this.add.text(cx, cy + 80, spec.name, {
        fontSize: '20px', color: '#d0b0ff', fontFamily: 'Georgia, serif',
      }).setOrigin(0.5).setAlpha(0).setDepth(67)
      const subTxt = this.add.text(cx, cy + 110, 'has joined your party.', {
        fontSize: '11px', color: '#6a4a8a', fontFamily: 'monospace',
      }).setOrigin(0.5).setAlpha(0).setDepth(67)

      this.tweens.add({ targets: [titleTxt, nameTxt, subTxt], alpha: 1, duration: 500, delay: 300 })

      this.time.delayedCall(2600, () => {
        ;[overlay, hybridSpr, aura, titleTxt, nameTxt, subTxt].forEach(o => { if (o.active) o.destroy() })
        this.selectedA = null; this.selectedB = null
        this.closePanel(15 * TILE + 20, 6 * TILE + 20)
        audio.play('explore')
      })
    })
  }
}
