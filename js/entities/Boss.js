import Entity from '../engine/Entity.js'

export default class Boss extends Entity {
  constructor(game, x, y, opts = {}) {
    super(game, x, y, 64, 64)
    this.appearance = Math.max(1, opts.appearance ?? 1)
    const tier = this.appearance

    // Intentar cargar imagen PNG si existe
    this.image = new Image()
    this.imageLoaded = false
    this.image.src = 'img/boss.png'
    this.image.onload = () => {
      this.imageLoaded = true
    }
    this.image.onerror = () => {
      this.imageLoaded = false
    }

    this.speed = 100 + (tier - 1) * 8
    const tierHpMultiplier = Math.pow(1.35, Math.max(0, tier - 1))
    const levelHpMultiplier = Math.pow(1.05, Math.max(0, game.level - 1))
    this.maxHp = Math.ceil(2600 * tierHpMultiplier * levelHpMultiplier)
    this.hp = this.maxHp
    this.contactDamage = 100
    this.alive = true
    this.shootTimer = 0
    this.shootInterval = Math.max(0.35, 0.8 - (tier - 1) * 0.05)
    this.actionTimer = 0

    this.bulletDamage = 60
    this.bulletCount = Math.min(9, 5 + (tier - 1))
    
    // Shield system for waves 20+
    this.hasShield = game.wave >= 20
    this.maxShield = this.hasShield ? Math.ceil(this.maxHp * (0.28 + Math.min(0.1, (tier - 1) * 0.01))) : 0
    this.shield = this.maxShield
    this.shieldRegenTimer = 0
    this.shieldRegenDelay = 3 // seconds before shield starts regenerating
    this.shieldRegenRate = 50 + (tier - 1) * 8 // HP per second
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

    // Shield regeneration logic
    if (this.hasShield && this.shield < this.maxShield) {
      this.shieldRegenTimer += dt
      if (this.shieldRegenTimer >= this.shieldRegenDelay) {
        this.shield = Math.min(this.shield + this.shieldRegenRate * dt, this.maxShield)
      }
    } else {
      this.shieldRegenTimer = 0
    }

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
    const bulletCount = this.bulletCount

    const cone = Math.PI / 3
    const step = bulletCount <= 1 ? 0 : (cone / (bulletCount - 1))
    const start = baseAngle - cone / 2

    for (let i = 0; i < bulletCount; i++) {
      const angle = start + i * step
      const vx = Math.cos(angle) * bulletSpeed
      const vy = Math.sin(angle) * bulletSpeed
      // Boss shoots enemy bullets
      this.game.spawnEnemyBullet(ex, ey, vx, vy, { damage: this.bulletDamage })
    }
  }

  draw(ctx) {
    ctx.save()
    
    // Draw shield effect if active
    if (this.hasShield && this.shield > 0) {
      const cx = this.x + this.w / 2
      const cy = this.y + this.h / 2
      const shieldRadius = (this.w / 2) + 15
      
      // Shield glow effect
      const gradient = ctx.createRadialGradient(cx, cy, shieldRadius - 10, cx, cy, shieldRadius + 5)
      const shieldOpacity = (this.shield / this.maxShield) * 0.6
      gradient.addColorStop(0, `rgba(0, 255, 255, 0)`)
      gradient.addColorStop(0.7, `rgba(0, 255, 255, ${shieldOpacity * 0.3})`)
      gradient.addColorStop(1, `rgba(0, 255, 255, ${shieldOpacity})`)
      
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(cx, cy, shieldRadius + 5, 0, Math.PI * 2)
      ctx.fill()
      
      // Shield border
      ctx.strokeStyle = `rgba(0, 255, 255, ${shieldOpacity})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cx, cy, shieldRadius, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Usar imagen PNG si está cargada, sino dibujo actual
    if (this.imageLoaded) {
      ctx.drawImage(this.image, this.x, this.y, this.w, this.h)
    } else {
      // Draw boss body (dibujo original)
      const cx = this.x + this.w / 2
      const cy = this.y + this.h / 2
      
      // Main body with gradient
      const bodyGradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.w / 2)
      bodyGradient.addColorStop(0, '#FF6666')
      bodyGradient.addColorStop(1, '#CC3333')
      
      ctx.fillStyle = bodyGradient
      ctx.beginPath()
      ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
      ctx.fill()
      
      // Inner detail
      ctx.fillStyle = '#AA2222'
      ctx.beginPath()
      ctx.arc(cx, cy, this.w / 3, 0, Math.PI * 2)
      ctx.fill()
      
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
    }

    // HP bar
    const hpPct = Math.max(0, this.hp / this.maxHp)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(this.x - 10, this.y - 20, this.w + 20, 8)
    ctx.fillStyle = '#FF6666'
    ctx.fillRect(this.x - 10, this.y - 20, (this.w + 20) * hpPct, 8)

    // Shield bar (if has shield)
    if (this.hasShield) {
      const shieldPct = this.shield / this.maxShield
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(this.x - 10, this.y - 30, this.w + 20, 6)
      ctx.fillStyle = '#00FFFF'
      ctx.fillRect(this.x - 10, this.y - 30, (this.w + 20) * shieldPct, 6)
    }

    // Boss label
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2
    ctx.fillStyle = '#FFF'
    ctx.font = 'bold 12px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`CARLITOS TRUM x${this.appearance}`, cx, this.y - 25)

    ctx.restore()
  }

  takeDamage(d) {
    // Reset shield regeneration when taking damage
    this.shieldRegenTimer = 0
    
    // Apply damage to shield first if available
    if (this.hasShield && this.shield > 0) {
      const shieldDamage = Math.min(d, this.shield)
      this.shield -= shieldDamage
      const remainingDamage = d - shieldDamage
      
      if (remainingDamage > 0) {
        this.hp -= remainingDamage
      }
    } else {
      this.hp -= d
    }
    
    if (this.hp <= 0) {
      this.alive = false
      this.player?.addScore(5000 * this.appearance) // Bonus score for defeating boss
      this.game.particles.spawnExplosion(this.x + this.w / 2, this.y + this.h / 2, {count:50})
    }
  }
}
