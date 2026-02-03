import Entity from '../engine/Entity.js'

export default class Boss extends Entity {
  constructor(game, x, y) {
    super(game, x, y, 64, 64)
    this.speed = 100
    // Boss HP increases by 5% per level
    const levelMultiplier = Math.pow(1.5, Math.max(0, game.level - 10))
    this.maxHp = Math.ceil(3000 * levelMultiplier)
    this.hp = this.maxHp
    this.contactDamage = 50
    this.alive = true
    this.shootTimer = 0
    this.shootInterval = 0.8
    this.actionTimer = 0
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

    // Move towards player but stop at some distance
    if (dist > 150) {
      this.vx = (dx / dist) * this.speed
      this.vy = (dy / dist) * this.speed
    } else {
      this.vx = 0
      this.vy = 0
    }

    this.x += this.vx * dt
    this.y += this.vy * dt

    // Shooting pattern: burst of projectiles
    this.shootTimer -= dt
    if (this.shootTimer <= 0) {
      this._shootBurst(cx, cy, ex, ey)
      this.shootTimer = this.shootInterval
    }
  }

  _shootBurst(px, py, ex, ey) {
    const dx = px - ex
    const dy = py - ey
    const baseAngle = Math.atan2(dy, dx)
    const bulletSpeed = 400
    const bulletCount = 5

    for (let i = 0; i < bulletCount; i++) {
      const angle = baseAngle + ((i - Math.floor(bulletCount / 2)) * Math.PI / 6)
      const vx = Math.cos(angle) * bulletSpeed
      const vy = Math.sin(angle) * bulletSpeed
      // Boss shoots enemy bullets
      this.game.spawnEnemyBullet(ex, ey, vx, vy, { damage: 30 })
    }
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2

    // Main body - red crown-like shape for boss
    ctx.fillStyle = '#FF0000'
    ctx.shadowColor = 'rgba(255, 0, 0, 0.8)'
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    // Boss crown spikes
    ctx.strokeStyle = '#FF6666'
    ctx.lineWidth = 3
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8
      const x1 = cx + Math.cos(angle) * (this.w / 2)
      const y1 = cy + Math.sin(angle) * (this.h / 2)
      const x2 = cx + Math.cos(angle) * (this.w / 2 + 8)
      const y2 = cy + Math.sin(angle) * (this.h / 2 + 8)
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    }

    // HP bar
    const maxHp = 500
    const pct = Math.max(0, this.hp / maxHp)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(this.x - 10, this.y - 20, this.w + 20, 8)
    ctx.fillStyle = '#FF6666'
    ctx.fillRect(this.x - 10, this.y - 20, (this.w + 20) * pct, 8)

    // Boss label
    ctx.fillStyle = '#FFF'
    ctx.font = 'bold 12px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText('BOSS', cx, this.y - 25)

    ctx.restore()
  }

  takeDamage(d) {
    this.hp -= d
    if (this.hp <= 0) {
      this.alive = false
    }
  }
}
