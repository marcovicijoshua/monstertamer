import Phaser from 'phaser'
import { audio } from '../audio/GameAudio'

export class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene') }

  create() {
    const { width, height } = this.scale

    // Background
    this.add.rectangle(0, 0, width, height, 0x050f05).setOrigin(0)

    // Decorative foliage dots
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(0, width)
      const y = Phaser.Math.Between(0, height)
      const r = Phaser.Math.Between(1, 3)
      this.add.circle(x, y, r, 0x1a4a1a, 0.6)
    }

    // Title
    this.add.text(width / 2, height * 0.3, 'WILDS', {
      fontSize: '96px',
      color: '#d4f1d4',
      fontFamily: 'Georgia, serif',
      letterSpacing: 24,
    }).setOrigin(0.5)

    this.add.text(width / 2, height * 0.3 + 80, 'A Nature Monster Tamer', {
      fontSize: '18px',
      color: '#527a52',
      fontFamily: 'monospace',
      letterSpacing: 4,
    }).setOrigin(0.5)

    // Animated prompt
    const prompt = this.add.text(width / 2, height * 0.72, 'PRESS ANY KEY TO BEGIN', {
      fontSize: '14px',
      color: '#8fc88f',
      fontFamily: 'monospace',
      letterSpacing: 3,
    }).setOrigin(0.5)

    this.tweens.add({
      targets: prompt,
      alpha: 0.1,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    // Version
    this.add.text(width - 12, height - 12, 'v0.1', {
      fontSize: '11px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(1, 1)

    const start = () => {
      audio.init()
      audio.play('title')
      this.scene.start('IntroScene')
    }
    this.input.keyboard!.once('keydown', start)
    this.input.once('pointerdown', start)
  }
}
