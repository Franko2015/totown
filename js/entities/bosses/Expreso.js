import Boss from './Boss.js'
import { TAU, rand, circle, roundRect } from '../../engine/util.js'

// Jefe: EXPRESO TRUM. Una locomotora blindada arrastra vagones con torretas.
// Mientras quede algún vagón, la locomotora apenas recibe daño.

export class Locomotora extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'expreso', name: 'EXPRESO TRUM', r: 44, hp: 4200, color: '#ff6a3d', contact: 30, phases: [0.5], solid: false })
    this.wagons = []
    this.wp = 0
    this.angle = 0
    this.chargeA = 0
  }

  get shielded() { return this.wagons.some((w) => w.alive) }
  get shieldText() { return '⛨ BLINDADA — destruye los vagones' }
  damageMult() { return this.shielded ? 0.12 : this.state === 'stalled' ? 1.6 : 1 }

  onPhase() {
    const g = this.game
    g.banner('¡VÍA LIBRE!', 'El Expreso acelera', this.color)
    this.rate = 1.2
    this.speedMult = 1.25
    g.audio.sfx('roar')
  }

  loop() {
    const W = this.game.world.w, H = this.game.world.h, m = 260
    return [[m, m], [W - m, m], [W - m, H - m], [m, H - m]]
  }

  nextState() {
    const g = this.game
    if (this.state === 'wind') { this.setState('charge', 1.2); g.audio.sfx('dash'); return }
    if (this.state === 'charge') { this.setState(this.bumped ? 'stalled' : 'run', this.bumped ? 1.6 : 2); return }
    const n = this.choose([['run', 2.5], ['wind', this.shielded ? 1.4 : 2.4], ['whistle', 1.2]])
    if (n === 'wind') {
      this.chargeA = this.angleTo()
      this.setState('wind', 0.9)
      g.telegraph({ type: 'line', follow: this, angle: this.chargeA, len: 1400, width: this.r * 1.8, dur: 0.9 / this.rate, color: '255,106,61' })
      g.audio.sfx('charge')
    } else if (n === 'whistle') this.setState('whistle', 1.2)
    else this.setState('run', 2.6)
  }

  think(sdt, dt) {
    const g = this.game
    switch (this.state) {
      case 'idle':
      case 'run': {
        const pts = this.loop()
        const [tx, ty] = pts[this.wp % pts.length]
        if (Math.hypot(tx - this.x, ty - this.y) < 90) this.wp++
        this.steer(tx, ty, 260 * this.speedMult, dt, 2.5)
        break
      }
      case 'wind':
        this.brake(dt, 5)
        break
      case 'charge': {
        const sp = 760 * this.speedMult
        this.vx = Math.cos(this.chargeA) * sp
        this.vy = Math.sin(this.chargeA) * sp
        if (this.every('sm', 0.04, sdt)) g.particles.burst(this.x, this.y, { count: 2, color: '#999', speedMax: 80, lifeMax: 0.6 })
        if (this.bumped && this.stateAge > 0.1) {
          this.setState('stalled', 1.6)
          this.vx = this.vy = 0
          g.shake(16, 0.4)
          g.audio.sfx('explode')
          g.floatText(this.x, this.y - 60, '¡DESCARRILADO!', '#fff27a', 20)
        }
        break
      }
      case 'stalled':
        this.brake(dt, 10)
        break
      case 'whistle':
        this.brake(dt, 4)
        if (this.once('w')) {
          this.ring(this.phase > 1 ? 24 : 16, 200, { damage: 12, color: '#ffb08a', r: 7 }, rand(0, TAU))
          g.audio.sfx('warning')
          g.particles.ring(this.x, this.y, { r1: 160, color: this.color })
        }
        break
    }
    if (Math.hypot(this.vx, this.vy) > 20) this.angle = Math.atan2(this.vy, this.vx)
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    if (this.shielded) {
      ctx.strokeStyle = 'rgba(255,200,150,0.5)'
      ctx.lineWidth = 3
      circle(ctx, 0, 0, R * 1.6); ctx.stroke()
    }
    ctx.rotate(this.angle)
    ctx.fillStyle = fl ? '#fff' : '#3a1a10'
    roundRect(ctx, -R * 1.3, -R * 0.75, R * 2.4, R * 1.5, 10); ctx.fill()
    ctx.fillStyle = fl ? '#fff' : '#ff6a3d'
    roundRect(ctx, -R * 1.2, -R * 0.62, R * 1.7, R * 1.24, 8); ctx.fill()
    // quitapiedras
    ctx.fillStyle = '#ffd166'
    ctx.beginPath(); ctx.moveTo(R * 1.1, -R * 0.75); ctx.lineTo(R * 1.6, 0); ctx.lineTo(R * 1.1, R * 0.75); ctx.closePath(); ctx.fill()
    // chimenea y faro
    ctx.fillStyle = '#222'
    circle(ctx, R * 0.2, 0, R * 0.3); ctx.fill()
    ctx.fillStyle = this.state === 'wind' || this.state === 'charge' ? '#ff2a2a' : '#fff6b0'
    circle(ctx, R * 1.15, 0, 7); ctx.fill()
    ctx.restore()
  }
}

export class Vagon extends Boss {
  constructor(game, x, y, ahead, index) {
    super(game, x, y, { id: 'vagon', name: 'VAGÓN', r: 34, hp: 1350, color: '#c9b8a6', contact: 18, phases: [], solid: false })
    this.ahead = ahead
    this.index = index
    this.angle = 0
    this.fireT = 1 + index * 0.45
    this.intro = 1.4
  }

  nextState() { this.setState('follow', 5) }

  think(sdt, dt) {
    const g = this.game
    this.fireT -= sdt
    if (this.fireT <= 0) {
      this.fireT = 2.4
      this.fan(this.angleTo(), 3, 0.4, 260, { damage: 11, color: '#ffb08a', r: 6 })
      g.audio.sfx('enemyShot')
    }
  }

  move() {
    // sigue al vagón (o locomotora) de delante como una cadena
    let lead = this.ahead
    while (lead && !lead.alive && lead.ahead) lead = lead.ahead
    if (!lead) return
    const sp = 76
    const dx = this.x - lead.x, dy = this.y - lead.y
    const d = Math.hypot(dx, dy) || 1
    if (d > sp) {
      this.x = lead.x + (dx / d) * sp
      this.y = lead.y + (dy / d) * sp
    }
    this.angle = Math.atan2(lead.y - this.y, lead.x - this.x)
    this.game.clampToWorld(this)
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.rotate(this.angle)
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(-R * 1.1 + 5, -R * 0.65 + 8, R * 2.2, R * 1.3)
    ctx.fillStyle = fl ? '#fff' : '#5a4a3c'
    roundRect(ctx, -R * 1.1, -R * 0.65, R * 2.2, R * 1.3, 6); ctx.fill()
    ctx.strokeStyle = '#c9b8a6'; ctx.lineWidth = 2; ctx.stroke()
    ctx.fillStyle = '#ffd166'
    for (let i = -1; i <= 1; i++) ctx.fillRect(i * R * 0.6 - 7, -R * 0.4, 14, 10)
    const a = this.angleTo() - this.angle
    ctx.rotate(a)
    ctx.fillStyle = '#2a2a2a'
    ctx.fillRect(0, -4, R * 0.9, 8)
    ctx.fillStyle = '#ff6a3d'
    circle(ctx, 0, 0, R * 0.32); ctx.fill()
    ctx.restore()
  }
}
