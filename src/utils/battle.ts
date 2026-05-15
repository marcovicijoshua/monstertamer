import type { MonsterType, Monster, Move } from '../types'

// Pentagon cycle: Mammal → Reptile → Fish → Insect → Plant → Mammal
const STRONG_AGAINST: Record<MonsterType, MonsterType> = {
  Mammal:  'Reptile',
  Reptile: 'Fish',
  Fish:    'Insect',
  Insect:  'Plant',
  Plant:   'Mammal',
}

export function typeMultiplier(attackerType: MonsterType, defenderType: MonsterType): number {
  if (STRONG_AGAINST[attackerType] === defenderType) return 2
  if (STRONG_AGAINST[defenderType] === attackerType) return 0.5
  return 1
}

// isPlayer: player hits harder (divisor 3), enemies hit softer (divisor 5)
export function calcDamage(attacker: Monster, defender: Monster, move: Move, isPlayer = false): number {
  const atk = Math.floor(attacker.attack * attacker.attackMult)
  const def = Math.max(1, Math.floor(defender.defense * defender.defenseMult))
  const mult = typeMultiplier(move.type, defender.species.type)
  const roll = 0.85 + Math.random() * 0.15
  const divisor = isPlayer ? 3 : 5
  return Math.max(1, Math.floor(atk * move.power / def / divisor * mult * roll))
}

export function effectivenessText(attackerType: MonsterType, defenderType: MonsterType): string | null {
  const m = typeMultiplier(attackerType, defenderType)
  if (m === 2)   return "It's super effective!"
  if (m === 0.5) return "It's not very effective..."
  return null
}

export function poisonDamage(monster: Monster): number {
  return Math.max(1, Math.floor(monster.maxHp * 0.1))
}

export function wildLevel(partyMaxLevel: number): number {
  const offset = Math.floor(Math.random() * 3) - 1
  return Math.max(1, partyMaxLevel + offset)
}

export function xpForLevel(level: number): number {
  return level * 20
}
