import { TAU, rand, circle } from '../engine/util.js'

const SIZES = { xp: 6, heal: 11, emp: 11, core: 13, magnet: 11 }

export default class Pickup {
  constructor(game, type, x, y, value = 1) {
    this.game = game
    this.type = type
    this.x = x
    this.y = y
    this.value = value
    this.r = type === 'xp' ? (value >= 8 ? 9 : value >= 4 ? 7 : 5.5) : SIZES[type]
    const a = rand(0, TAU), sp = rand(40, 170)
    this.vx = Math.cos(a) * sp
    this.vy = Math.sin(a) * sp
    this.life = type === 'core' ? Infinity : type === 'xp' ? 30 : 16
    this.age = 0
    this.magnetized = false
    this.pull = 200
    this.alive = true
  }

  update(dt) {
    const p = this.game.targetPlayer(this.x, this.y)
    this.age += dt
    this.life -= dt
    if (this.life <= 0) { this.alive = false; return }
    const dx = p.x - this.x, dy = p.y - this.y
    const d = Math.hypot(dx, dy) || 1
    const range = this.type === 'xp' ? p.magnet : 75
    if (p.alive && (this.magnetized || d < range)) {
      this.magnetized = true
      this.pull = Math.min(950, this.pull + dt * 1500)
      this.vx = (dx / d) * this.pull
      this.vy = (dy / d) * this.pull
    } else {
      const f = Math.exp(-dt * 4)
      this.vx *= f
      this.vy *= f
    }
    this.x += this.vx * dt
    this.y += this.vy * dt
    if (p.alive && d < p.r + this.r + 4) {
      this.alive = false
      this.game.collect(this, p)
    }
  }

  draw(ctx) {
    const t = this.game.time
    if (this.life < 3 && Math.floor(this.life * 8) % 2 === 0) return
    const bob = Math.sin(t * 4 + this.x) * 2
    ctx.save()
    ctx.translate(this.x, this.y + bob)
    switch (this.type) {
      case 'xp': {
        const col = this.value >= 8 ? '#d37bff' : this.value >= 4 ? '#5fd3ff' : '#6dff9a'
        ctx.rotate(t * 2 + this.x)
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = col
        ctx.globalAlpha = 0.3
        circle(ctx, 0, 0, this.r * 1.8); ctx.fill()
        ctx.globalAlpha = 1
        ctx.beginPath(); ctx.moveTo(0, -this.r); ctx.lineTo(this.r * 0.7, 0); ctx.lineTo(0, this.r); ctx.lineTo(-this.r * 0.7, 0); ctx.closePath(); ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.globalAlpha = 0.7
        ctx.beginPath(); ctx.moveTo(0, -this.r * 0.6); ctx.lineTo(this.r * 0.3, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill()
        break
      }
      case 'heal':
        ctx.fillStyle = 'rgba(92,255,138,0.25)'
        circle(ctx, 0, 0, this.r + 6 + Math.sin(t * 6) * 2); ctx.fill()
        ctx.fillStyle = '#0d3b1e'
        circle(ctx, 0, 0, this.r); ctx.fill()
        ctx.fillStyle = '#5cff8a'
        ctx.fillRect(-7, -2.5, 14, 5)
        ctx.fillRect(-2.5, -7, 5, 14)
        break
      case 'emp':
        ctx.fillStyle = 'rgba(122,215,255,0.25)'
        circle(ctx, 0, 0, this.r + 6 + Math.sin(t * 6) * 2); ctx.fill()
        ctx.fillStyle = '#0b2540'
        circle(ctx, 0, 0, this.r); ctx.fill()
        ctx.fillStyle = '#7ad7ff'
        ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(-5, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 8); ctx.lineTo(5, -1); ctx.lineTo(0, -1); ctx.closePath(); ctx.fill()
        break
      case 'magnet':
        ctx.fillStyle = 'rgba(255,122,217,0.25)'
        circle(ctx, 0, 0, this.r + 6 + Math.sin(t * 6) * 2); ctx.fill()
        ctx.strokeStyle = '#ff7ad9'
        ctx.lineWidth = 4
        ctx.beginPath(); ctx.arc(0, 1, 6, 0, Math.PI); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-6, -6); ctx.moveTo(6, 1); ctx.lineTo(6, -6); ctx.stroke()
        break
      case 'core': {
        ctx.strokeStyle = 'rgba(255,209,102,0.6)'
        ctx.lineWidth = 2
        circle(ctx, 0, 0, this.r + 10 + Math.sin(t * 5) * 3); ctx.stroke()
        ctx.rotate(t * 1.5)
        ctx.fillStyle = '#ffd166'
        ctx.fillRect(-this.r * 0.75, -this.r * 0.75, this.r * 1.5, this.r * 1.5)
        ctx.fillStyle = '#fff3cf'
        ctx.fillRect(-this.r * 0.35, -this.r * 0.35, this.r * 0.7, this.r * 0.7)
        break
      }
    }
    ctx.restore()
  }
}
