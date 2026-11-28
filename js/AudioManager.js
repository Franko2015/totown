// Audio 100% sintetizado con WebAudio: música por pasos (secuenciador) + efectos.

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)

const TRACKS = {
  menu: {
    bpm: 92, root: 45, prog: [0, -4, -7, -5],
    kick: 'x.......x.......', snare: '................', hat: '....x.......x...',
    bass: 'x.......x.....x.', arp: 'x.x.x.x.x.x.x.x.', arpVol: 0.03, pad: true,
  },
  level: {
    bpm: 124, root: 45, prog: [0, -4, -2, -5],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx',
    bass: 'x.xx..x.x.xx..x.', arp: 'x..x..x.x..x..x.', arpVol: 0.035, pad: true,
  },
  boss: {
    bpm: 150, root: 43, prog: [0, 1, 0, -2],
    kick: 'x..x..x.x..x..x.', snare: '....x.......x.xx', hat: 'x.xxx.xxx.xxx.xx',
    bass: 'xx.xxx.xxx.xxx.x', arp: 'x.x.x.x.x.x.x.x.', arpVol: 0.04, pad: false, lead: true,
  },
  calm: {
    bpm: 80, root: 48, prog: [0, -3, -5, -7],
    kick: '................', snare: '................', hat: '........x.......',
    bass: 'x...............', arp: 'x...x...x...x...', arpVol: 0.03, pad: true, major: true,
  },
}

const LEAD = [12, null, 15, null, 19, 17, null, 15, 12, null, 10, null, 12, null, null, null]

export default class AudioManager {
  constructor() {
    this.ctx = null
    this.musicVol = 0.55
    this.sfxVol = 0.8
    this.trackName = null
    this.track = null
    this.transpose = 0
    this._last = {}
    this._timer = null
    this.ducked = false
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      this.ctx = new AC()
    } catch (e) {
      this.ctx = null
      return
    }
    const ctx = this.ctx
    this.master = ctx.createDynamicsCompressor()
    this.master.threshold.value = -10
    this.master.ratio.value = 4
    this.master.connect(ctx.destination)
    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = this.musicVol * 0.6
    this.musicBus.connect(this.master)
    this.sfxBus = ctx.createGain()
    this.sfxBus.gain.value = this.sfxVol
    this.sfxBus.connect(this.master)

    const len = ctx.sampleRate
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1

    this._timer = setInterval(() => this._tick(), 25)
    if (this.trackName) this.music(this.trackName, this.transpose, true)
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running' }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}) }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}) }

  setMusicVolume(v) {
    this.musicVol = Number(v)
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVol * 0.6 * (this.ducked ? 0.35 : 1), this.ctx.currentTime, 0.05)
  }
  setSfxVolume(v) {
    this.sfxVol = Number(v)
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.05)
  }
  duck(on) {
    this.ducked = on
    this.setMusicVolume(this.musicVol)
  }

  // ---------- música ----------
  music(name, transpose = 0, force = false) {
    if (!force && name === this.trackName && transpose === this.transpose) return
    this.trackName = name
    this.transpose = transpose
    this.track = name ? TRACKS[name] : null
    if (!this.ctx) return
    this.step = 0
    this.nextTime = this.ctx.currentTime + 0.08
  }

  _tick() {
    if (!this.ctx || !this.track || this.ctx.state !== 'running') return
    const tr = this.track
    const spb = 60 / tr.bpm / 4
    if (this.nextTime < this.ctx.currentTime - 0.2) this.nextTime = this.ctx.currentTime + 0.05
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this._step(tr, this.step, this.nextTime, spb)
      this.nextTime += spb
      this.step++
    }
  }

  _step(tr, step, t, spb) {
    const s = step % 16
    const bar = Math.floor(step / 16)
    const root = tr.root + this.transpose + tr.prog[bar % tr.prog.length]
    const out = this.musicBus
    const third = tr.major ? 4 : 3
    if (tr.kick[s] === 'x') this._kick(t, out)
    if (tr.snare[s] === 'x') this._snare(t, out)
    if (tr.hat[s] === 'x') this._hat(t, out, s % 4 === 2 ? 0.05 : 0.028)
    if (tr.bass[s] === 'x') this._synth(t, midi(root - 12 + (s % 8 === 6 ? 7 : 0)), spb * 0.9, 'sawtooth', 0.075, out, 480)
    if (tr.arp[s] === 'x') {
      const ch = [0, third, 7, 12, 7, third, 10, 7]
      this._synth(t, midi(root + 12 + ch[(step >> 1) % 8]), spb * 0.8, 'square', tr.arpVol, out, 2000)
    }
    if (tr.pad && s === 0) {
      for (const iv of [0, third, 7]) this._synth(t, midi(root + 12 + iv), spb * 15, 'triangle', 0.022, out, 1300, 0.5)
    }
    if (tr.lead && bar % 2 === 1 && LEAD[s] !== null) {
      this._synth(t, midi(root + 12 + LEAD[s]), spb * 1.8, 'sawtooth', 0.03, out, 2600, 0.01)
    }
  }

  _synth(t, freq, dur, type, vol, dest, lp = 3000, attack = 0.005) {
    const ctx = this.ctx
    const o = ctx.createOscillator()
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    f.type = 'lowpass'
    f.frequency.value = lp
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(f); f.connect(g); g.connect(dest)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  _kick(t, out) {
    const ctx = this.ctx
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12)
    g.gain.setValueAtTime(0.5, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    o.connect(g); g.connect(out)
    o.start(t); o.stop(t + 0.22)
  }

  _snare(t, out) { this._noiseAt(t, 0.14, 0.18, 'highpass', 1400, out) }
  _hat(t, out, vol) { this._noiseAt(t, 0.035, vol, 'highpass', 7000, out) }

  _noiseAt(t, dur, vol, type, freq, out, f1) {
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.setValueAtTime(freq, t)
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(f); f.connect(g); g.connect(out)
    src.start(t, Math.random() * 0.5)
    src.stop(t + dur + 0.02)
  }

  _blip(t, type, f0, f1, dur, vol, out, delay = 0) {
    const ctx = this.ctx
    const st = t + delay
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, st)
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, st + dur)
    g.gain.setValueAtTime(0.0001, st)
    g.gain.exponentialRampToValueAtTime(vol, st + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, st + dur)
    o.connect(g); g.connect(out)
    o.start(st); o.stop(st + dur + 0.03)
  }

  // ---------- efectos ----------
  sfx(name) {
    if (!this.ready) return
    const now = this.ctx.currentTime
    const minGap = { shot: 0.045, hit: 0.03, crit: 0.04, kill: 0.03, xp: 0.03, enemyShot: 0.06, telegraph: 0.1, explode: 0.05, pop: 0.04, ui: 0.03 }[name] || 0
    if (minGap && this._last[name] && now - this._last[name] < minGap) return
    this._last[name] = now
    const o = this.sfxBus
    const r = 1 + (Math.random() - 0.5) * 0.12
    switch (name) {
      case 'shot': this._blip(now, 'square', 900 * r, 420, 0.06, 0.045, o); break
      case 'hit': this._blip(now, 'triangle', 340 * r, 180, 0.05, 0.07, o); break
      case 'crit': this._blip(now, 'square', 1200 * r, 600, 0.08, 0.07, o); this._blip(now, 'triangle', 300, 150, 0.06, 0.08, o); break
      case 'kill': this._noiseAt(now, 0.16, 0.22, 'lowpass', 1200, o, 200); this._blip(now, 'square', 240 * r, 60, 0.16, 0.06, o); break
      case 'pop': this._noiseAt(now, 0.12, 0.2, 'lowpass', 1600, o, 300); break
      case 'explode': this._noiseAt(now, 0.55, 0.45, 'lowpass', 900, o, 80); this._blip(now, 'sine', 110, 30, 0.5, 0.4, o); break
      case 'hurt': this._blip(now, 'sawtooth', 220, 70, 0.25, 0.18, o); this._noiseAt(now, 0.15, 0.2, 'bandpass', 900, o); break
      case 'dash': this._noiseAt(now, 0.2, 0.2, 'bandpass', 500, o, 3500); break
      case 'emp': this._blip(now, 'sine', 160, 1600, 0.45, 0.25, o); this._noiseAt(now, 0.6, 0.3, 'highpass', 300, o, 4000); break
      case 'denied': this._blip(now, 'square', 160, 140, 0.08, 0.04, o); break
      case 'xp': this._blip(now, 'sine', 1300 * r, 1700 * r, 0.05, 0.04, o); break
      case 'pickup': this._blip(now, 'sine', 700, 1400, 0.12, 0.12, o); break
      case 'heal': [523, 659, 784].forEach((f, i) => this._blip(now, 'triangle', f, f, 0.14, 0.1, o, i * 0.07)); break
      case 'core': [880, 1175, 1568].forEach((f, i) => this._blip(now, 'square', f, f, 0.1, 0.06, o, i * 0.06)); break
      case 'levelup': [523, 659, 784, 1047].forEach((f, i) => this._blip(now, 'square', f, f, 0.16, 0.07, o, i * 0.08)); break
      case 'objective': [659, 880].forEach((f, i) => this._blip(now, 'triangle', f, f, 0.18, 0.1, o, i * 0.1)); break
      case 'objectiveDone': [523, 784, 1047, 1319].forEach((f, i) => this._blip(now, 'triangle', f, f, 0.22, 0.1, o, i * 0.09)); break
      case 'ui': this._blip(now, 'square', 700, 700, 0.035, 0.035, o); break
      case 'select': this._blip(now, 'square', 880, 1320, 0.07, 0.05, o); break
      case 'back': this._blip(now, 'square', 660, 440, 0.07, 0.04, o); break
      case 'type': this._blip(now, 'square', 520 + Math.random() * 120, null, 0.02, 0.015, o); break
      case 'radio': this._noiseAt(now, 0.12, 0.08, 'bandpass', 2500, o); this._blip(now, 'sine', 1800, 1800, 0.05, 0.04, o, 0.05); break
      case 'warning':
        for (let i = 0; i < 3; i++) { this._blip(now, 'sawtooth', 440, 880, 0.35, 0.09, o, i * 0.55); this._blip(now, 'sawtooth', 880, 440, 0.18, 0.07, o, i * 0.55 + 0.35) }
        break
      case 'roar': this._blip(now, 'sawtooth', 90, 45, 0.9, 0.22, o); this._noiseAt(now, 0.9, 0.25, 'lowpass', 600, o, 120); break
      case 'charge': this._blip(now, 'sawtooth', 90, 600, 0.7, 0.07, o); break
      case 'laser': this._blip(now, 'sawtooth', 1400, 180, 0.35, 0.08, o); break
      case 'enemyShot': this._blip(now, 'triangle', 520 * r, 300, 0.06, 0.03, o); break
      case 'telegraph': this._blip(now, 'sine', 1100, 1100, 0.07, 0.05, o); break
      case 'summon': this._blip(now, 'sine', 200, 700, 0.4, 0.1, o); break
      case 'wall': this._noiseAt(now, 0.5, 0.35, 'lowpass', 400, o, 100); this._blip(now, 'square', 80, 60, 0.4, 0.1, o); break
      case 'bossDie':
        this._noiseAt(now, 1.6, 0.5, 'lowpass', 1200, o, 60)
        this._blip(now, 'sawtooth', 300, 30, 1.6, 0.25, o)
        break
      case 'victory': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this._blip(now, 'square', f, f, i === 5 ? 0.6 : 0.16, 0.08, o, i * 0.13)); break
      case 'defeat': [392, 349, 311, 262].forEach((f, i) => this._blip(now, 'triangle', f, f * 0.98, 0.35, 0.12, o, i * 0.28)); break
    }
  }
}
