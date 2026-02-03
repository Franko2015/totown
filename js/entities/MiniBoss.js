import Entity from '../engine/Entity.js'

export default class MiniBoss extends Entity {
  constructor(game, x, y) {
    super(game, x, y, 40, 40)
    this.speed = 280 // Much faster than normal enemies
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
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2

    // Purple/magenta color for mini boss
    ctx.fillStyle = this.dashing ? '#FF1493' : '#9932CC'
    ctx.shadowColor = 'rgba(153, 50, 204, 0.6)'
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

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
    if (this.hp <= 0) {
      this.alive = false
    }
  }
}
