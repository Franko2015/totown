import Boss from './Boss.js'
import { TAU, rand, clamp, circle, roundRect } from '../../engine/util.js'

// Jefe: ALMIRANTE ANCLA. Submarino que se sumerge (no se le puede dañar),
// reaparece bajo el jugador, lanza torpedos teledirigidos y siembra minas.
export default class Ancla extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'ancla', name: 'ALMIRANTE ANCLA', r: 52, hp: 8200, color: '#5aa9ff', contact: 26, phases: [0.5] })
    this.submerged = false
    this.tx = x
    this.ty = y
    this.angle = 0
  }

  get untargetable() { return this.submerged }
  get invulnerable() { return this.intro > 0 || this.submerged }
  damageMult() { return this.state === 'surface' ? 1.5 : 1 }

  onPhase() {
    const g = this.game
    g.banner('¡TODOS A SUS PUESTOS!', 'El Almirante dispara torpedos dobles', this.color)
    this.rate = 1.15
    g.audio.sfx('roar')
  }

  nextState() {
    const g = this.game
    switch (this.state) {
      case 'dive': {
        const p = this.player
        this.tx = clamp(p.x + rand(-60, 60), 90, g.world.w - 90)
        this.ty = clamp(p.y + rand(-60, 60), 90, g.world.h - 90)
        this.setState('under', 1.3)
        g.telegraph({ type: 'circle', x: this.tx, y: this.ty, r: 110, dur: 1.3 / this.rate, color: '90,169,255' })
        return
      }
      case 'under':
        this.x = this.tx; this.y = this.ty
        this.submerged = false
        this.setState('surface', 1.4)
        g.explosion(this.x, this.y, 110, { playerDmg: 26, color: '#8fc8ff' })
        this.ring(this.phase > 1 ? 20 : 14, 230, { damage: 12, color: '#8fc8ff', r: 7 }, rand(0, TAU))
        g.shake(16, 0.4)
        return
    }
    const n = this.choose([['dive', 2.4], ['torpedo', 2.4], ['mines', 1.5], ['broadside', 1.8], ['move', 0.8]])
    if (n === 'dive') {
      this.submerged = true
      this.setState('dive', 0.9)
      g.particles.burst(this.x, this.y, { count: 30, color: '#8fc8ff', speedMax: 300 })
      g.audio.sfx('dash')
    } else if (n === 'torpedo') this.setState('torpedo', 1.8)
    else if (n === 'mines') this.setState('mines', 1)
    else if (n === 'broadside') this.setState('broadside', 1.6)
    else this.setState('move', 1.2)
  }

  think(sdt, dt) {
    const g = this.game
    const a = this.angleTo()
    switch (this.state) {
      case 'idle':
      case 'move':
        this.hover(360, 150, dt)
        this.angle = a
        break
      case 'dive':
      case 'under': {
        this.brake(dt, 3)
        if (this.state === 'under') {
          const k = 1 - Math.exp(-dt * 2)
          this.x += (this.tx - this.x) * k
          this.y += (this.ty - this.y) * k
        }
        if (this.every('bub', 0.08, sdt)) g.particles.burst(this.x + rand(-30, 30), this.y + rand(-30, 30), { count: 1, color: '#8fc8ff', speedMax: 30, lifeMax: 0.6 })
        break
      }
      case 'surface':
        this.brake(dt, 8)
        break
      case 'torpedo': {
        this.brake(dt, 6)
        this.angle = a
        const n = this.every('t', this.phase > 1 ? 0.55 : 0.75, sdt)
        for (let i = 0; i < n; i++) {
          const pair = this.phase > 1 ? [-0.5, 0.5] : [0]
          for (const off of pair) g.fireEnemyBullet(this.x, this.y, a + off, 210, { kind: 'big', r: 10, damage: 18, life: 6, homing: 1.6, shootable: true, color: '#ff9a3c' })
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'mines':
        this.brake(dt, 6)
        if (this.once('m')) {
          const count = this.phase > 1 ? 9 : 6
          for (let i = 0; i < count; i++) g.fireEnemyBullet(this.x, this.y, (i / count) * TAU, 120, { kind: 'big', r: 13, damage: 22, life: 9, accel: -60, shootable: true, color: '#ff4d4d' })
          g.audio.sfx('summon')
        }
        break
      case 'broadside': {
        this.brake(dt, 6)
        this.angle = a + Math.PI / 2
        const n = this.every('bs', 0.32, sdt)
        for (let i = 0; i < n; i++) {
          // cañones de babor y estribor, y una ráfaga corta hacia el jugador
          this.fan(this.angle, 5, 0.9, 250, { damage: 12, color: '#8fc8ff', r: 6 })
          this.fan(this.angle + Math.PI, 5, 0.9, 250, { damage: 12, color: '#8fc8ff', r: 6 })
          this.fan(a, 3, 0.25, 300, { damage: 12, color: '#bfe0ff', r: 6 })
        }
        break
      }
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    const R = this.r
    const fl = this.flash > 0
    if (this.submerged) {
      // sombra bajo el agua
      ctx.save()
      ctx.globalAlpha = 0.35
      ctx.fillStyle = '#0a2a4a'
      ctx.beginPath(); ctx.ellipse(this.x, this.y, R * 1.4, R * 0.6, this.angle, 0, TAU); ctx.fill()
      ctx.restore()
      return
    }
    this.drawShadow(ctx, s)
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    // espuma
    ctx.strokeStyle = 'rgba(200,230,255,0.4)'
    ctx.lineWidth = 3
    circle(ctx, 0, 0, R * 1.5 + Math.sin(this.t * 4) * 4); ctx.stroke()
    ctx.rotate(this.angle)
    ctx.fillStyle = fl ? '#fff' : '#2c4a66'
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.45, R * 0.62, 0, 0, TAU); ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
    ctx.fillStyle = '#1d3346'
    roundRect(ctx, -R * 0.35, -R * 0.35, R * 0.8, R * 0.7, 8); ctx.fill()
    // escotillas
    ctx.fillStyle = '#ffd166'
    for (let i = -2; i <= 2; i++) { circle(ctx, i * R * 0.38, R * 0.42, 4); ctx.fill() }
    // sombrero de almirante
    ctx.fillStyle = '#111'
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.42, R * 0.22, 0, 0, TAU); ctx.fill()
    ctx.fillStyle = '#ffd166'
    circle(ctx, 0, 0, 5); ctx.fill()
    // periscopio
    ctx.fillStyle = '#9ab'
    ctx.fillRect(R * 0.35, -4, R * 0.6, 8)
    ctx.restore()
  }
}
