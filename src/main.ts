import Phaser from 'phaser'
import { TitleScene } from './scenes/TitleScene'
import { IntroScene } from './scenes/IntroScene'
import { CharacterScene } from './scenes/CharacterScene'
import { StarterScene } from './scenes/StarterScene'
import { OverworldScene } from './scenes/OverworldScene'
import { TownScene } from './scenes/TownScene'
import { ExploreScene } from './scenes/ExploreScene'
import { BattleScene } from './scenes/BattleScene'
import { CampScene } from './scenes/CampScene'

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#050f05',
  parent: 'game',
  scene: [TitleScene, IntroScene, CharacterScene, StarterScene, OverworldScene, TownScene, ExploreScene, BattleScene, CampScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    pixelArt: true,
    roundPixels: true,
  },
}

new Phaser.Game(config)
