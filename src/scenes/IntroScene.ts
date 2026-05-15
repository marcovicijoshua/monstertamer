import Phaser from 'phaser'

const PAGES = [
  {
    chapter: 'THE AWAKENING',
    lines: [
      'Six months ago, the natural world changed.',
      '',
      'Animals began moving with purpose. Plants turned toward',
      'each other instead of the sun. Creatures that had hidden',
      'for millennia stepped into the open.',
      '',
      'Scientists had no word for it.',
      'Journalists called it the Awakening.',
    ],
  },
  {
    chapter: 'THE FIELD TEAMS',
    lines: [
      'Research teams were dispatched to every continent.',
      '',
      'Most returned with questions and no answers.',
      'A few didn\'t return at all.',
      '',
      'You stayed.',
    ],
  },
  {
    chapter: 'YOUR MISSION',
    lines: [
      'The awakened creatures are aggressive — but not mindless.',
      'They can be weakened, studied, and if you\'re careful,',
      'brought into your care.',
      '',
      'Weakening a creature makes it possible to catch it.',
      'A team of up to six companions can journey with you.',
      '',
      'Your field journal is empty.',
      'It won\'t stay that way.',
    ],
  },
  {
    chapter: 'CHOOSE YOUR COMPANION',
    lines: [
      'Every researcher who survived the field had one thing',
      'in common: they didn\'t go alone.',
      '',
      'Choose wisely.',
      '',
      'The wilderness is waiting.',
    ],
  },
]

export class IntroScene extends Phaser.Scene {
  private pageIndex = 0
  private canAdvance = false

  constructor() { super('IntroScene') }

  create() {
    this.pageIndex = 0
    this.canAdvance = false
    this.showPage(0)
  }

  private showPage(index: number) {
    this.children.removeAll(true)
    this.canAdvance = false

    const { width, height } = this.scale
    const page = PAGES[index]

    // Background
    this.add.rectangle(0, 0, width, height, 0x030a03).setOrigin(0)

    // Subtle grain
    for (let i = 0; i < 60; i++) {
      this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(1, 2),
        0x1a4a1a, 0.25,
      )
    }

    // Page indicator
    this.add.text(width - 20, 20, `${index + 1} / ${PAGES.length}`, {
      fontSize: '11px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(1, 0)

    // Chapter title
    const titleText = this.add.text(width / 2, 100, page.chapter, {
      fontSize: '13px', color: '#2a5a2a', fontFamily: 'monospace', letterSpacing: 5,
    }).setOrigin(0.5).setAlpha(0)

    // Body lines
    const bodyGroup: Phaser.GameObjects.Text[] = []
    page.lines.forEach((line, i) => {
      const t = this.add.text(width / 2, 160 + i * 28, line, {
        fontSize: '16px',
        color: '#7ab87a',
        fontFamily: 'Georgia, serif',
      }).setOrigin(0.5).setAlpha(0)
      bodyGroup.push(t)
    })

    // Prompt
    const prompt = this.add.text(width / 2, height - 50, '▶  Click or press any key to continue', {
      fontSize: '12px', color: '#2a4a2a', fontFamily: 'monospace',
    }).setOrigin(0.5).setAlpha(0)

    // Fade in sequence
    this.tweens.add({ targets: titleText, alpha: 1, duration: 600, ease: 'Sine.easeIn' })

    bodyGroup.forEach((t, i) => {
      this.tweens.add({
        targets: t, alpha: 1, duration: 500, ease: 'Sine.easeIn',
        delay: 400 + i * 80,
      })
    })

    const lastDelay = 400 + bodyGroup.length * 80 + 300
    this.time.delayedCall(lastDelay, () => {
      this.tweens.add({
        targets: prompt, alpha: 0.6, duration: 400,
        onComplete: () => {
          this.tweens.add({ targets: prompt, alpha: 0.1, duration: 800, yoyo: true, repeat: -1 })
          this.canAdvance = true
        },
      })
    })

    // Input
    const advance = () => {
      if (!this.canAdvance) return
      this.canAdvance = false
      this.cameras.main.fadeOut(300, 0, 0, 0)
      this.time.delayedCall(320, () => {
        if (this.pageIndex < PAGES.length - 1) {
          this.pageIndex++
          this.cameras.main.fadeIn(400, 0, 0, 0)
          this.showPage(this.pageIndex)
        } else {
          this.scene.start('CharacterScene')
        }
      })
    }

    this.input.keyboard!.once('keydown', advance)
    this.input.once('pointerdown', advance)
    this.cameras.main.fadeIn(400, 0, 0, 0)
  }
}
