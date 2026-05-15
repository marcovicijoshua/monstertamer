export type MonsterType = 'Mammal' | 'Plant' | 'Insect' | 'Reptile' | 'Fish'
export type StatusEffect = 'none' | 'poisoned'
export type MoveEffect =
  | 'poison' | 'heal' | 'raise-attack' | 'raise-defense' | 'lower-attack'
  | 'ultimate-mammal' | 'ultimate-plant' | 'ultimate-insect' | 'ultimate-reptile' | 'ultimate-fish'

export interface Move {
  id: string
  name: string
  power: number
  type: MonsterType
  effect?: MoveEffect
  effectChance: number
  isUltimate?: boolean
}

export interface MonsterSpecies {
  id: string
  name: string
  emoji: string
  type: MonsterType
  baseHp: number
  baseAttack: number
  baseDefense: number
  baseSpeed: number
  moveIds: string[]
  catchRate: number
  description: string
  isBoss?: boolean
  funFacts?: string[]
}

export interface Monster {
  species: MonsterSpecies
  level: number
  currentHp: number
  maxHp: number
  attack: number
  defense: number
  speed: number
  status: StatusEffect
  attackMult: number
  defenseMult: number
  xp: number
  xpToNext: number
  skillPoints: number
  learnedMoveIds: string[]
  ultimateReady: boolean
  bond: number
}

export interface BattleData {
  wildSpeciesId: string
  wildLevel: number
  from?: 'explore' | 'overworld'
  isBoss?: boolean
  isTrainer?: boolean
  trainerName?: string
  trainerId?: string
}

export interface Character {
  name: string
  color: number      // outfit color (kept for HUD compat)
  hatColor: number
  hairColor: number
  skinTone: number
}
