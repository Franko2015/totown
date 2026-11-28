import Boss from './Boss.js'
import { TAU, rand, clamp, circle } from '../../engine/util.js'

// Jefe: TRUMCLOUD. La IA que de verdad dirige TrumCorp. Láseres giratorios
// (cortafuegos), lluvia de datos, réplicas y teletransporte.
export default class TrumCloud extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'cloud', name: 'TRUMCLOUD', r: 62, hp: 11000, color: '#7df9ff', contact: 24, phases: [0.66, 0.33], solid: false })
    this.spin = 0
    this.beams = 2
    this.blink = 0
  }

  onPhase(n) {
    const g = this.game
    this.beams = n === 2 ? 3 : 4
    this.rate = n === 2 ? 1.1 : 1.22
    g.banner(n === 2 ? 'ACTUALIZACIÓN 2.0' : 'ACTUALIZACIÓN 3.0', n === 2 ? 'Más cortafuegos' : 'Modo pánico activado', this.color)
    g.audio.sfx('roar')
    g.shake(16, 0.5)
  }

  nextState() {
    const g = this.game
    const n = this.choose([['firewall', 2.6], ['rain', 2], ['replicas', g.enemies.length < 10 ? 1.4 : 0], ['teleport', 1.6], ['drift', 1]])
    if (n === 'firewall') {
      this.setState('firewall', this.phase > 2 ? 4.4 : 3.6)
      const dir = Math.random() < 0.5 ? 1 : -1
      for (let i = 0; i < this.beams; i++) {
        const a0 = rand(0, TAU) / this.beams + (i / this.beams) * TAU
        g.telegraph({ type: 'line', x: this.x, y: this.y, angle: a0, len: 1500, width: 26, dur: 0.8, color: '125,249,255' })
        g.schedule(0.8, () => g.laser({ owner: this, angle: a0, rot: dir * (0.55 + 0.12 * this.phase), len: 1500, width: 22, dur: this.stateT - 0.4, damage: 22, color: '125,249,255' }))
      }
      g.audio.sfx('laser')
    } else if (n === 'rain') this.setState('rain', 2.2)
    else if (n === 'replicas') this.setState('replicas', 1)
    else if (n === 'teleport') {
      this.setState('teleport', 0.6)
      this.blink = 0.6
    } else this.setState('drift', 1.4)
  }

  think(sdt, dt) {
    const g = this.game
    this.spin += dt * 0.8
    switch (this.state) {
      case 'idle':
      case 'drift':
        this.hover(380, 110, dt)
        break
      case 'firewall':
        this.brake(dt, 8)
        if (this.every('fw', 0.9, sdt)) this.ring(8 + this.phase * 2, 160, { damage: 10, color: '#7df9ff', r: 6 }, this.spin)
        break
      case 'rain': {
        this.brake(dt, 6)
        const n = this.every('r', this.phase > 1 ? 0.07 : 0.1, sdt)
        for (let i = 0; i < n; i++) {
          const p = this.player
          const x = clamp(p.x + rand(-500, 500), 30, g.world.w - 30)
          g.fireEnemyBullet(x, Math.max(20, p.y - 560), Math.PI / 2 + rand(-0.1, 0.1), 300, { damage: 10, kind: 'bolt', r: 5, color: '#a0ffb0', life: 4 })
        }
        break
      }
      case 'replicas':
        this.brake(dt, 6)
        if (this.once('rp')) {
          const count = 2 + this.phase
          for (let i = 0; i < count; i++) {
            const a = (i / count) * TAU
            g.spawnEnemy('clone', this.x + Math.cos(a) * 160, this.y + Math.sin(a) * 160, { owner: this })
          }
          g.audio.sfx('summon')
        }
        break
      case 'teleport':
        this.blink -= dt
        if (this.stateT < 0.1 && this.once('tp')) {
          const p = this.player
          const a = rand(0, TAU)
          this.x = clamp(p.x + Math.cos(a) * 380, 120, g.world.w - 120)
          this.y = clamp(p.y + Math.sin(a) * 380, 120, g.world.h - 120)
          g.particles.ring(this.x, this.y, { r1: 120, color: this.color })
          this.ring(12 + this.phase * 2, 220, { damage: 11, color: '#7df9ff', r: 6 }, rand(0, TAU))
        }
        break
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale() * (this.state === 'teleport' ? Math.max(0.2, this.stateT / 0.6) : 1)
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.globalCompositeOperation = 'lighter'
    // nube de partículas de datos
    for (let i = 0; i < 18; i++) {
      const a = this.spin * (i % 2 ? 1 : -1.4) + (i / 18) * TAU
      const rr = R * (0.9 + 0.3 * Math.sin(this.t * 2 + i))
      ctx.fillStyle = i % 3 ? 'rgba(125,249,255,0.5)' : 'rgba(255,79,216,0.5)'
      ctx.fillRect(Math.cos(a) * rr - 4, Math.sin(a) * rr - 4, 8, 8)
    }
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R)
    gr.addColorStop(0, fl ? '#ffffff' : 'rgba(125,249,255,0.9)')
    gr.addColorStop(1, 'rgba(125,249,255,0.05)')
    ctx.fillStyle = gr
    circle(ctx, 0, 0, R); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    // ojo
    const a = this.angleTo()
    ctx.fillStyle = '#04121a'
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.5, R * 0.28, 0, 0, TAU); ctx.fill()
    ctx.fillStyle = this.phase > 2 ? '#ff2a6a' : '#7df9ff'
    circle(ctx, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.1, R * 0.16); ctx.fill()
    ctx.fillStyle = '#ffd166'
    ctx.font = `900 ${Math.round(R * 0.32)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('$', 0, -R * 0.45)
    ctx.restore()
  }
}
