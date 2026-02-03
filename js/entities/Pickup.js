import Entity from '../engine/Entity.js'

export default class Pickup extends Entity {
  constructor(game, x, y, type = 'xp2x') {
    super(game, x, y, 24, 24)
    this.type = type // 'xp2x', 'heal', 'bomb'
    this.alive = true
    this.duration = 0.5 // time to float and disappear if not picked
    this.timer = 0
  }

  update(dt) {
    const player = this.game.player
    if (!player) return

    this.timer += dt

    // Move towards player
    const px = player.x + player.w / 2
    const py = player.y + player.h / 2
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2
    const dx = px - cx
    const dy = py - cy
    const dist = Math.hypot(dx, dy) || 1

    // Move at speed proportional to distance
    const speed = Math.min(dist, 400)
    this.vx = (dx / dist) * speed
    this.vy = (dy / dist) * speed

    this.x += this.vx * dt
    this.y += this.vy * dt

    // Check collision with player
    if (this._checkCollisionWithPlayer()) {
      this._applyEffect()
      this.alive = false
    }

    // Despawn if too old
    if (this.timer > this.duration + 3) {
      this.alive = false
    }
  }

  _checkCollisionWithPlayer() {
    const player = this.game.player
    if (!player) return false
    return (
      this.x < player.x + player.w &&
      this.x + this.w > player.x &&
      this.y < player.y + player.h &&
      this.y + this.h > player.y
    )
  }

  _applyEffect() {
    const player = this.game.player
    if (!player) return

    // Spawn visual effect when collected
    try{
      this.game.particles.spawnPickupEffect(player.x + player.w/2, player.y + player.h/2, this.type)
    }catch(e){}

    if (this.type === 'xp2x') {
      // X2 XP for 15 seconds
      player.xp2xActive = true
      player.xp2xTimer = 15
      try{ if(this.game.audio && this.game.audio.playPickup) this.game.audio.playPickup() }catch(e){}
    } else if (this.type === 'heal') {
      // Heal 10% of current max HP
      const healAmount = Math.floor(player.maxHp * 0.1)
      player.hp = Math.min(player.hp + healAmount, player.maxHp)
      try{ if(this.game.audio && this.game.audio.playHeal) this.game.audio.playHeal() }catch(e){}
    } else if (this.type === 'bomb') {
      // Kill all enemies
      let killCount = 0
      this.game.enemies.forEach(enemy => {
        enemy.alive = false
        killCount += 1
        // Spawn explosion
        try {
          this.game.particles.spawnExplosion(
            enemy.x + enemy.w / 2,
            enemy.y + enemy.h / 2,
            { count: 20 }
          )
        } catch (e) {}
      })
      // Add 100 XP from bomb and kills
      try{ this.game.addXp(100) }catch(e){}
      try{ this.game.kills += killCount }catch(e){}
      // Clear all enemies
      this.game.enemies = []
      try{ if(this.game.audio && this.game.audio.playBomb) this.game.audio.playBomb() }catch(e){}
    }
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2
    const alpha = Math.max(0, 1 - (this.timer - this.duration) / 3)

    ctx.globalAlpha = alpha

    if (this.type === 'xp2x') {
      // Draw X2 icon
      ctx.fillStyle = '#FFD700'
      ctx.beginPath()
      ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#000'
      ctx.font = 'bold 14px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('x2', cx, cy)
    } else if (this.type === 'heal') {
      // Draw health cross
      ctx.fillStyle = '#00FF00'
      ctx.beginPath()
      ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#000'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - 6, cy)
      ctx.lineTo(cx + 6, cy)
      ctx.moveTo(cx, cy - 6)
      ctx.lineTo(cx, cy + 6)
      ctx.stroke()
    } else if (this.type === 'bomb') {
      // Draw bomb icon
      ctx.fillStyle = '#FF4500'
      ctx.beginPath()
      ctx.arc(cx, cy, this.w / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#000'
      ctx.font = 'bold 14px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('💣', cx, cy - 1)
    }

    ctx.restore()
  }
}
