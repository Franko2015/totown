import Entity from '../engine/Entity.js'

export default class MiniBoss extends Entity {
  constructor(game, x, y) {
    super(game, x, y, 40, 40)
    this.speed = 250 // Much faster than normal enemies
    // MiniBoss HP increases by 5% per level
    const levelMultiplier = Math.pow(1.05, Math.max(0, game.level - 5))
    this.maxHp = Math.ceil(800 * levelMultiplier)
    this.hp = this.maxHp
    this.contactDamage = 20
    this.alive = true
    this.dashTimer = 0
    this.dashCooldown = 2
    this.dashing = false
    this.dashDuration = 0.3
    this.dashDistance = 0
    this.hitFlash = 0
  }

  update(dt) {
    const player = this.game.player
    if (!player) return

    const cx = player.x + player.w / 2
    const cy = player.y + player.h / 2
    const ex = this.x + this.w / 2
    const ey = this.y + this.h / 2
    const dx = cx - ex
    const dy = cy - ey
    const dist = Math.hypot(dx, dy) || 1

    if (this.dashing) {
      // Continue dash in current direction
      this.dashDistance += this.speed * 1.5 * dt
      if (this.dashDistance > 200) {
        this.dashing = false
        this.dashTimer = this.dashCooldown
      }
    } else {
      // Normal movement
      this.dashTimer -= dt
      this.vx = (dx / dist) * this.speed
      this.vy = (dy / dist) * this.speed

      // Dash attack when close
      if (dist < 300 && this.dashTimer <= 0) {
        this.dashing = true
        this.dashDistance = 0
        this.vx = (dx / dist) * (this.speed * 1.5)
        this.vy = (dy / dist) * (this.speed * 1.5)
      }
    }

    this.x += this.vx * dt
    this.y += this.vy * dt

    if (this.hitFlash > 0) this.hitFlash -= dt
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2

    const t = (this.game && this.game.time) ? this.game.time : 0
    const flash = this.hitFlash > 0 ? Math.min(1, this.hitFlash / 0.12) : 0
    const r = this.w / 2

    // Purple/magenta color for mini boss
    const base = this.dashing ? '#FF1493' : '#9932CC'
    const glow = this.dashing ? 'rgba(255, 20, 147, 0.6)' : 'rgba(153, 50, 204, 0.6)'

    ctx.save()
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2)
    g.addColorStop(0, `rgba(255,255,255,${0.2 + flash * 0.25})`)
    g.addColorStop(0.35, glow)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(t * 0.8)

    ctx.shadowColor = glow
    ctx.shadowBlur = 14
    ctx.lineWidth = 3
    ctx.strokeStyle = flash > 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255, 160, 255, 0.55)'
    ctx.fillStyle = flash > 0 ? '#FFFFFF' : base

    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10
      const rr = (i % 2 === 0) ? r * 1.25 : r * 0.9
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    // core
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9)
    core.addColorStop(0, `rgba(255,255,255,${0.55 + flash * 0.35})`)
    core.addColorStop(1, 'rgba(20,0,25,0.35)')
    ctx.fillStyle = core
    ctx.beginPath()
    ctx.arc(0, 0, r * (0.55 + Math.sin(t * 7) * 0.03), 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()

    // Fast speed indicator - streaks
    if (this.dashing) {
      ctx.strokeStyle = 'rgba(255, 20, 147, 0.5)'
      ctx.lineWidth = 2
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath()
        ctx.arc(cx - i * 8, cy, this.w / 2 - i * 2, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    // HP bar
    const pct = Math.max(0, this.hp / this.maxHp)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(this.x - 5, this.y - 15, this.w + 10, 6)
    ctx.fillStyle = '#FF1493'
    ctx.fillRect(this.x - 5, this.y - 15, (this.w + 10) * pct, 6)

    ctx.restore()
  }

  takeDamage(d) {
    this.hp -= d
    this.hitFlash = 0.12
    if (this.hp <= 0) {
      this.alive = false
    }
  }
}
