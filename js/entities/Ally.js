import { TAU, circle } from '../engine/util.js'

// Dron aliado que acompaña a un jugador y dispara a los enemigos cercanos.
// type: 'chatarrin' (el Recolector reprogramado) o 'drone' (comprado en el Taller)
export default class Ally {
  constructor(game, owner, type, slot = 0) {
    this.game = game
    this.owner = owner
    this.type = type
    this.slot = slot
    this.x = owner.x
    this.y = owner.y
    this.r = type === 'chatarrin' ? 13 : 10
    this.t = slot * 2
    this.fireT = 0.5 + slot * 0.3
    this.aim = 0
    this.color = type === 'chatarrin' ? '#ffb347' : '#7ad7ff'
  }

  update(dt) {
    const g = this.game
    const o = this.owner
    this.t += dt
    const a = this.t * 1.3 + this.slot * Math.PI
    const tx = o.x + Math.cos(a) * 58, ty = o.y + Math.sin(a) * 58 - 10
    const k = 1 - Math.exp(-dt * 6)
    this.x += (tx - this.x) * k
    this.y += (ty - this.y) * k
    if (!o.alive) return
    this.fireT -= dt
    const target = g.nearestTarget(this.x, this.y, 520)
    if (target) this.aim = Math.atan2(target.y - this.y, target.x - this.x)
    if (this.fireT <= 0 && target && g.canFire()) {
      this.fireT = this.type === 'chatarrin' ? 0.55 : 0.7
      const sp = 820
      g.firePlayerBullet({
        x: this.x, y: this.y, vx: Math.cos(this.aim) * sp, vy: Math.sin(this.aim) * sp,
        r: 4, damage: o.damage * (this.type === 'chatarrin' ? 0.55 : 0.45), crit: false,
        pierce: 0, bounce: 0, explosive: 0, life: 0.65, color: this.color,
      })
    }
  }

  draw(ctx) {
    const o = this.owner
    if (!o.alive) return
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = this.color + '33'
    circle(ctx, 0, 0, this.r * 1.9); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    if (this.type === 'chatarrin') {
      ctx.rotate(this.t * 4)
      ctx.fillStyle = '#4a2f14'
      ctx.beginPath()
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, rr = i % 2 ? this.r : this.r * 1.25; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
      ctx.closePath(); ctx.fill()
      ctx.rotate(-this.t * 4)
      ctx.fillStyle = '#ff9f1c'
      circle(ctx, 0, 0, this.r * 0.75); ctx.fill()
      ctx.fillStyle = '#4ff0d0'
      circle(ctx, Math.cos(this.aim) * 3, Math.sin(this.aim) * 3, this.r * 0.32); ctx.fill()
    } else {
      ctx.rotate(this.aim)
      ctx.fillStyle = '#1a3a4a'
      ctx.beginPath(); ctx.moveTo(this.r * 1.3, 0); ctx.lineTo(-this.r, this.r); ctx.lineTo(-this.r * 0.5, 0); ctx.lineTo(-this.r, -this.r); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = this.color; ctx.lineWidth = 2; ctx.stroke()
    }
    ctx.restore()
  }
}
