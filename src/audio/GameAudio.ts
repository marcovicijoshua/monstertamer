interface Step { freq: number; dur: number; wave?: OscillatorType; vol?: number }

// ── Tracks ────────────────────────────────────────────────────────────────────

const TITLE_TRACK: Step[] = [
  { freq: 261.63, dur: 0.55, wave: 'sine', vol: 0.18 }, // C4
  { freq: 329.63, dur: 0.55, wave: 'sine', vol: 0.15 }, // E4
  { freq: 392.00, dur: 0.55, wave: 'sine', vol: 0.14 }, // G4
  { freq: 523.25, dur: 0.80, wave: 'sine', vol: 0.12 }, // C5
  { freq: 392.00, dur: 0.55, wave: 'sine', vol: 0.14 }, // G4
  { freq: 329.63, dur: 0.55, wave: 'sine', vol: 0.13 }, // E4
  { freq: 261.63, dur: 0.55, wave: 'sine', vol: 0.14 }, // C4
  { freq: 220.00, dur: 0.80, wave: 'sine', vol: 0.11 }, // A3
]

const EXPLORE_TRACK: Step[] = [
  { freq: 220.00, dur: 0.70, wave: 'triangle', vol: 0.11 }, // A3
  { freq: 0,      dur: 0.50 },
  { freq: 261.63, dur: 0.70, wave: 'triangle', vol: 0.09 }, // C4
  { freq: 0,      dur: 0.50 },
  { freq: 329.63, dur: 0.70, wave: 'triangle', vol: 0.09 }, // E4
  { freq: 0,      dur: 0.70 },
  { freq: 392.00, dur: 0.70, wave: 'triangle', vol: 0.08 }, // G4
  { freq: 0,      dur: 1.10 },
]

const BATTLE_TRACK: Step[] = [
  { freq: 220.00, dur: 0.18, wave: 'triangle', vol: 0.13 }, // A3
  { freq: 261.63, dur: 0.18, wave: 'triangle', vol: 0.11 }, // C4
  { freq: 329.63, dur: 0.18, wave: 'triangle', vol: 0.11 }, // E4
  { freq: 392.00, dur: 0.18, wave: 'triangle', vol: 0.11 }, // G4
  { freq: 440.00, dur: 0.27, wave: 'triangle', vol: 0.13 }, // A4
  { freq: 392.00, dur: 0.18, wave: 'triangle', vol: 0.11 }, // G4
  { freq: 329.63, dur: 0.18, wave: 'triangle', vol: 0.11 }, // E4
  { freq: 261.63, dur: 0.18, wave: 'triangle', vol: 0.11 }, // C4
  { freq: 246.94, dur: 0.36, wave: 'triangle', vol: 0.12 }, // B3
  { freq: 0,      dur: 0.18 },
]

const BOSS_TRACK: Step[] = [
  { freq: 164.81, dur: 0.10, wave: 'sawtooth', vol: 0.22 }, // E3 — stab
  { freq: 0,      dur: 0.04 },
  { freq: 164.81, dur: 0.10, wave: 'sawtooth', vol: 0.20 }, // E3 — echo
  { freq: 0,      dur: 0.04 },
  { freq: 246.94, dur: 0.14, wave: 'square',   vol: 0.18 }, // B3 — rising
  { freq: 196.00, dur: 0.14, wave: 'sawtooth', vol: 0.19 }, // G3
  { freq: 329.63, dur: 0.20, wave: 'square',   vol: 0.17 }, // E4 — peak
  { freq: 0,      dur: 0.06 },
  { freq: 174.61, dur: 0.12, wave: 'sawtooth', vol: 0.18 }, // F3 — chromatic
  { freq: 164.81, dur: 0.12, wave: 'sawtooth', vol: 0.20 }, // E3
  { freq: 0,      dur: 0.04 },
  { freq: 146.83, dur: 0.12, wave: 'sawtooth', vol: 0.18 }, // D3
  { freq: 130.81, dur: 0.12, wave: 'sawtooth', vol: 0.17 }, // C3
  { freq: 110.00, dur: 0.22, wave: 'square',   vol: 0.21 }, // A2 — heavy
  { freq: 0,      dur: 0.10 },
]

const FUSION_TRACK: Step[] = [
  { freq: 261.63, dur: 0.09, wave: 'triangle', vol: 0.10 },
  { freq: 329.63, dur: 0.09, wave: 'triangle', vol: 0.11 },
  { freq: 392.00, dur: 0.09, wave: 'triangle', vol: 0.12 },
  { freq: 523.25, dur: 0.09, wave: 'triangle', vol: 0.13 },
  { freq: 659.25, dur: 0.09, wave: 'sine',     vol: 0.13 },
  { freq: 783.99, dur: 0.09, wave: 'sine',     vol: 0.12 },
  { freq: 1046.5, dur: 0.12, wave: 'sine',     vol: 0.11 },
  { freq: 0,      dur: 0.05 },
  { freq: 1244.5, dur: 0.07, wave: 'triangle', vol: 0.09 },
  { freq: 1046.5, dur: 0.07, wave: 'triangle', vol: 0.09 },
  { freq: 880.00, dur: 0.07, wave: 'triangle', vol: 0.08 },
  { freq: 783.99, dur: 0.07, wave: 'triangle', vol: 0.08 },
  { freq: 659.25, dur: 0.09, wave: 'sine',     vol: 0.09 },
  { freq: 523.25, dur: 0.16, wave: 'sine',     vol: 0.10 },
  { freq: 0,      dur: 0.14 },
  { freq: 523.25, dur: 0.35, wave: 'sine',     vol: 0.10 },
  { freq: 659.25, dur: 0.35, wave: 'sine',     vol: 0.09 },
  { freq: 783.99, dur: 0.35, wave: 'sine',     vol: 0.09 },
  { freq: 1046.5, dur: 0.60, wave: 'sine',     vol: 0.08 },
  { freq: 0,      dur: 0.30 },
]

const TRACKS: Record<string, Step[]> = {
  title:   TITLE_TRACK,
  explore: EXPLORE_TRACK,
  battle:  BATTLE_TRACK,
  boss:    BOSS_TRACK,
  fusion:  FUSION_TRACK,
}

// ── Singleton ─────────────────────────────────────────────────────────────────

class GameAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private timerId: ReturnType<typeof setTimeout> | null = null
  private currentTrack: string | null = null
  private stepIndex = 0
  private steps: Step[] = []

  /** Must be called after a user gesture (browser policy). */
  init() {
    if (this.ctx) return
    this.ctx = new AudioContext()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.6
    this.master.connect(this.ctx.destination)
  }

  play(track: 'title' | 'explore' | 'battle' | 'boss' | 'fusion') {
    if (!this.ctx) this.init()
    if (this.currentTrack === track) return
    this.stopMusic()
    this.currentTrack = track
    this.stepIndex = 0
    this.steps = TRACKS[track]
    this.scheduleStep()
  }

  stopMusic() {
    if (this.timerId !== null) clearTimeout(this.timerId)
    this.timerId = null
    this.currentTrack = null
  }

  private scheduleStep() {
    if (!this.ctx || !this.master) return
    const step = this.steps[this.stepIndex % this.steps.length]

    if (step.freq > 0) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.connect(gain)
      gain.connect(this.master)
      osc.type = step.wave ?? 'sine'
      osc.frequency.value = step.freq

      const now = this.ctx.currentTime
      const vol = step.vol ?? 0.1
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(vol, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + step.dur * 0.88)
      osc.start(now)
      osc.stop(now + step.dur)
    }

    this.stepIndex++
    this.timerId = setTimeout(() => this.scheduleStep(), step.dur * 1000)
  }

  // ── SFX ───────────────────────────────────────────────────────────────────

  playHit() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(this.master)
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(220, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.12)
    gain.gain.setValueAtTime(0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14)
    osc.start(); osc.stop(ctx.currentTime + 0.15)
  }

  playVictory() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const notes = [261.63, 329.63, 392, 523.25]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(this.master!)
      osc.type = 'sine'
      osc.frequency.value = freq
      const t = ctx.currentTime + i * 0.15
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.25, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
      osc.start(t); osc.stop(t + 0.4)
    })
  }

  playCatch() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(this.master)
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(220, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.4)
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
    osc.start(); osc.stop(ctx.currentTime + 0.5)
  }

  playFaint() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(this.master)
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(330, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.5)
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55)
    osc.start(); osc.stop(ctx.currentTime + 0.6)
  }

  playFusion() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    // Two converging whoosh tones
    for (const [start, end] of [[180, 1400], [300, 1100]] as [number, number][]) {
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.connect(gain); gain.connect(this.master)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(start, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(end, ctx.currentTime + 0.9)
      gain.gain.setValueAtTime(0, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.15)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1)
      osc.start(); osc.stop(ctx.currentTime + 1.15)
    }
    // Impact burst at peak
    const imp = ctx.createOscillator(); const impG = ctx.createGain()
    imp.connect(impG); impG.connect(this.master)
    imp.type = 'square'
    imp.frequency.setValueAtTime(880, ctx.currentTime + 0.85)
    imp.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 1.8)
    impG.gain.setValueAtTime(0, ctx.currentTime + 0.85)
    impG.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.9)
    impG.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.9)
    imp.start(ctx.currentTime + 0.85); imp.stop(ctx.currentTime + 2.0)
  }

  playPoison() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    [0, 0.1, 0.2].forEach(offset => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(this.master!)
      osc.type = 'sine'
      osc.frequency.value = 180 + offset * 200
      const t = ctx.currentTime + offset
      gain.gain.setValueAtTime(0.12, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
      osc.start(t); osc.stop(t + 0.1)
    })
  }
}

export const audio = new GameAudio()
