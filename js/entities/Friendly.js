import { TAU, circle, roundRect, dist2 } from '../engine/util.js'

// Objetivos aliados que hay que proteger: edificios (defender) y vehículos (escoltar).
const DEFS = {
  shelter: { r: 50, hp: 900, color: '#7CFF9A' },
  clinic: { r: 50, hp: 950, color: '#7CFF9A' },
  truck: { r: 30, hp: 760, color: '#ffd166' },
}

export default class Friendly {
  constructor(game, type, x, y, opts = {}) {
    const D = DEFS[type] || DEFS.shelter
    this.game = game
    this.kind = 'friendly'
    this.type = type
    this.x = x
    this.y = y
    this.r = D.r
    this.color = D.color
    this.label = opts.label || ''
    this.maxHp = Math.round(D.hp * (game.coop ? 1.25 : 1))
    this.hp = this.maxHp
    this.alive = true
    this.flash = 0
    this.t = 0
    this.path = opts.path || null
    this.seg = 0
    this.progress = 0
    this.moving = false
    this.angle = 0
    this.speed = 78
    this.hitCd = 0
    this.alarm = 0
  }

  get pct() { return Math.max(0, this.hp / this.maxHp) }

  hit(d) {
    if (!this.alive) return
    this.hp -= d
    this.flash = 0.1
    this.alarm = 1.2
    if (this.hp <= 0) {
      this.hp = 0
      this.alive = false
      this.game.friendlyLost(this)
    }
  }

  update(dt) {
    this.t += dt
    if (this.flash > 0) this.flash -= dt
    if (this.alarm > 0) this.alarm -= dt
    if (this.hitCd > 0) this.hitCd -= dt
    if (!this.path || !this.alive) return
    // escolta: solo avanza si hay un jugador cerca
    const g = this.game
    const near = g.players.some((p) => p.alive && dist2(p.x, p.y, this.x, this.y) < 340 * 340)
    this.moving = near && this.seg < this.path.length - 1
    if (!this.moving) return
    const [tx, ty] = this.path[this.seg + 1]
    const dx = tx - this.x, dy = ty - this.y
    const d = Math.hypot(dx, dy)
    const step = this.speed * dt
    this.angle = Math.atan2(dy, dx)
    if (d <= step) {
      this.x = tx; this.y = ty
      this.seg++
    } else {
      this.x += (dx / d) * step
      this.y += (dy / d) * step
    }
    // progreso total del recorrido (0..1)
    let total = 0, done = 0
    for (let i = 0; i < this.path.length - 1; i++) {
      const L = Math.hypot(this.path[i + 1][0] - this.path[i][0], this.path[i + 1][1] - this.path[i][1])
      total += L
      if (i < this.seg) done += L
      else if (i === this.seg) done += Math.hypot(this.x - this.path[i][0], this.y - this.path[i][1])
    }
    this.progress = total ? Math.min(1, done / total) : 1
  }

  get arrived() { return !!this.path && this.seg >= this.path.length - 1 }

  drawPath(ctx) {
    if (!this.path) return
    ctx.save()
    ctx.strokeStyle = 'rgba(255,209,102,0.35)'
    ctx.lineWidth = 6
    ctx.setLineDash([16, 14])
    ctx.lineDashOffset = -this.t * 40
    ctx.beginPath()
    ctx.moveTo(this.x, this.y)
    for (let i = this.seg + 1; i < this.path.length; i++) ctx.lineTo(this.path[i][0], this.path[i][1])
    ctx.stroke()
    const end = this.path[this.path.length - 1]
    ctx.setLineDash([])
    ctx.strokeStyle = '#7CFF9A'
    ctx.lineWidth = 3
    circle(ctx, end[0], end[1], 46); ctx.stroke()
    ctx.fillStyle = 'rgba(124,255,154,0.12)'
    ctx.fill()
    ctx.restore()
  }

  draw(ctx) {
    if (!this.alive) return
    const fl = this.flash > 0
    const r = this.r
    ctx.save()
    ctx.translate(this.x, this.y)
    // aro de protección
    ctx.strokeStyle = this.alarm > 0 && Math.floor(this.t * 10) % 2 ? '#ff4d6d' : 'rgba(124,255,154,0.55)'
    ctx.lineWidth = 3
    ctx.setLineDash([10, 8])
    ctx.lineDashOffset = this.t * 20
    circle(ctx, 0, 0, r + 14); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.beginPath(); ctx.ellipse(5, r * 0.5, r * 1.05, r * 0.55, 0, 0, TAU); ctx.fill()
    if (this.type === 'truck') {
      ctx.rotate(this.angle)
      ctx.fillStyle = fl ? '#fff' : '#f2b134'
      roundRect(ctx, -r * 1.3, -r * 0.75, r * 2.6, r * 1.5, 8); ctx.fill()
      ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = '#5ad1ff'
      ctx.fillRect(r * 0.6, -r * 0.6, r * 0.55, r * 1.2)
      ctx.fillStyle = '#ff6b6b'
      ctx.fillRect(-r * 1.1, -r * 0.2, r * 1.4, r * 0.4)
      if (this.moving) {
        ctx.fillStyle = 'rgba(255,255,200,0.7)'
        circle(ctx, r * 1.35, -r * 0.45, 4); ctx.fill()
        circle(ctx, r * 1.35, r * 0.45, 4); ctx.fill()
      }
    } else {
      ctx.fillStyle = fl ? '#fff' : this.type === 'clinic' ? '#e8f4ff' : '#c9b8a6'
      roundRect(ctx, -r, -r * 0.85, r * 2, r * 1.7, 8); ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = this.type === 'clinic' ? '#ff4d6d' : '#4fc3f7'
      if (this.type === 'clinic') {
        ctx.fillRect(-7, -r * 0.55, 14, r * 0.8)
        ctx.fillRect(-r * 0.4, -r * 0.2, r * 0.8, 14)
      } else {
        for (let i = -1; i <= 1; i++) ctx.fillRect(i * r * 0.55 - 8, -r * 0.45, 16, 16)
        ctx.fillStyle = '#8a5a3a'
        ctx.fillRect(-10, r * 0.3, 20, r * 0.55)
      }
    }
    ctx.restore()
    // etiqueta y vida
    const w = 90
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(this.x - w / 2, this.y - r - 30, w, 7)
    const pct = this.pct
    ctx.fillStyle = pct > 0.5 ? '#46e08a' : pct > 0.25 ? '#ffb347' : '#ff4d6d'
    ctx.fillRect(this.x - w / 2, this.y - r - 30, w * pct, 7)
    if (this.label) {
      ctx.font = '800 12px "Bahnschrift","Segoe UI",sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#7CFF9A'
      ctx.fillText(this.label, this.x, this.y - r - 36)
    }
  }
}
