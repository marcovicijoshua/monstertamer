import type { MonsterSpecies } from '../types'

export const MONSTERS: Record<string, MonsterSpecies> = {
  // ── Mammals ───────────────────────────────────────────────────────────────
  wolf: {
    id: 'wolf', name: 'Wolf', emoji: '🐺', type: 'Mammal',
    baseHp: 65, baseAttack: 22, baseDefense: 16, baseSpeed: 26,
    moveIds: ['bite', 'claw-swipe', 'maul'],
    catchRate: 0.7,
    description: 'A swift pack hunter with fierce bite attacks.',
    funFacts: [
      'Wolves can hear sounds up to 10 miles away.',
      'A wolf pack can take down prey 10× its own size.',
      'Wolves communicate through howls unique as fingerprints.',
    ],
  },
  bear: {
    id: 'bear', name: 'Bear', emoji: '🐻', type: 'Mammal',
    baseHp: 88, baseAttack: 26, baseDefense: 22, baseSpeed: 12,
    moveIds: ['slam', 'bite', 'drain'],
    catchRate: 0.5,
    description: 'A massive bruiser. Slow but nearly unstoppable.',
    funFacts: [
      'Bears can run 35 mph despite their bulk.',
      'A bear\'s sense of smell is 7× stronger than a dog\'s.',
      'Bears can go 100 days without eating in winter.',
    ],
  },
  bat: {
    id: 'bat', name: 'Bat', emoji: '🦇', type: 'Mammal',
    baseHp: 48, baseAttack: 20, baseDefense: 13, baseSpeed: 30,
    moveIds: ['wing-strike', 'drain', 'bite'],
    catchRate: 0.85,
    description: 'Blindingly fast. Drains life to stay in the fight.',
    funFacts: [
      'Bats are the only mammals capable of true sustained flight.',
      'A single bat can eat 1,000 mosquitoes per hour.',
      'Bats navigate in total darkness using echolocation.',
    ],
  },

  // ── Plants ────────────────────────────────────────────────────────────────
  flytrap: {
    id: 'flytrap', name: 'Venus Flytrap', emoji: '🪴', type: 'Plant',
    baseHp: 60, baseAttack: 20, baseDefense: 24, baseSpeed: 13,
    moveIds: ['snap', 'absorb', 'toxic-bloom'],
    catchRate: 0.7,
    description: 'Lures prey close, then snaps shut.',
    funFacts: [
      'A flytrap snaps shut in under 0.1 seconds.',
      'They can count — won\'t close until touched twice.',
      'Venus Flytraps only grow wild in North Carolina.',
    ],
  },
  cactus: {
    id: 'cactus', name: 'Cactus', emoji: '🌵', type: 'Plant',
    baseHp: 72, baseAttack: 17, baseDefense: 30, baseSpeed: 9,
    moveIds: ['needle-barrage', 'constrict', 'spore'],
    catchRate: 0.6,
    description: 'Impenetrable defenses. Wears enemies down with needles.',
    funFacts: [
      'Some cacti store hundreds of gallons of water.',
      'Cactus spines are actually modified leaves.',
      'A Saguaro cactus can live over 200 years.',
    ],
  },
  mushroom: {
    id: 'mushroom', name: 'Mushroom', emoji: '🍄', type: 'Plant',
    baseHp: 66, baseAttack: 18, baseDefense: 20, baseSpeed: 14,
    moveIds: ['spore', 'toxic-bloom', 'constrict'],
    catchRate: 0.75,
    description: 'A master of poison. Clouds the air with toxic spores.',
    funFacts: [
      'The largest organism on Earth is a honey fungus in Oregon.',
      'Mushrooms are more closely related to animals than plants.',
      'Some mushrooms glow in the dark via bioluminescence.',
    ],
  },

  // ── Insects ───────────────────────────────────────────────────────────────
  mantis: {
    id: 'mantis', name: 'Mantis', emoji: '🦗', type: 'Insect',
    baseHp: 50, baseAttack: 28, baseDefense: 14, baseSpeed: 24,
    moveIds: ['slash', 'blade-strike', 'sting'],
    catchRate: 0.7,
    description: 'Razor-sharp forelegs and blinding speed make it lethal.',
    funFacts: [
      'A mantis can rotate its head 180 degrees.',
      'Mantises strike at 1/20th of a second — faster than a blink.',
      'Their strike is so fast it can\'t be tracked by the naked eye.',
    ],
  },
  dragonfly: {
    id: 'dragonfly', name: 'Dragonfly', emoji: '🪲', type: 'Insect',
    baseHp: 44, baseAttack: 20, baseDefense: 11, baseSpeed: 32,
    moveIds: ['wing-gust', 'aerial-dart', 'slash'],
    catchRate: 0.85,
    description: 'The fastest creature alive. Strikes before you can react.',
    funFacts: [
      'Dragonflies catch 95% of prey they hunt — best rate of any predator.',
      'They can fly backwards, sideways, and hover perfectly in place.',
      'Dragonflies predate dinosaurs by 100 million years.',
    ],
  },
  beetle: {
    id: 'beetle', name: 'Hercules Beetle', emoji: '🪲', type: 'Insect',
    baseHp: 74, baseAttack: 24, baseDefense: 28, baseSpeed: 10,
    moveIds: ['horn-charge', 'slash', 'blade-strike'],
    catchRate: 0.55,
    description: 'Its horn can lift 850 times its own weight.',
    funFacts: [
      'Hercules beetles can lift 850× their body weight.',
      'There are more beetle species than any other animal group.',
      'Beetles can survive temperatures below −20°C.',
    ],
  },

  // ── Reptiles ──────────────────────────────────────────────────────────────
  cobra: {
    id: 'cobra', name: 'King Cobra', emoji: '🐍', type: 'Reptile',
    baseHp: 58, baseAttack: 24, baseDefense: 17, baseSpeed: 22,
    moveIds: ['venom-fang', 'scale-slash', 'tongue-lash'],
    catchRate: 0.65,
    description: 'The longest venomous snake. One bite can kill an elephant.',
    funFacts: [
      'King Cobras are the world\'s longest venomous snakes.',
      'Their venom can kill an elephant in hours.',
      'They\'re the only snake that builds a nest for its eggs.',
    ],
  },
  crocodile: {
    id: 'crocodile', name: 'Crocodile', emoji: '🐊', type: 'Reptile',
    baseHp: 80, baseAttack: 27, baseDefense: 24, baseSpeed: 11,
    moveIds: ['death-roll', 'jaw-lock', 'tail-sweep'],
    catchRate: 0.5,
    description: 'An apex predator unchanged for 200 million years.',
    funFacts: [
      'Crocodiles have barely changed in 200 million years.',
      'Their bite force is the strongest of any living animal.',
      'Crocodiles can\'t chew — they spin to tear chunks off prey.',
    ],
  },
  chameleon: {
    id: 'chameleon', name: 'Chameleon', emoji: '🦎', type: 'Reptile',
    baseHp: 54, baseAttack: 21, baseDefense: 19, baseSpeed: 25,
    moveIds: ['tongue-lash', 'scale-slash', 'venom-fang'],
    catchRate: 0.7,
    description: 'Masters camouflage. Strikes from unexpected angles.',
    funFacts: [
      'Chameleons change color to communicate, not just camouflage.',
      'Their tongue extends 2× their body length in 0.07 seconds.',
      'Each eye moves independently, giving near 360° vision.',
    ],
  },

  // ── Fish ──────────────────────────────────────────────────────────────────
  shark: {
    id: 'shark', name: 'Great White Shark', emoji: '🦈', type: 'Fish',
    baseHp: 78, baseAttack: 30, baseDefense: 18, baseSpeed: 20,
    moveIds: ['chomp', 'frenzy', 'surge'],
    catchRate: 0.5,
    description: 'The ocean\'s apex predator. Frenzies when it smells blood.',
    funFacts: [
      'Sharks can detect one drop of blood in 100 liters of water.',
      'Great Whites can live over 70 years.',
      'Sharks never run out of teeth — they grow new rows constantly.',
    ],
  },
  eel: {
    id: 'eel', name: 'Electric Eel', emoji: '🐟', type: 'Fish',
    baseHp: 60, baseAttack: 24, baseDefense: 16, baseSpeed: 22,
    moveIds: ['shock', 'discharge', 'surge'],
    catchRate: 0.65,
    description: 'Generates 600-volt shocks. Its touch is paralyzing.',
    funFacts: [
      'Electric eels generate 600-volt shocks — enough to power 10 light bulbs.',
      'They surface every 10 minutes to breathe air.',
      'Their electricity intensifies when agitated.',
    ],
  },
  pufferfish: {
    id: 'pufferfish', name: 'Puffer Fish', emoji: '🐡', type: 'Fish',
    baseHp: 68, baseAttack: 17, baseDefense: 28, baseSpeed: 12,
    moveIds: ['toxic-jab', 'chomp', 'surge'],
    catchRate: 0.7,
    description: 'One of the most toxic creatures on Earth. Hard to hurt.',
    funFacts: [
      'Puffer fish are the second most poisonous vertebrate on Earth.',
      'Their toxin has no known antidote.',
      'They puff up by swallowing up to 30× their stomach volume in water.',
    ],
  },

  // ── Boss ──────────────────────────────────────────────────────────────────
  giant_bear: {
    id: 'giant_bear', name: 'Sharkbear', emoji: '🐻', type: 'Mammal',
    baseHp: 150, baseAttack: 38, baseDefense: 24, baseSpeed: 20,
    moveIds: ['maul', 'frenzy', 'chomp', 'surge'],
    catchRate: 0,
    description: 'A grotesque fusion of bear and shark, born from forbidden science. It knows only hunger.',
    isBoss: true,
    funFacts: [
      'Its scent glands detect fear chemicals up to a mile away.',
      'The splice was deemed "irreversible" three months after creation.',
      'It has never, in any recorded log, stopped moving — even while sleeping.',
    ],
  },
}

export const MONSTER_LIST = Object.values(MONSTERS).filter(m => !m.isBoss)
