import Entity from '../engine/Entity.js'

export default class EnemyBullet extends Entity {
  constructor(game, x, y, vx, vy, opts = {}) {
    super(game, x, y, 16, 16)
    this.vx = vx
    this.vy = vy
    this.alive = true
    this.damage = opts.damage || 15
    this.lifetime = opts.lifetime || 5
    this.age = 0
  }

  update(dt) {
    this.x += this.vx * dt
    this.y += this.vy * dt
    this.age += dt

    if (this.age > this.lifetime) {
      this.alive = false
    }

    // Keep in world bounds
    if (this.x < 0 || this.x > this.game.worldWidth ||
        this.y < 0 || this.y > this.game.worldHeight) {
      this.alive = false
    }
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2
    const radius = this.w / 2
    
    // Outer glow
    ctx.fillStyle = 'rgba(255, 100, 100, 0.4)'
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2)
    ctx.fill()
    
    // Inner glow
    ctx.fillStyle = 'rgba(255, 150, 150, 0.6)'
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2)
    ctx.fill()
    
    // Main bullet - bright red
    ctx.fillStyle = '#FF3333'
    ctx.shadowColor = 'rgba(255, 50, 50, 0.9)'
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()
    
    // Highlight
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.beginPath()
    ctx.arc(cx - 2, cy - 2, radius * 0.3, 0, Math.PI * 2)
    ctx.fill()
    
    ctx.restore()
  }
}
