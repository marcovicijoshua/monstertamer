import type { Monster, MonsterSpecies } from '../types'
import { xpForLevel } from './battle'

export function createMonster(species: MonsterSpecies, level: number): Monster {
  const maxHp = species.baseHp + level * 5
  return {
    species,
    level,
    currentHp: maxHp,
    maxHp,
    attack: species.baseAttack + level * 2,
    defense: species.baseDefense + level * 2,
    speed: species.baseSpeed + level * 2,
    status: 'none',
    attackMult: 1,
    defenseMult: 1,
    xp: 0,
    xpToNext: xpForLevel(level),
    skillPoints: 0,
    learnedMoveIds: [...species.moveIds],
    ultimateReady: true,
    bond: 0,
  }
}
