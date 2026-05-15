import Phaser from 'phaser'
import { gameState } from '../gameState'
import { MONSTER_LIST } from '../data/monsters'
import { audio } from '../audio/GameAudio'
import type { BattleData, MonsterSpecies } from '../types'
import {
  ensureTreeTexture, ensureRockTexture, ensurePlayerFrames,
  ensureTrainerTexture, ensureWaterTileTexture, seededRng,
  ensureMonsterFrames, ensureGateTexture, ensureChestTexture, ensureCampfireTexture,
} from '../utils/sprites'
import type { CharAppearance } from '../utils/sprites'

const TILE = 32
const MAP_COLS = 50
const MAP_ROWS = 20

const T = { GRASS: 0, TREE: 1, WATER: 2, PATH: 3, CAMP: 4, TOWN_GATE: 5, BOSS_GATE: 6, ROCK: 7 } as const
type TileType = typeof T[keyof typeof T]

interface OverworldInitData {
  result?: 'win' | 'loss' | 'ran' | 'caught'
  caughtName?: string
  fromTown?: boolean
  fromCamp?: boolean
  wasBoss?: boolean
  trainerId?: string
}

interface TrainerDef {
  id: string
  name: string
  emoji: string
  bio: string
  speciesId: string
  level: number
  col: number
  row: number
}

const OVERWORLD_TRAINERS: TrainerDef[] = [
  {
    id: 'trainer_bob', name: 'Bob', emoji: '🧔', speciesId: 'wolf', level: 2, col: 12, row: 4,
    bio: "Name's Bob. Been training Wolf packs my whole life. They say I'm too rough — I say I'm thorough. Let's see what you've got!",
  },
  {
    id: 'trainer_maya', name: 'Maya', emoji: '👩', speciesId: 'mantis', level: 3, col: 19, row: 12,
    bio: "I'm Maya, forest naturalist. My Mantis moves faster than thought itself. Most trainers never even see the strike coming. You've been warned.",
  },
  {
    id: 'trainer_rex', name: 'Rex', emoji: '🧑', speciesId: 'cobra', level: 4, col: 30, row: 4,
    bio: "Rex. I study venomous reptiles for a living. One drop of my Cobra's venom could floor an elephant. Ready to test your nerve?",
  },
  {
    id: 'trainer_nova', name: 'Nova', emoji: '👩‍🦳', speciesId: 'shark', level: 4, col: 44, row: 3,
    bio: "You made it this far? Impressive. I'm Nova — deep-sea researcher. My Great White has patrolled these waters for thirty years. This will be your toughest fight yet.",
  },
]

const CHEST_DEFS = [
  { id: 'chest_0', col:  5, row:  2, gold: 3 },
  { id: 'chest_1', col: 12, row: 15, gold: 4 },
  { id: 'chest_2', col: 17, row:  4, gold: 3 },
  { id: 'chest_3', col: 24, row: 14, gold: 5 },
  { id: 'chest_4', col: 29, row:  3, gold: 5 },
  { id: 'chest_5', col: 36, row: 14, gold: 6 },
  { id: 'chest_6', col: 44, row:  3, gold: 8 },
]

// ── Vibrant grass shades (matches the sprite-overworld reference palette) ─────
const GRASS_SHADES = [0x2f7d3f, 0x338846, 0x2b7340, 0x3a8f45, 0x2d7b38, 0x428f3f]
const GRASS_PATCHES = [0x74b83e, 0x83c447, 0x9bd95a, 0x5a9f35]

function buildMap(): TileType[][] {
  const grid: TileType[][] = Array.from({ length: MAP_ROWS }, () =>
    Array(MAP_COLS).fill(T.GRASS),
  )

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) grid[r][c] = T.TREE
    }
  }

  const plainsTrees = [
    [2, 3], [3, 3], [6, 2], [7, 2], [14, 4], [15, 4],
    [14, 10], [15, 10], [2, 13], [3, 13], [16, 2], [17, 2], [16, 13], [17, 13],
  ]
  plainsTrees.forEach(([r, c]) => {
    if (r > 0 && r < MAP_ROWS - 1 && c > 0 && c < MAP_COLS - 1) grid[r][c] = T.TREE
  })

  const forestTrees = [
    [2, 16], [3, 16], [5, 17], [6, 17], [2, 20], [3, 20], [7, 16], [8, 16],
    [11, 17], [12, 17], [13, 16], [14, 16], [6, 22], [7, 22],
    [11, 22], [12, 22], [2, 24], [3, 24],
  ]
  forestTrees.forEach(([r, c]) => {
    if (r > 0 && r < MAP_ROWS - 1 && c > 0 && c < MAP_COLS - 1) grid[r][c] = T.TREE
  })

  const rockClusters = [
    [2, 28], [3, 28], [5, 31], [6, 31], [2, 33], [3, 33], [5, 36], [6, 36],
    [11, 29], [12, 29], [13, 32], [14, 32], [11, 34], [12, 34], [14, 37], [15, 37],
    [16, 29], [17, 29], [16, 35], [17, 35],
  ]
  rockClusters.forEach(([r, c]) => {
    if (r > 0 && r < MAP_ROWS - 1 && c > 0 && c < MAP_COLS - 1) grid[r][c] = T.ROCK
  })

  const treeClusters = [
    [9, 20], [10, 20], [12, 12], [12, 13], [13, 12],
    [3, 26], [4, 26], [15, 27], [16, 27], [3, 38], [4, 38], [13, 38], [14, 38],
    [2, 42], [3, 42], [2, 43], [5, 44], [14, 42], [15, 42], [14, 43],
    [16, 45], [17, 45], [7, 47], [8, 47], [12, 46], [13, 46],
  ]
  treeClusters.forEach(([r, c]) => {
    if (r > 0 && r < MAP_ROWS - 1 && c > 0 && c < MAP_COLS - 1) grid[r][c] = T.TREE
  })

  for (let r = 13; r <= 17; r++) for (let c = 17; c <= 23; c++) grid[r][c] = T.WATER

  for (let r = 7; r <= 12; r++) {
    for (let c = 5; c <= 12; c++) {
      grid[r][c] = (r === 7 || r === 12 || c === 5 || c === 12) ? T.PATH : T.CAMP
    }
  }

  for (let r = 2; r <= 6; r++)              { grid[r][8] = T.PATH; grid[r][9] = T.PATH }
  for (let r = 13; r <= MAP_ROWS - 2; r++) { grid[r][8] = T.PATH; grid[r][9] = T.PATH }
  for (let c = 13; c <= MAP_COLS - 2; c++) { grid[9][c] = T.PATH; grid[10][c] = T.PATH }

  grid[9][25]  = T.TOWN_GATE; grid[10][25] = T.TOWN_GATE
  grid[9][40]  = T.BOSS_GATE; grid[10][40] = T.BOSS_GATE

  for (let r = 7; r <= 12; r++) for (let c = 42; c <= 47; c++) grid[r][c] = T.CAMP
  for (let c = 42; c <= 47; c++) { grid[6][c] = T.TREE; grid[13][c] = T.TREE }
  for (let r = 6; r <= 13; r++) { grid[r][41] = T.TREE; grid[r][48] = T.TREE }
  grid[9][41] = T.PATH; grid[10][41] = T.PATH
  grid[9][48] = T.PATH; grid[10][48] = T.PATH
  for (let c = 42; c <= 47; c++) { grid[9][c] = T.PATH; grid[10][c] = T.PATH }

  return grid
}

export class OverworldScene extends Phaser.Scene {
  private map!: TileType[][]
  private px = 0
  private py = 0
  private playerContainer!: Phaser.GameObjects.Container
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd!: { up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key }
  private grassDist = 0
  private encounterLocked = false
  private hudParty!: Phaser.GameObjects.Text
  private startX = 0
  private startY = 0
  private trainerObjects: Array<{ container: Phaser.GameObjects.Container; x: number; y: number; def: TrainerDef }> = []
  private chestObjects: Array<{ sprite: Phaser.GameObjects.Image; x: number; y: number; id: string; gold: number }> = []
  private keyE!: Phaser.Input.Keyboard.Key
  private keyI!: Phaser.Input.Keyboard.Key
  private campHintText!: Phaser.GameObjects.Text
  private itemPanelOpen = false
  private itemPanelContainer!: Phaser.GameObjects.Container
  private playerSprite!: Phaser.GameObjects.Image
  private playerFrames!: [string, string, string, string]
  private walkStep = 0
  private walkDist = 0
  private followerContainer!: Phaser.GameObjects.Container
  private followerSprite!: Phaser.GameObjects.Image
  private followerFrameKeys: [string, string] = ['', '']
  private followerFrameIdx = 0
  private followerPos = { x: 0, y: 0 }
  private followerTrail: { x: number; y: number }[] = []

  constructor() { super('OverworldScene') }

  init(data: OverworldInitData) {
    this.encounterLocked = false
    this.grassDist = 0
    this.trainerObjects = []
    this.chestObjects = []

    if (data?.fromTown) {
      this.startX = 27 * TILE + 16; this.startY = 9 * TILE + 16
    } else if (data?.wasBoss) {
      this.startX = 38 * TILE + 16; this.startY = 9 * TILE + 16
    } else if (data?.trainerId && gameState.lastOverworldPos) {
      this.startX = gameState.lastOverworldPos.x
      this.startY = gameState.lastOverworldPos.y
    } else if (data?.fromCamp) {
      this.startX = 9 * TILE + 16; this.startY = 11 * TILE + 16
    } else {
      this.startX = 9 * TILE + 16; this.startY = 10 * TILE + 16
    }

    if (data?.result) this.time.delayedCall(100, () => this.showResult(data))
  }

  create() {
    audio.play('explore')

    // Pre-generate all sprite textures
    ensureTreeTexture(this)
    ensureRockTexture(this)
    ensureWaterTileTexture(this)
    ensureGateTexture(this, 'town')
    ensureGateTexture(this, 'boss')
    ensureChestTexture(this)
    ensureCampfireTexture(this)
    const ch = gameState.character
    const playerAppearance: CharAppearance = {
      hatColor:    ch?.hatColor    ?? ch?.color ?? 0x2d8a3e,
      outfitColor: ch?.color       ?? 0x2d8a3e,
      hairColor:   ch?.hairColor   ?? 0x1a0800,
      skinTone:    ch?.skinTone    ?? 0xd4a878,
    }
    this.playerFrames = ensurePlayerFrames(this, playerAppearance)
    OVERWORLD_TRAINERS.forEach(t => ensureTrainerTexture(this, t.id))

    this.map = buildMap()
    this.drawMap()

    this.px = this.startX
    this.py = this.startY

    this.playerContainer = this.buildPlayer()
    this.playerContainer.setPosition(this.px, this.py)

    this.followerContainer = this.buildFollower()
    this.followerPos = { x: this.px - TILE, y: this.py }
    this.followerTrail = Array(18).fill(null).map(() => ({ x: this.px - TILE, y: this.py }))
    this.followerContainer.setPosition(this.followerPos.x, this.followerPos.y)

    const mapW = MAP_COLS * TILE
    const mapH = MAP_ROWS * TILE
    this.cameras.main.setBounds(0, 0, mapW, mapH)
    this.cameras.main.startFollow(this.playerContainer, true, 0.12, 0.12)

    this.cursors = this.input.keyboard!.createCursorKeys()
    this.wasd = {
      up:    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down:  this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left:  this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    }
    this.keyE = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.keyI = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.I)

    const { width: w, height: h } = this.scale
    this.campHintText = this.add.text(w / 2, h - 18, '[ E ] — Enter Camp', {
      fontSize: '11px', color: '#c8a020', fontFamily: 'monospace',
    }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(22).setVisible(false)

    this.add.text(16, h - 18, '[ I ] Items', {
      fontSize: '10px', color: '#2a5a2a', fontFamily: 'monospace',
    }).setOrigin(0, 1).setScrollFactor(0).setDepth(22)

    this.itemPanelContainer = this.add.container(0, 0).setDepth(50).setVisible(false)

    this.buildHUD()
    this.addMapLabels()
    this.addTrainers()
    this.addTreasureChests()
    this.addScreenVignette()
  }

  // ── Map ───────────────────────────────────────────────────────────────────────

  private drawMap() {
    const rng = seededRng(2024)

    // ── Static terrain via a single Graphics object ───────────────────────────
    const terrain = this.add.graphics().setDepth(0)

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const type = this.map[r][c]
        const x = c * TILE
        const y = r * TILE
        const rand = rng()

        switch (type) {
          case T.GRASS:
          case T.TREE:
          case T.ROCK: {
            // Varied grass base for all three — rocks/trees have grass underneath
            const col = GRASS_SHADES[Math.floor(rand * GRASS_SHADES.length)]
            terrain.fillStyle(col)
            terrain.fillRect(x, y, TILE, TILE)
            if (rand < 0.42) {
              const gx = x + Math.floor(rng() * 22) + 4
              const gy = y + Math.floor(rng() * 20) + 6
              const pcol = GRASS_PATCHES[Math.floor(rng() * GRASS_PATCHES.length)]
              terrain.fillStyle(pcol, 0.72)
              terrain.fillRect(gx, gy, 7, 3)
              terrain.fillRect(gx + 2, gy - 3, 3, 3)
              terrain.fillStyle(0x1e5d30, 0.55)
              terrain.fillRect(gx - 2, gy + 3, 8, 2)
            }
            if (rand > 0.72) {
              const hx = x + Math.floor(rng() * 23) + 3
              const hy = y + Math.floor(rng() * 23) + 3
              terrain.fillStyle(0xb9ea64, 0.55)
              terrain.fillRect(hx, hy, 3, 3)
              terrain.fillRect(hx + 3, hy + 1, 3, 2)
            }
            if (rand > 0.86) {
              const fx = x + Math.floor(rng() * 22) + 5
              const fy = y + Math.floor(rng() * 20) + 6
              terrain.fillStyle(0xf7f6d1, 0.9)
              terrain.fillRect(fx, fy, 2, 2)
              terrain.fillRect(fx + 5, fy + 4, 2, 2)
              terrain.fillStyle(0xf2c74d, 0.85)
              terrain.fillRect(fx + 2, fy + 6, 2, 2)
            }
            break
          }

          case T.WATER: {
            terrain.fillStyle(0x1a7ac8)
            terrain.fillRect(x, y, TILE, TILE)
            break
          }

          case T.PATH: {
            terrain.fillStyle(0x8d7b72)
            terrain.fillRect(x, y, TILE, TILE)
            terrain.fillStyle(0xb2a39c, 0.55)
            terrain.fillRect(x + 2, y + 2, TILE - 4, TILE - 4)
            // Pebble dots
            for (let p = 0; p < 3; p++) {
              terrain.fillStyle(0x5c5558, 0.65)
              terrain.fillRect(x + Math.floor(rng() * 26) + 3, y + Math.floor(rng() * 26) + 3, 2, 2)
            }
            break
          }

          case T.CAMP: {
            terrain.fillStyle(0x73502b)
            terrain.fillRect(x, y, TILE, TILE)
            // Plank lines
            terrain.fillStyle(0x402510, 0.5)
            terrain.fillRect(x, y + 8, TILE, 1)
            terrain.fillRect(x, y + 16, TILE, 1)
            terrain.fillRect(x, y + 24, TILE, 1)
            terrain.fillStyle(0x8a6030, 0.3)
            terrain.fillRect(x + 1, y, 1, TILE)
            break
          }

          case T.TOWN_GATE: {
            terrain.fillStyle(0xb09870)
            terrain.fillRect(x, y, TILE, TILE)
            break
          }

          case T.BOSS_GATE: {
            terrain.fillStyle(0x3a0808)
            terrain.fillRect(x, y, TILE, TILE)
            terrain.fillStyle(0x7a0000, 0.25)
            terrain.fillRect(x + 2, y + 2, TILE - 4, TILE - 4)
            break
          }
        }
      }
    }

    // ── Water tile pattern overlay ────────────────────────────────────────────
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.map[r][c] !== T.WATER) continue
        const x = c * TILE
        const y = r * TILE
        this.add.image(x, y, 'spr_water_tile').setOrigin(0).setDepth(1)
      }
    }
    const waterEdges = this.add.graphics().setDepth(2)
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.map[r][c] !== T.WATER) continue
        const x = c * TILE
        const y = r * TILE
        const open = (rr: number, cc: number) =>
          rr < 0 || rr >= MAP_ROWS || cc < 0 || cc >= MAP_COLS || this.map[rr][cc] !== T.WATER
        waterEdges.fillStyle(0x103a42, 0.82)
        if (open(r - 1, c)) waterEdges.fillRect(x, y, TILE, 3)
        if (open(r + 1, c)) waterEdges.fillRect(x, y + TILE - 3, TILE, 3)
        if (open(r, c - 1)) waterEdges.fillRect(x, y, 3, TILE)
        if (open(r, c + 1)) waterEdges.fillRect(x + TILE - 3, y, 3, TILE)
        waterEdges.fillStyle(0xd5f5ff, 0.58)
        if (open(r - 1, c)) waterEdges.fillRect(x + 3, y + 3, TILE - 6, 2)
        if (open(r, c - 1)) waterEdges.fillRect(x + 3, y + 3, 2, TILE - 6)
      }
    }

    // ── Tree sprites (conical pine, taller than 1 tile) ───────────────────────
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.map[r][c] !== T.TREE) continue
        const cx = c * TILE + TILE / 2
        const cy = r * TILE + TILE - 2  // align bottom of sprite to tile bottom
        this.add.image(cx, cy, 'spr_tree')
          .setOrigin(0.5, 1)
          .setDepth(3 + cy * 0.0001)  // Y-based micro-sort between trees
      }
    }

    // ── Rock sprites ──────────────────────────────────────────────────────────
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.map[r][c] !== T.ROCK) continue
        const cx = c * TILE + TILE / 2
        const cy = r * TILE + TILE / 2 + 4
        this.add.image(cx, cy, 'spr_rock').setOrigin(0.5, 0.75).setDepth(3)
      }
    }

    // ── Animated water shimmer ────────────────────────────────────────────────
    this.addWaterShimmer()

    // ── Campfire glow ─────────────────────────────────────────────────────────
    this.addCampfireGlow()

    // ── Gate icons ────────────────────────────────────────────────────────────
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const type = this.map[r][c]
        const cx = c * TILE + TILE / 2
        const cy = r * TILE + TILE / 2
        if (type === T.TOWN_GATE) {
          this.add.image(cx, cy + 2, 'spr_gate_town').setOrigin(0.5).setDepth(5)
        }
        if (type === T.BOSS_GATE) {
          const glow = this.add.circle(cx, cy, 18, 0xdd0000, 0.12).setDepth(4)
          this.tweens.add({ targets: glow, alpha: 0.28, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
          this.add.image(cx, cy + 2, 'spr_gate_boss').setOrigin(0.5).setDepth(5)
        }
      }
    }
  }

  private addWaterShimmer() {
    const lakeLeft = 17 * TILE
    const lakeTop  = 13 * TILE
    const lakeW    = 7  * TILE
    const lakeH    = 5  * TILE

    for (let i = 0; i < 24; i++) {
      const sx = lakeLeft + 8 + Math.random() * (lakeW - 16)
      const sy = lakeTop  + 6 + Math.random() * (lakeH - 12)
      const shimmer = this.add.rectangle(sx, sy, 14 + Math.random() * 10, 2, 0xb0e0ff, 0.0).setDepth(2)

      this.tweens.add({
        targets: shimmer,
        alpha: 0.45,
        x: sx + 18,
        duration: 1800 + Math.random() * 1200,
        delay: Math.random() * 3000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    }
  }

  private addCampfireGlow() {
    const fx = 8 * TILE + TILE / 2
    const fy = 9 * TILE + TILE / 2

    const glow = this.add.circle(fx, fy, 30, 0xff7700, 0.12).setDepth(5)
    this.tweens.add({
      targets: glow,
      scaleX: 1.35, scaleY: 1.35,
      alpha: 0.04,
      duration: 650,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    })

    this.add.image(fx, fy + 4, 'spr_campfire').setOrigin(0.5).setDepth(6)
    this.add.text(fx, fy + 18, 'campfire', {
      fontSize: '7px', color: '#b07820', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(6)

    // Ember particles
    for (let e = 0; e < 6; e++) this.spawnEmber(fx, fy, e * 350)
  }

  private spawnEmber(baseX: number, baseY: number, delay: number) {
    const col = Math.random() < 0.5 ? 0xff8800 : 0xffcc00
    const ember = this.add.circle(
      baseX + (Math.random() - 0.5) * 12,
      baseY - 2,
      1.5, col, 0.85,
    ).setDepth(7)

    this.time.delayedCall(delay, () => {
      const loop = () => {
        ember.setPosition(baseX + (Math.random() - 0.5) * 12, baseY - 2)
        ember.setAlpha(0.85)
        this.tweens.add({
          targets: ember,
          y: ember.y - 30 - Math.random() * 20,
          x: ember.x + (Math.random() - 0.5) * 14,
          alpha: 0,
          duration: 900 + Math.random() * 600,
          ease: 'Cubic.easeOut',
          onComplete: () => this.time.delayedCall(Math.random() * 400, loop),
        })
      }
      loop()
    })
  }

  // ── Map labels ────────────────────────────────────────────────────────────────

  private addMapLabels() {
    const label = (x: number, y: number, text: string, color: string) =>
      this.add.text(x, y, text, {
        fontSize: '9px', color, fontFamily: 'monospace', letterSpacing: 2,
      }).setOrigin(0.5).setDepth(6)

    label(7  * TILE + 16, 2.5 * TILE, 'PLAINS',      '#72cc40')
    label(8.5 * TILE + 16, 6.5 * TILE, 'BASE CAMP',  '#d4a040')
    label(20 * TILE + 16, 2.5 * TILE, 'FOREST',      '#4aaa28')
    label(20 * TILE,      15.5 * TILE, '~LAKE~',      '#60c0f0')
    label(33 * TILE,       2.5 * TILE, 'ROCKY VALE',  '#c0b090')

    this.add.text(25 * TILE + TILE / 2, 8 * TILE, '🏕 OUTPOST', {
      fontSize: '9px', color: '#e0c070', fontFamily: 'monospace', letterSpacing: 1,
    }).setOrigin(0.5).setDepth(6)
    this.add.text(25 * TILE + TILE / 2, 8 * TILE + 14, '→ enter', {
      fontSize: '8px', color: '#a09050', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(6)

    this.add.text(40 * TILE + TILE / 2, 8 * TILE, '⚠ DANGER', {
      fontSize: '9px', color: '#ee5555', fontFamily: 'monospace', letterSpacing: 1,
    }).setOrigin(0.5).setDepth(6)
    this.add.text(40 * TILE + TILE / 2, 8 * TILE + 14, 'boss ahead', {
      fontSize: '8px', color: '#aa3333', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(6)
  }

  // ── Trainers ──────────────────────────────────────────────────────────────────

  private addTrainers() {
    OVERWORLD_TRAINERS.forEach(def => {
      const x = def.col * TILE + TILE / 2
      const y = def.row * TILE + TILE / 2
      const defeated = gameState.defeatedTrainers.includes(def.id)

      const container = this.add.container(x, y).setDepth(9)

      if (!defeated) {
        // Shadow at ground
        container.add(this.add.ellipse(0, 2, 20, 6, 0x000000, 0.22))
        // Sprite — origin at feet, display sized to match player
        const sprite = this.add.image(0, 0, `spr_${def.id}`)
          .setDisplaySize(24, 36)
          .setOrigin(0.5, 1.0)
        container.add(sprite)
        // Gentle idle bounce
        this.tweens.add({
          targets: sprite,
          y: -3,
          duration: 900 + Math.random() * 400,
          yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
          delay: Math.random() * 800,
        })
        // Name label (above head)
        container.add(this.add.text(0, -40, def.name, {
          fontSize: '8px', color: '#e0d0a0', fontFamily: 'monospace',
          stroke: '#000', strokeThickness: 3,
        }).setOrigin(0.5))
        // Sword icon
        container.add(this.add.text(0, -52, '⚔', { fontSize: '9px' }).setOrigin(0.5))
      } else {
        container.add(this.add.text(0, 0, '😑', { fontSize: '14px' }).setOrigin(0.5))
        container.add(this.add.text(0, -20, def.name, {
          fontSize: '7px', color: '#607060', fontFamily: 'monospace',
        }).setOrigin(0.5))
      }

      this.trainerObjects.push({ container, x, y, def })
    })
  }

  private checkTrainers() {
    if (this.encounterLocked) return
    for (const t of this.trainerObjects) {
      if (gameState.defeatedTrainers.includes(t.def.id)) continue
      const dx = this.px - t.x, dy = this.py - t.y
      if (dx * dx + dy * dy < 38 * 38) { this.triggerTrainer(t.def); return }
    }
  }

  private triggerTrainer(def: TrainerDef) {
    this.encounterLocked = true
    gameState.lastOverworldPos = { x: this.px, y: this.py }
    const { width, height } = this.scale

    const boxH = 110
    const boxY = height - boxH
    const dlgBg  = this.add.rectangle(0, boxY, width, boxH, 0x060a10, 0.95).setOrigin(0).setScrollFactor(0).setDepth(40)
    const badge   = this.add.rectangle(18, boxY + 14, def.name.length * 8 + 18, 22, 0x1a3a5a).setOrigin(0).setScrollFactor(0).setDepth(41)
    const nameTxt = this.add.text(27, boxY + 25, def.name, {
      fontSize: '11px', color: '#e8e4d4', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(41)
    const bodyTxt = this.add.text(16, boxY + 44, def.bio, {
      fontSize: '11px', color: '#b8c8d8', fontFamily: 'monospace',
      wordWrap: { width: width - 32 }, lineSpacing: 3,
    }).setScrollFactor(0).setDepth(41)
    const hintTxt = this.add.text(width - 14, boxY + boxH - 10, '▶ battle starting...', {
      fontSize: '8px', color: '#3a5a7a', fontFamily: 'monospace',
    }).setOrigin(1, 1).setScrollFactor(0).setDepth(41)

    this.time.delayedCall(2800, () => {
      ;[dlgBg, badge, nameTxt, bodyTxt, hintTxt].forEach(o => o.destroy())
      const flash = this.add.rectangle(this.px, this.py, width * 2, height * 2, 0x0044ff, 0).setDepth(30)
      this.tweens.add({
        targets: flash, alpha: 0.35, duration: 100, yoyo: true, repeat: 3,
        onComplete: () => {
          audio.play('battle')
          const data: BattleData = {
            wildSpeciesId: def.speciesId, wildLevel: def.level,
            from: 'overworld', isTrainer: true, trainerName: def.name, trainerId: def.id,
          }
          this.scene.start('BattleScene', data)
        },
      })
    })
  }

  // ── Treasure chests ───────────────────────────────────────────────────────────

  private addTreasureChests() {
    CHEST_DEFS.forEach(ch => {
      if (gameState.collectedChests.includes(ch.id)) return
      const x = ch.col * TILE + TILE / 2
      const y = ch.row * TILE + TILE / 2
      const sprite = this.add.image(x, y + 4, 'spr_chest').setOrigin(0.5).setDepth(8)
      this.chestObjects.push({ sprite, x, y, id: ch.id, gold: ch.gold })
    })
  }

  private checkChests() {
    for (const ch of this.chestObjects) {
      if (gameState.collectedChests.includes(ch.id)) continue
      const dx = this.px - ch.x, dy = this.py - ch.y
      if (dx * dx + dy * dy < 28 * 28) {
        gameState.collectedChests.push(ch.id)
        gameState.inventory.coins += ch.gold
        ch.sprite.setVisible(false)
        const sparkle = this.add.graphics().setDepth(9)
        sparkle.fillStyle(0xf8e878, 1)
        sparkle.fillRect(ch.x - 5, ch.y - 5, 3, 3)
        sparkle.fillRect(ch.x + 4, ch.y - 2, 2, 2)
        sparkle.fillRect(ch.x - 1, ch.y + 4, 2, 2)
        this.tweens.add({
          targets: sparkle, y: sparkle.y - 16, alpha: 0,
          duration: 600, ease: 'Cubic.easeOut', onComplete: () => sparkle.destroy(),
        })
        this.showChestPickup(ch.gold)
      }
    }
  }

  private showChestPickup(gold: number) {
    const { width } = this.scale
    const txt = this.add.text(width / 2, 80, `+${gold} 🪙  found in chest!`, {
      fontSize: '14px', color: '#c8a020', fontFamily: 'monospace',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(25).setAlpha(0)
    this.tweens.add({ targets: txt, alpha: 1, duration: 200 })
    this.time.delayedCall(1500, () =>
      this.tweens.add({ targets: txt, alpha: 0, duration: 400, onComplete: () => txt.destroy() }))
  }

  // ── Biome encounter pool ──────────────────────────────────────────────────────

  private getEncounterPool(): MonsterSpecies[] {
    const col = Math.floor(this.px / TILE)
    if (this.nearTileType(T.WATER, 4)) {
      const fish = MONSTER_LIST.filter(m => m.type === 'Fish')
      if (fish.length) return fish
    }
    if (col >= 28 && col <= 38) {
      if (Math.random() < 0.2) return MONSTER_LIST.filter(m => m.type === 'Plant')
      const rept = MONSTER_LIST.filter(m => m.type === 'Reptile')
      return rept.length ? rept : MONSTER_LIST
    }
    if (col >= 16 && col <= 24) {
      if (Math.random() < 0.2) return MONSTER_LIST.filter(m => m.type === 'Plant')
      const bugs = MONSTER_LIST.filter(m => m.type === 'Insect')
      return bugs.length ? bugs : MONSTER_LIST
    }
    if (col <= 15) {
      if (Math.random() < 0.2) return MONSTER_LIST.filter(m => m.type === 'Plant')
      const mam = MONSTER_LIST.filter(m => m.type === 'Mammal')
      return mam.length ? mam : MONSTER_LIST
    }
    return MONSTER_LIST
  }

  private nearTileType(tileType: TileType, radius: number): boolean {
    const col = Math.floor(this.px / TILE)
    const row = Math.floor(this.py / TILE)
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const r = row + dr, c = col + dc
        if (r >= 0 && r < MAP_ROWS && c >= 0 && c < MAP_COLS && this.map[r][c] === tileType) return true
      }
    }
    return false
  }

  // ── Player ────────────────────────────────────────────────────────────────────

  private buildPlayer(): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0).setDepth(10)

    // Shadow at ground level
    container.add(this.add.ellipse(0, 2, 20, 6, 0x000000, 0.25))

    // Character sprite — origin at feet so it stands on ground
    this.playerSprite = this.add.image(0, 0, this.playerFrames[0])
      .setDisplaySize(24, 36)
      .setOrigin(0.5, 1.0)
    container.add(this.playerSprite)

    return container
  }

  private buildFollower(): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0).setDepth(9)
    if (gameState.party.length === 0) return container

    const mon = gameState.party[0]
    this.followerFrameKeys = ensureMonsterFrames(this, mon.species)

    container.add(this.add.ellipse(0, 4, 22, 6, 0x000000, 0.18))
    this.followerSprite = this.add.image(0, 0, this.followerFrameKeys[0])
      .setDisplaySize(28, 28)
      .setOrigin(0.5, 1.0)
    container.add(this.followerSprite)

    // Cycle 2-frame idle animation
    this.time.addEvent({
      delay: 400,
      callback: () => {
        if (!this.followerSprite?.active) return
        this.followerFrameIdx = (this.followerFrameIdx + 1) % 2
        this.followerSprite.setTexture(this.followerFrameKeys[this.followerFrameIdx])
      },
      loop: true,
    })
    return container
  }

  // ── HUD ───────────────────────────────────────────────────────────────────────

  private buildHUD() {
    const { width } = this.scale
    const name = gameState.character?.name ?? 'Researcher'

    this.add.rectangle(0, 0, width, 36, 0x000000, 0.65).setOrigin(0).setScrollFactor(0).setDepth(20)
    this.add.text(16, 10, name, {
      fontSize: '13px', color: '#8fc88f', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(21)

    this.hudParty = this.add.text(width / 2, 10, `Party: ${gameState.party.length}/6`, {
      fontSize: '11px', color: '#527a52', fontFamily: 'monospace',
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(21)

    const stats = this.add.text(width - 16, 10, '', {
      fontSize: '11px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(21)

    const updateStats = () => {
      stats.setText(`Caught: ${gameState.caughtTotal}  Coins: ${gameState.inventory.coins}`)
      this.hudParty.setText(`Party: ${gameState.party.length}/6`)
    }
    updateStats()
    this.time.addEvent({ delay: 600, loop: true, callback: updateStats })
  }

  // ── Screen vignette ───────────────────────────────────────────────────────────

  private addScreenVignette() {
    const { width, height } = this.scale
    const key = 'spr_vignette'
    if (!this.textures.exists(key)) {
      const S = Math.max(width, height)
      const t = this.textures.createCanvas(key, width, height)
      if (t) {
        const canvas = t.getSourceImage() as HTMLCanvasElement
        const ctx = canvas.getContext('2d')!
        const grad = ctx.createRadialGradient(width / 2, height / 2, S * 0.3, width / 2, height / 2, S * 0.75)
        grad.addColorStop(0, 'rgba(0,0,0,0)')
        grad.addColorStop(1, 'rgba(0,0,0,0.42)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, width, height)
        t.refresh()
      }
    }
    this.add.image(width / 2, height / 2, key).setScrollFactor(0).setDepth(19).setAlpha(0.85)
  }

  // ── Update loop ───────────────────────────────────────────────────────────────

  update() {
    if (this.itemPanelOpen) {
      if (Phaser.Input.Keyboard.JustDown(this.keyI)) this.closeItemPanel()
      return
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyI)) { this.openItemPanel(); return }
    if (this.encounterLocked) return

    const speed = 2
    let vx = 0, vy = 0

    if (this.cursors.left.isDown  || this.wasd.left.isDown)  vx = -speed
    if (this.cursors.right.isDown || this.wasd.right.isDown) vx =  speed
    if (this.cursors.up.isDown    || this.wasd.up.isDown)    vy = -speed
    if (this.cursors.down.isDown  || this.wasd.down.isDown)  vy =  speed

    if (vx !== 0 || vy !== 0) {
      const nx = this.px + vx, ny = this.py + vy
      if (this.canMoveTo(nx, this.py)) this.px = nx
      if (this.canMoveTo(this.px, ny)) this.py = ny
      this.playerContainer.setPosition(this.px, this.py)

      // Record trail for follower
      this.followerTrail.push({ x: this.px, y: this.py })
      if (this.followerTrail.length > 18) this.followerTrail.shift()
      const trailPos = this.followerTrail[0]
      this.followerPos.x = trailPos.x
      this.followerPos.y = trailPos.y
      this.followerContainer.setPosition(this.followerPos.x, this.followerPos.y)

      // Walk animation: cycle through [idle, step-left, idle, step-right]
      this.walkDist += Math.abs(vx) + Math.abs(vy)
      if (this.walkDist >= 10) {
        this.walkDist = 0
        this.walkStep = (this.walkStep + 1) % 4
        this.playerSprite.setTexture(this.playerFrames[this.walkStep])
      }

      const curTile = this.tileAt(this.px, this.py)

      if (curTile === T.TOWN_GATE) {
        this.encounterLocked = true
        this.cameras.main.fadeOut(300, 0, 0, 0)
        this.time.delayedCall(320, () => this.scene.start('TownScene'))
        return
      }

      if (curTile === T.BOSS_GATE) {
        if (!gameState.bossDefeated) this.triggerBoss()
        return
      }

      if (curTile === T.GRASS) {
        this.grassDist += Math.abs(vx) + Math.abs(vy)
        if (this.grassDist >= 128) {
          this.grassDist = 0
          if (Math.random() < 0.2) { this.triggerEncounter(); return }
        }
      } else {
        this.grassDist = 0
      }

      this.checkTrainers()
      this.checkChests()
    }

    if (vx === 0 && vy === 0) {
      this.walkDist = 0
      if (this.walkStep !== 0) { this.walkStep = 0; this.playerSprite.setTexture(this.playerFrames[0]) }
    }

    const campX = 8 * TILE + TILE / 2
    const campY = 9 * TILE + TILE / 2
    const cdx = this.px - campX, cdy = this.py - campY
    const nearCamp = cdx * cdx + cdy * cdy < 72 * 72
    this.campHintText.setVisible(nearCamp)
    if (nearCamp && Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.encounterLocked = true
      this.cameras.main.fadeOut(200, 0, 0, 0)
      this.time.delayedCall(220, () => this.scene.start('CampScene'))
    }
  }

  // ── Collision ─────────────────────────────────────────────────────────────────

  private canMoveTo(x: number, y: number): boolean {
    const margin = 10
    return [[x - margin, y - margin], [x + margin, y - margin],
            [x - margin, y + margin], [x + margin, y + margin]].every(([cx, cy]) => {
      const t = this.tileAt(cx, cy)
      return t !== T.TREE && t !== T.WATER && t !== T.ROCK && t !== undefined
    })
  }

  private tileAt(x: number, y: number): TileType | undefined {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE)
    if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) return undefined
    return this.map[r][c]
  }

  // ── Encounters ────────────────────────────────────────────────────────────────

  private getWildLevel(): number {
    const col = Math.floor(this.px / TILE)
    if (col < 26) return 1 + Math.floor(Math.random() * 2)
    if (col < 40) return 2 + Math.floor(Math.random() * 3)
    return 4 + Math.floor(Math.random() * 3)
  }

  private triggerEncounter() {
    this.encounterLocked = true
    const { width, height } = this.scale
    const flash = this.add.rectangle(this.px, this.py, width * 2, height * 2, 0xffffff, 0).setDepth(30)
    this.tweens.add({
      targets: flash, alpha: 0.7, duration: 80, yoyo: true, repeat: 3,
      onComplete: () => {
        const pool = this.getEncounterPool()
        const wild = pool[Math.floor(Math.random() * pool.length)]
        audio.play('battle')
        const data: BattleData = { wildSpeciesId: wild.id, wildLevel: this.getWildLevel(), from: 'overworld' }
        this.scene.start('BattleScene', data)
      },
    })
  }

  private triggerBoss() {
    this.encounterLocked = true
    const { width, height } = this.scale
    const flash = this.add.rectangle(this.px, this.py, width * 2, height * 2, 0xff0000, 0).setDepth(30)
    this.tweens.add({
      targets: flash, alpha: 0.5, duration: 100, yoyo: true, repeat: 5,
      onComplete: () => {
        audio.play('boss')
        const data: BattleData = { wildSpeciesId: 'giant_bear', wildLevel: 8, from: 'overworld', isBoss: true }
        this.scene.start('BattleScene', data)
      },
    })
  }

  // ── Items panel ───────────────────────────────────────────────────────────────

  private openItemPanel() {
    this.itemPanelOpen = true
    this.itemPanelContainer.removeAll(true)
    this.itemPanelContainer.setVisible(true)

    const { width, height } = this.scale
    const cx = width / 2
    const inv = gameState.inventory

    const pa = (obj: Phaser.GameObjects.GameObject) => { this.itemPanelContainer.add(obj); return obj }

    pa(this.add.rectangle(0, 0, width, height, 0x000000, 0.80).setOrigin(0))
    pa(this.add.rectangle(cx, height / 2, 480, 420, 0x060e06).setStrokeStyle(1, 0x2a5a1a))
    pa(this.add.text(cx, height / 2 - 190, 'ITEMS', {
      fontSize: '15px', color: '#c8a020', fontFamily: 'monospace', letterSpacing: 4,
    }).setOrigin(0.5))
    pa(this.add.rectangle(cx, height / 2 - 172, 440, 1, 0x2a4a1a))

    const potLbl = pa(this.add.text(cx, height / 2 - 152, `Potions: ${inv.potions}`, {
      fontSize: '12px', color: inv.potions > 0 ? '#8fc88f' : '#444', fontFamily: 'monospace',
    }).setOrigin(0.5)) as Phaser.GameObjects.Text

    pa(this.add.text(cx, height / 2 - 130, 'Select a monster to use a potion on:', {
      fontSize: '10px', color: '#3a5a3a', fontFamily: 'monospace',
    }).setOrigin(0.5))
    pa(this.add.rectangle(cx, height / 2 - 116, 440, 1, 0x1a3a1a))

    const party = gameState.party
    party.forEach((mon, i) => {
      const row = Math.floor(i / 2)
      const col = i % 2
      const bx = cx - 110 + col * 220
      const by = height / 2 - 90 + row * 76

      const full = mon.currentHp >= mon.maxHp
      const canHeal = !full && inv.potions > 0
      const fill = canHeal ? 0x0d2a0d : 0x0a0a0a
      const stroke = canHeal ? 0x2a5a2a : 0x1a1a1a

      const bg = pa(this.add.rectangle(bx, by, 200, 62, fill).setStrokeStyle(1, stroke)) as Phaser.GameObjects.Rectangle
      pa(this.add.text(bx - 80, by - 14, mon.species.name, {
        fontSize: '12px', color: canHeal ? '#d4f1d4' : '#555', fontFamily: 'monospace',
      }).setOrigin(0, 0.5))
      pa(this.add.text(bx - 80, by + 3, `Lv.${mon.level}  ${mon.species.type}`, {
        fontSize: '9px', color: '#3a5a3a', fontFamily: 'monospace',
      }).setOrigin(0, 0.5))

      const hpFrac = Math.max(0, mon.currentHp / mon.maxHp)
      const barW = 130
      pa(this.add.rectangle(bx - 80, by + 18, barW, 6, 0x0a150a).setOrigin(0, 0.5))
      const hpColor = hpFrac > 0.5 ? 0x4caf50 : hpFrac > 0.25 ? 0xffb300 : 0xf44336
      pa(this.add.rectangle(bx - 80, by + 18, Math.max(0, hpFrac * barW), 6, hpColor).setOrigin(0, 0.5))
      const hpTxt = pa(this.add.text(bx + 60, by + 18, `${mon.currentHp}/${mon.maxHp}`, {
        fontSize: '9px', color: '#527a52', fontFamily: 'monospace',
      }).setOrigin(1, 0.5)) as Phaser.GameObjects.Text

      if (canHeal) {
        bg.setInteractive()
        bg.on('pointerover', () => bg.setFillStyle(0x1a3a1a))
        bg.on('pointerout',  () => bg.setFillStyle(fill))
        bg.on('pointerdown', () => {
          if (inv.potions <= 0 || mon.currentHp >= mon.maxHp) return
          const healed = Math.min(60, mon.maxHp - mon.currentHp)
          mon.currentHp += healed
          inv.potions--
          potLbl.setText(`Potions: ${inv.potions}`)
          hpTxt.setText(`${mon.currentHp}/${mon.maxHp}`)
          // Rebuild panel to reflect updated state
          this.closeItemPanel()
          this.openItemPanel()
        })
      } else if (full) {
        pa(this.add.text(bx + 50, by - 5, 'Full', { fontSize: '9px', color: '#4caf50', fontFamily: 'monospace' }).setOrigin(1, 0.5))
      }
    })

    pa(this.add.rectangle(cx, height / 2 + 175, 440, 1, 0x1a3a1a))
    pa(this.add.text(cx, height / 2 + 195, '[ I ] to close', {
      fontSize: '9px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(0.5))

    const cBg = pa(this.add.rectangle(cx, height / 2 + 180, 140, 32, 0x0a0e0a).setStrokeStyle(1, 0x2a3a1a).setInteractive()) as Phaser.GameObjects.Rectangle
    const cLbl = pa(this.add.text(cx, height / 2 + 180, '× Close', { fontSize: '12px', color: '#6a7a6a', fontFamily: 'monospace' }).setOrigin(0.5)) as Phaser.GameObjects.Text
    cBg.on('pointerover', () => { cBg.setFillStyle(0x1a2a1a); cLbl.setColor('#c8d4c8') })
    cBg.on('pointerout',  () => { cBg.setFillStyle(0x0a0e0a); cLbl.setColor('#6a7a6a') })
    cBg.on('pointerdown', () => this.closeItemPanel())
  }

  private closeItemPanel() {
    this.itemPanelOpen = false
    this.itemPanelContainer.removeAll(true)
    this.itemPanelContainer.setVisible(false)
  }

  // ── Result banner ─────────────────────────────────────────────────────────────

  private showBossNote() {
    const { width, height } = this.scale
    gameState.inventory.coins += 10

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.94)
      .setScrollFactor(0).setDepth(50).setInteractive()
    const o1 = this.add.text(width / 2, 30, '📦  +10 🪙  — Treasure found in the ruins', {
      fontSize: '13px', color: '#c8a020', fontFamily: 'monospace',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(51)
    const o2 = this.add.text(width / 2, 62, '~ A torn note discovered nearby ~', {
      fontSize: '10px', color: '#6a5a3a', fontFamily: 'monospace', fontStyle: 'italic',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(51)
    const noteText = [
      '"We began as scientists. We told ourselves',
      'that nature was merely an unfinished draft —',
      'that we were editors, not architects of ruin.',
      '', 'The bear gave us strength.', 'The shark gave us hunger.',
      'Together, they gave us something we could not name.',
      '', "It escaped on a Tuesday.",
      'The alarms were not designed for what it had become.',
      '', 'Do not search for Institute Alpha.',
      'We are already somewhere else.', 'The work continues."',
      '', '— Dr. Vale & Dr. Maren', '  Institute for Advanced Biological Splicing',
    ].join('\n')
    const o3 = this.add.text(width / 2, height / 2 + 14, noteText, {
      fontSize: '11px', color: '#c8b89a', fontFamily: 'Georgia, serif',
      lineSpacing: 3, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(51)
    const o4 = this.add.text(width / 2, height - 22, '[ Click anywhere to continue ]', {
      fontSize: '10px', color: '#4a7a4a', fontFamily: 'monospace',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(51)
    this.tweens.add({ targets: o4, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 })

    overlay.once('pointerdown', () => {
      ;[overlay, o1, o2, o3, o4].forEach(o => o.destroy())
      const bg  = this.add.rectangle(width / 2, 54, width, 36, 0x1a1000, 0.95).setScrollFactor(0).setDepth(25)
      const txt = this.add.text(width / 2, 54, '⚠ Sharkbear defeated! The forest breathes again.', {
        fontSize: '12px', color: '#c8a020', fontFamily: 'monospace',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(26)
      this.time.delayedCall(3200, () =>
        this.tweens.add({ targets: [bg, txt], alpha: 0, duration: 400 }))
    })
  }

  private showResult(data: OverworldInitData) {
    const { width } = this.scale
    let msg = ''
    if (data.result === 'win') {
      if (data.wasBoss) { this.showBossNote(); return }
      else if (data.trainerId) {
        const t = OVERWORLD_TRAINERS.find(tr => tr.id === data.trainerId)
        msg = t ? `Defeated Trainer ${t.name}! +3 coins.` : 'Trainer defeated!'
      } else msg = 'Victory!'
    }
    if (data.result === 'loss')   msg = 'Your party was defeated. You rested.'
    if (data.result === 'ran')    msg = 'Got away safely.'
    if (data.result === 'caught') msg = `${data.caughtName ?? 'Monster'} was caught!`

    const bg  = this.add.rectangle(width / 2, 54, width, 36, 0x0d2a0d, 0.95).setScrollFactor(0).setDepth(25)
    const txt = this.add.text(width / 2, 54, msg, {
      fontSize: '13px', color: '#8fc88f', fontFamily: 'monospace',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(26).setAlpha(0)

    this.tweens.add({ targets: [bg, txt], alpha: 1, duration: 300 })
    this.time.delayedCall(2800, () => {
      this.tweens.add({ targets: [bg, txt], alpha: 0, duration: 400 })
    })
  }
}
