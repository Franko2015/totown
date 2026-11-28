import Boss from './Boss.js'
import { TAU, rand, circle, roundRect } from '../../engine/util.js'

// Jefe: LA DEMOLEDORA. Una grúa con bola de demolición que gira a su alrededor,
// lanza escombros y barre la zona con ladrillos.
export default class Grua extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'grua', name: 'LA DEMOLEDORA', r: 60, hp: 6800, color: '#ffcc00', contact: 28, phases: [0.5] })
    this.armA = 0
    this.armLen = 0
    this.armWant = 0
    this.balls = 1
    this.spinDir = 1
  }

  onPhase() {
    const g = this.game
    g.banner('¡SIN FRENOS!', 'La Demoledora suelta una segunda bola', this.color)
    this.balls = 2
    this.rate = 1.12
    g.shake(14, 0.5)
    g.audio.sfx('roar')
  }

  ballPositions() {
    const out = []
    for (let i = 0; i < this.balls; i++) {
      const a = this.armA + (i / this.balls) * TAU
      out.push({ x: this.x + Math.cos(a) * this.armLen, y: this.y + Math.sin(a) * this.armLen, r: 34 })
    }
    return out
  }

  nextState() {
    const n = this.choose([['swing', 3], ['debris', 2], ['bricks', 2], ['summon', this.game.enemies.length < 8 ? 1 : 0], ['move', 1]])
    if (n === 'swing') {
      this.spinDir = Math.random() < 0.5 ? 1 : -1
      this.setState('swing', this.phase > 1 ? 4.2 : 3.4)
      this.game.telegraph({ type: 'circle', follow: this, r: 260, dur: 0.6, color: '255,204,0' })
      this.game.audio.sfx('charge')
    } else if (n === 'debris') this.setState('debris', 1.6)
    else if (n === 'bricks') this.setState('bricks', 1.8)
    else if (n === 'summon') this.setState('summon', 1)
    else this.setState('move', 1.3)
  }

  think(sdt, dt) {
    const g = this.game
    // la bola se recoge salvo durante el giro
    this.armWant = this.state === 'swing' ? 240 : 70
    this.armLen += (this.armWant - this.armLen) * Math.min(1, dt * 3)
    this.armA += dt * this.spinDir * (this.state === 'swing' ? (this.phase > 1 ? 2.6 : 2.1) : 0.8)
    // daño de la bola
    if (this.armLen > 120) {
      for (const b of this.ballPositions()) {
        for (const p of g.players) {
          if (p.alive && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.r) g.damagePlayer(26, b.x, b.y, p)
        }
        for (const f of g.friendlies) if (f.alive && Math.hypot(f.x - b.x, f.y - b.y) < b.r + f.r && f.hitCd <= 0) { f.hit(40); f.hitCd = 0.6 }
      }
    }
    switch (this.state) {
      case 'idle':
      case 'move':
        this.steer(this.player.x, this.player.y, 70 * this.speedMult, dt)
        break
      case 'swing':
        this.steer(this.player.x, this.player.y, 45, dt)
        break
      case 'debris': {
        this.brake(dt, 6)
        const n = this.every('d', this.phase > 1 ? 0.28 : 0.4, sdt)
        for (let i = 0; i < n; i++) {
          const p = this.player
          const x = p.x + rand(-180, 180), y = p.y + rand(-180, 180)
          g.telegraph({ type: 'circle', x, y, r: 64, dur: 1.0, color: '255,204,0' })
          g.schedule(1.0, () => g.explosion(x, y, 64, { playerDmg: 20, color: '#c8a060' }))
        }
        break
      }
      case 'bricks': {
        this.brake(dt, 6)
        const n = this.every('b', this.phase > 1 ? 0.45 : 0.6, sdt)
        for (let i = 0; i < n; i++) {
          this.fan(this.angleTo(), this.phase > 1 ? 7 : 5, 1.1, 230, { kind: 'brick', r: 10, damage: 14, color: '#c8733a' })
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'summon':
        this.brake(dt, 6)
        if (this.once('s')) {
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * TAU
            g.spawnEnemy(i === 0 ? 'mortar' : 'grunt', this.x + Math.cos(a) * 110, this.y + Math.sin(a) * 110)
          }
          g.audio.sfx('summon')
        }
        break
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const R = this.r
    const fl = this.flash > 0
    // cadenas y bolas
    for (const b of this.ballPositions()) {
      ctx.strokeStyle = '#6a6a6a'
      ctx.lineWidth = 5
      ctx.setLineDash([8, 5])
      ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(b.x, b.y); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#2a2a2e'
      circle(ctx, b.x, b.y, b.r * s); ctx.fill()
      ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.15)'
      circle(ctx, b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.3); ctx.fill()
    }
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.fillStyle = fl ? '#fff' : '#ffcc00'
    roundRect(ctx, -R, -R * 0.8, R * 2, R * 1.6, 12); ctx.fill()
    ctx.save()
    roundRect(ctx, -R, -R * 0.8, R * 2, R * 1.6, 12); ctx.clip()
    ctx.fillStyle = 'rgba(20,16,4,0.6)'
    for (let i = -6; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 24, R); ctx.lineTo(i * 24 + 12, R); ctx.lineTo(i * 24 + 12 + R * 0.5, R * 0.55); ctx.lineTo(i * 24 + R * 0.5, R * 0.55); ctx.closePath(); ctx.fill() }
    ctx.restore()
    ctx.strokeStyle = '#3a3010'; ctx.lineWidth = 4
    roundRect(ctx, -R, -R * 0.8, R * 2, R * 1.6, 12); ctx.stroke()
    // cabina
    ctx.fillStyle = '#1a1a22'
    roundRect(ctx, -R * 0.5, -R * 0.55, R, R * 0.6, 8); ctx.fill()
    const a = this.angleTo()
    ctx.fillStyle = this.state === 'swing' ? '#ff2a2a' : '#7df9ff'
    circle(ctx, Math.cos(a) * 10 - 12, -R * 0.25, 7); ctx.fill()
    circle(ctx, Math.cos(a) * 10 + 12, -R * 0.25, 7); ctx.fill()
    // eje de la pluma
    ctx.fillStyle = '#555'
    circle(ctx, 0, 0, 14); ctx.fill()
    ctx.restore()
  }
}
