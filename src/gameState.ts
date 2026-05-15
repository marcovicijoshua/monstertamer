import type { Monster, Character } from './types'

export const gameState: {
  party: Monster[]
  encountersTotal: number
  caughtTotal: number
  character: Character | null
  inventory: { nets: number; treats: number; coins: number; potions: number; atkBoosts: number; defShields: number }
  bossDefeated: boolean
  defeatedTrainers: string[]
  collectedChests: string[]
  lastOverworldPos: { x: number; y: number } | null
  encounteredSpecies: string[]
} = {
  party: [],
  encountersTotal: 0,
  caughtTotal: 0,
  character: null,
  inventory: { nets: 0, treats: 0, coins: 5, potions: 0, atkBoosts: 0, defShields: 0 },
  bossDefeated: false,
  defeatedTrainers: [],
  collectedChests: [],
  lastOverworldPos: null,
  encounteredSpecies: [],
}
