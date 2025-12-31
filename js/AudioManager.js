export default class AudioManager{
  constructor(){
    try{
      this.ctx = new (window.AudioContext||window.webkitAudioContext)()
    }catch(e){
      this.ctx = null
    }
    this.master = this.ctx ? this.ctx.createGain() : null
    if(this.master){
      this.master.gain.value = 0.8
      this.master.connect(this.ctx.destination)
    }
    // separate sub-gains for music and sfx so user can control independently
    if(this.ctx){
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.6; this.musicGain.connect(this.master)
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.9; this.sfxGain.connect(this.master)
    } else { this.musicGain = null; this.sfxGain = null }
    this.bgNodes = []
    this.bgPlaying = false
    this._bgInterval = null
    // enabled flags for specific sounds
    this._enabled = {
      shot: true,
      enemyHit: true,
      enemyDie: true,
      playerHurt: true,
      levelUp: true,
      start: true,
      gameOver: true
    }
  }

  // create a simple looping background using mix of oscillators
  playBackground(){
    if(!this.ctx) return
    if(this.bgPlaying) return
    this.bgPlaying = true
    const t = this.ctx.currentTime
    // Warm pad (two detuned triangle oscillators) through gentle lowpass
    const pad1 = this.ctx.createOscillator(); pad1.type = 'triangle'; pad1.frequency.value = 110
    const pad2 = this.ctx.createOscillator(); pad2.type = 'triangle'; pad2.frequency.value = 138.59
    const padG = this.ctx.createGain(); padG.gain.value = 0.06
    const padLP = this.ctx.createBiquadFilter(); padLP.type = 'lowpass'; padLP.frequency.value = 1200
    pad1.connect(padG); pad2.connect(padG); padG.connect(padLP); padLP.connect(this.musicGain || this.master)
    pad1.start(t); pad2.start(t)
    // slow LFO for warmth
    const lfo = this.ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value = 0.12
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.03
    lfo.connect(lfoGain); lfoGain.connect(padG.gain); lfo.start(t)

    // gentle arpeggio (repeating notes) for character
    const arpNotes = [220, 275, 330, 440]
    let arpIndex = 0
    this._bgInterval = setInterval(()=>{
      const now = this.ctx.currentTime
      const freq = arpNotes[arpIndex % arpNotes.length]
      const o = this.ctx.createOscillator(); o.type='sine'; o.frequency.value = freq
      const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.musicGain || this.master)
      o.connect(g)
      o.start(now)
      g.gain.exponentialRampToValueAtTime(0.2, now + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
      o.stop(now + 0.55)
      arpIndex += 1
    }, 420)

    this.bgNodes = [pad1,pad2,padG,padLP,lfo,lfoGain]
  }

  pauseBackground(){
    if(!this.ctx) return
    if(!this.bgPlaying) return
    this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02)
  }

  resumeBackground(){
    if(!this.ctx) return
    if(!this.bgPlaying) return
    this.master.gain.setTargetAtTime(0.8, this.ctx.currentTime, 0.02)
  }

  stopBackground(){
    if(!this.ctx) return
    if(!this.bgPlaying) return
    try{
      this.bgNodes.forEach(n=>{ if(n && n.stop) try{ n.stop() }catch(e){}; if(n && n.disconnect) try{ n.disconnect() }catch(e){} })
      if(this._bgInterval) { clearInterval(this._bgInterval); this._bgInterval = null }
    }catch(e){}
    this.bgNodes = []
    this.bgPlaying = false
  }

  // play a short game over melody
  playGameOver(){
    if(!this.ctx) return
    // stop bg to switch
    this.stopBackground()
    const now = this.ctx.currentTime
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.musicGain || this.master)
    const o = this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value = 440
    o.connect(g)
    o.start(now)
    g.gain.exponentialRampToValueAtTime(0.3, now + 0.02)
    // descend
    o.frequency.linearRampToValueAtTime(110, now + 1.6)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)
    o.stop(now + 1.9)
  }

  // short pleasing shot sound
  playShot(){
    if(!this.ctx) return
    if(!this.isEnabled('shot')) return
    const now = this.ctx.currentTime
    const o = this.ctx.createOscillator(); o.type='triangle'; o.frequency.value = 900
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.sfxGain || this.master)
    const hp = this.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value = 400
    o.connect(hp); hp.connect(g)
    o.start(now)
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
    o.frequency.exponentialRampToValueAtTime(400, now + 0.12)
    o.stop(now + 0.14)
  }
  playEnemyHit(){
    if(!this.ctx) return
    if(!this.isEnabled('enemyHit')) return
    const now = this.ctx.currentTime
    const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = 1400
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.sfxGain || this.master)
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600
    o.connect(hp); hp.connect(g)
    o.start(now)
    g.gain.exponentialRampToValueAtTime(0.09, now + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
    o.stop(now + 0.13)
  }

  playEnemyDie(){
    if(!this.ctx) return
    if(!this.isEnabled('enemyDie')) return
    const now = this.ctx.currentTime
    const o1 = this.ctx.createOscillator(); o1.type='sawtooth'; o1.frequency.value = 600
    const o2 = this.ctx.createOscillator(); o2.type='triangle'; o2.frequency.value = 420
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.sfxGain || this.master)
    const lp = this.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value = 1000
    o1.connect(lp); o2.connect(lp); lp.connect(g)
    o1.start(now); o2.start(now)
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.006)
    o1.frequency.exponentialRampToValueAtTime(120, now + 0.9)
    o2.frequency.exponentialRampToValueAtTime(80, now + 0.9)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1)
    o1.stop(now + 1.12); o2.stop(now + 1.12)
  }

  playPlayerHurt(){
    if(!this.ctx) return
    if(!this.isEnabled('playerHurt')) return
    const now = this.ctx.currentTime
    // low thud using detuned saws
    const o1 = this.ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 180
    const o2 = this.ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 200
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.sfxGain || this.master)
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900
    o1.connect(lp); o2.connect(lp); lp.connect(g)
    o1.start(now); o2.start(now)
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6)
    o1.stop(now + 0.62); o2.stop(now + 0.62)
  }

  setMasterVolume(v){
    if(!this.master) return
    const val = Math.max(0, Math.min(1, Number(v)))
    this.master.gain.setTargetAtTime(val, this.ctx.currentTime, 0.02)
  }

  setMusicVolume(v){ if(!this.musicGain) return; const val = Math.max(0,Math.min(1,Number(v))); this.musicGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.02) }
  setSfxVolume(v){ if(!this.sfxGain) return; const val = Math.max(0,Math.min(1,Number(v))); this.sfxGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.02) }

  // enable/disable specific sound keys (shot, enemyHit, enemyDie, playerHurt, levelUp, start, gameOver)
  setEnabled(key, val){ if(typeof this._enabled[key] !== 'undefined') this._enabled[key] = !!val }
  isEnabled(key){ return !!this._enabled[key] }

  playLevelUp(){
    if(!this.ctx) return
    if(!this.isEnabled('levelUp')) return
    const now = this.ctx.currentTime
    const notes = [660, 880, 990]
    notes.forEach((f, i)=>{
      const o = this.ctx.createOscillator(); o.type='sine'; o.frequency.value = f
      const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.musicGain || this.master)
      o.connect(g); o.start(now + i*0.12)
      g.gain.exponentialRampToValueAtTime(0.18, now + i*0.12 + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i*0.12 + 0.32)
      o.stop(now + i*0.12 + 0.34)
    })
  }

  playStart(){
    if(!this.ctx) return
    if(!this.isEnabled('start')) return
    const now = this.ctx.currentTime
    const o = this.ctx.createOscillator(); o.type='triangle'; o.frequency.value = 440
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.musicGain || this.master)
    o.connect(g); o.start(now)
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4)
    o.stop(now + 0.42)
  }
}
