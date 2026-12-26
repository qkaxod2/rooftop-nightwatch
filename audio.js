// Synthesized Web Audio retro SFX controller (zero external audio files)
const STORAGE_KEY = 'usual_saviors_muted'

class RetroAudio {
  constructor() {
    this.ctx = null
    this.master = null
    this.lastCritAt = 0
    this.muted = false
    try {
      this.muted = localStorage.getItem(STORAGE_KEY) === '1'
    } catch {}
  }

  ensure() {
    if (this.muted) return null
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return null
        this.ctx = new AC()
        this.master = this.ctx.createGain()
        this.master.gain.value = 0.22
        this.master.connect(this.ctx.destination)
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return this.ctx
    } catch {
      return null
    }
  }

  unlock() {
    this.ensure()
  }

  isMuted() {
    return this.muted
  }

  toggleMute() {
    this.muted = !this.muted
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0')
    } catch {}
    if (!this.muted) {
      this.ensure()
      this.nav()
    }
    return this.muted
  }

  tone(type, f0, f1, dur, gainPeak = 0.35, delay = 0) {
    const ctx = this.ensure()
    if (!ctx || !this.master || ctx.state !== 'running') return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f0, t)
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(t)
    osc.stop(t + dur + 0.01)
  }

  noise(dur, freq = 1400, gainPeak = 0.2, delay = 0) {
    const ctx = this.ensure()
    if (!ctx || !this.master || ctx.state !== 'running') return
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, ctx.currentTime + delay)
    const gain = ctx.createGain()
    const t = ctx.currentTime + delay
    gain.gain.setValueAtTime(gainPeak, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    src.start(t)
  }

  nav() {
    this.tone('square', 680, 520, 0.028, 0.16)
  }

  play() {
    this.tone('square', 440, 880, 0.09, 0.22)
    this.tone('triangle', 660, 220, 0.12, 0.22, 0.02)
    this.noise(0.09, 1800, 0.16, 0.01)
  }

  back() {
    this.tone('triangle', 320, 150, 0.065, 0.2)
  }

  summon() {
    this.tone('square', 300, 620, 0.09, 0.16)
    this.tone('triangle', 620, 940, 0.08, 0.14, 0.02)
  }

  merge() {
    this.tone('square', 520, 1040, 0.12, 0.2)
    this.tone('triangle', 780, 1560, 0.14, 0.18, 0.03)
    this.noise(0.11, 2400, 0.14, 0.02)
  }

  boss() {
    this.tone('sawtooth', 110, 58, 0.22, 0.3)
    this.tone('square', 165, 82, 0.18, 0.16, 0.04)
  }

  crit() {
    const now = performance.now()
    if (now - this.lastCritAt < 140) return
    this.lastCritAt = now
    this.tone('square', 980, 1480, 0.045, 0.14)
  }

  defeatBreach() {
    this.tone('sawtooth', 145, 38, 0.36, 0.34)
    this.tone('square', 220, 110, 0.16, 0.18, 0.03)
    this.noise(0.22, 900, 0.22)
  }

  defeatSlam() {
    this.tone('sawtooth', 98, 28, 0.34, 0.38)
    this.tone('square', 196, 130, 0.22, 0.18, 0.02)
    this.noise(0.14, 520, 0.20)
  }

  defeatShatter() {
    this.noise(0.28, 2600, 0.24)
    this.tone('square', 920, 110, 0.22, 0.16, 0.02)
    this.tone('sawtooth', 120, 42, 0.18, 0.22, 0.05)
  }
}

export const sfx = new RetroAudio()
