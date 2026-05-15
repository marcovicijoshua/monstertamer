import type { Move } from '../types'

export const MOVES: Record<string, Move> = {
  // ── Mammal ────────────────────────────────────────────────────────────────
  'bite':        { id: 'bite',        name: 'Bite',         power: 60, type: 'Mammal', effectChance: 0 },
  'claw-swipe':  { id: 'claw-swipe',  name: 'Claw Swipe',   power: 75, type: 'Mammal', effectChance: 0 },
  'maul':        { id: 'maul',        name: 'Maul',         power: 90, type: 'Mammal', effectChance: 0 },
  'slam':        { id: 'slam',        name: 'Slam',         power: 80, type: 'Mammal', effectChance: 0 },
  'drain':       { id: 'drain',       name: 'Drain',        power: 55, type: 'Mammal', effect: 'heal',         effectChance: 1 },
  'wing-strike': { id: 'wing-strike', name: 'Wing Strike',  power: 65, type: 'Mammal', effectChance: 0 },
  'howl':        { id: 'howl',        name: 'Howl',         power: 0,  type: 'Mammal', effect: 'raise-attack', effectChance: 1 },
  'bear-hug':    { id: 'bear-hug',    name: 'Bear Hug',     power: 85, type: 'Mammal', effectChance: 0 },

  // ── Plant ─────────────────────────────────────────────────────────────────
  'snap':           { id: 'snap',           name: 'Snap',           power: 65, type: 'Plant', effectChance: 0 },
  'constrict':      { id: 'constrict',      name: 'Constrict',      power: 70, type: 'Plant', effectChance: 0 },
  'needle-barrage': { id: 'needle-barrage', name: 'Needle Barrage', power: 80, type: 'Plant', effectChance: 0 },
  'absorb':         { id: 'absorb',         name: 'Absorb',         power: 50, type: 'Plant', effect: 'heal',   effectChance: 1 },
  'toxic-bloom':    { id: 'toxic-bloom',    name: 'Toxic Bloom',    power: 65, type: 'Plant', effect: 'poison', effectChance: 0.4 },
  'spore':          { id: 'spore',          name: 'Spore',          power: 45, type: 'Plant', effect: 'poison', effectChance: 0.8 },
  'vine-whip':      { id: 'vine-whip',      name: 'Vine Whip',      power: 75, type: 'Plant', effectChance: 0 },
  'root-bind':      { id: 'root-bind',      name: 'Root Bind',      power: 0,  type: 'Plant', effect: 'lower-attack', effectChance: 1 },

  // ── Insect ────────────────────────────────────────────────────────────────
  'slash':       { id: 'slash',       name: 'Slash',        power: 60, type: 'Insect', effectChance: 0 },
  'blade-strike':{ id: 'blade-strike',name: 'Blade Strike', power: 80, type: 'Insect', effectChance: 0 },
  'sting':       { id: 'sting',       name: 'Sting',        power: 55, type: 'Insect', effect: 'poison', effectChance: 0.35 },
  'wing-gust':   { id: 'wing-gust',   name: 'Wing Gust',    power: 65, type: 'Insect', effectChance: 0 },
  'horn-charge': { id: 'horn-charge', name: 'Horn Charge',  power: 85, type: 'Insect', effectChance: 0 },
  'aerial-dart': { id: 'aerial-dart', name: 'Aerial Dart',  power: 70, type: 'Insect', effectChance: 0 },
  'carapace':    { id: 'carapace',    name: 'Carapace',     power: 0,  type: 'Insect', effect: 'raise-defense', effectChance: 1 },
  'venom-sting': { id: 'venom-sting', name: 'Venom Sting',  power: 60, type: 'Insect', effect: 'poison', effectChance: 0.6 },

  // ── Reptile ───────────────────────────────────────────────────────────────
  'venom-fang':  { id: 'venom-fang',  name: 'Venom Fang',   power: 60, type: 'Reptile', effect: 'poison', effectChance: 0.4 },
  'scale-slash': { id: 'scale-slash', name: 'Scale Slash',  power: 70, type: 'Reptile', effectChance: 0 },
  'death-roll':  { id: 'death-roll',  name: 'Death Roll',   power: 90, type: 'Reptile', effectChance: 0 },
  'jaw-lock':    { id: 'jaw-lock',    name: 'Jaw Lock',     power: 80, type: 'Reptile', effectChance: 0 },
  'tongue-lash': { id: 'tongue-lash', name: 'Tongue Lash',  power: 65, type: 'Reptile', effectChance: 0 },
  'tail-sweep':  { id: 'tail-sweep',  name: 'Tail Sweep',   power: 70, type: 'Reptile', effectChance: 0 },
  'iron-scales': { id: 'iron-scales', name: 'Iron Scales',  power: 0,  type: 'Reptile', effect: 'raise-defense', effectChance: 1 },
  'coil':        { id: 'coil',        name: 'Coil',         power: 75, type: 'Reptile', effectChance: 0 },

  // ── Fish ──────────────────────────────────────────────────────────────────
  'chomp':      { id: 'chomp',      name: 'Chomp',      power: 65, type: 'Fish', effectChance: 0 },
  'frenzy':     { id: 'frenzy',     name: 'Frenzy',     power: 90, type: 'Fish', effectChance: 0 },
  'surge':      { id: 'surge',      name: 'Surge',      power: 75, type: 'Fish', effectChance: 0 },
  'shock':      { id: 'shock',      name: 'Shock',      power: 65, type: 'Fish', effect: 'poison', effectChance: 0.2 },
  'discharge':  { id: 'discharge',  name: 'Discharge',  power: 80, type: 'Fish', effectChance: 0 },
  'toxic-jab':  { id: 'toxic-jab',  name: 'Toxic Jab',  power: 55, type: 'Fish', effect: 'poison', effectChance: 0.35 },
  'hydro-jet':  { id: 'hydro-jet',  name: 'Hydro Jet',  power: 85, type: 'Fish', effectChance: 0 },
  'depth-charge':{ id: 'depth-charge', name: 'Depth Charge', power: 95, type: 'Fish', effectChance: 0 },

  // ── Ultimates (one per type, unlocked at Lv.10) ────────────────────────────
  'ultimate-mammal': {
    id: 'ultimate-mammal', name: '★ Wild Fury',
    power: 0, type: 'Mammal', effect: 'ultimate-mammal', effectChance: 1, isUltimate: true,
  },
  'ultimate-plant': {
    id: 'ultimate-plant', name: '★ Toxic Cloud',
    power: 80, type: 'Plant', effect: 'ultimate-plant', effectChance: 1, isUltimate: true,
  },
  'ultimate-insect': {
    id: 'ultimate-insect', name: '★ Swarm Strike',
    power: 35, type: 'Insect', effect: 'ultimate-insect', effectChance: 1, isUltimate: true,
  },
  'ultimate-reptile': {
    id: 'ultimate-reptile', name: '★ Stone Scales',
    power: 0, type: 'Reptile', effect: 'ultimate-reptile', effectChance: 1, isUltimate: true,
  },
  'ultimate-fish': {
    id: 'ultimate-fish', name: '★ Tsunami',
    power: 130, type: 'Fish', effect: 'ultimate-fish', effectChance: 1, isUltimate: true,
  },
}
