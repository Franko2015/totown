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
    this.bgNodes = []
    this.bgPlaying = false
  }

  // create a simple looping background using mix of oscillators
  playBackground(){
    if(!this.ctx) return
    if(this.bgPlaying) return
    this.bgPlaying = true
    const t = this.ctx.currentTime
    // two detuned oscillators + lowpass
    const o1 = this.ctx.createOscillator(); o1.type='sine'; o1.frequency.value = 220
    const o2 = this.ctx.createOscillator(); o2.type='sine'; o2.frequency.value = 110
    const g = this.ctx.createGain(); g.gain.value = 0.08
    const lp = this.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value = 1200
    o1.connect(g); o2.connect(g); g.connect(lp); lp.connect(this.master)
    o1.start(t); o2.start(t)
    this.bgNodes = [o1,o2,g,lp]
    // subtle amplitude LFO
    const lfo = this.ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value = 0.25
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.04
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    lfo.start(t)
    this.bgNodes.push(lfo,lfoGain)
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
      this.bgNodes.forEach(n=>{ if(n.stop) n.stop(); if(n.disconnect) n.disconnect() })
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
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.master)
    const o = this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value = 440
    o.connect(g)
    o.start(now)
    g.gain.exponentialRampToValueAtTime(0.3, now + 0.02)
    // descend
    o.frequency.linearRampToValueAtTime(110, now + 1.6)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)
    o.stop(now + 1.9)
  }
}
