import Entity from '../engine/Entity.js'

export default class Player extends Entity {

  getSaveData() {
    return {
      maxHp: this.maxHp,
      hp: this.hp,
      damage: this.damage,
      defense: this.defense,
      dualShotLevel: this.dualShotLevel,
      tripleShotLevel: this.tripleShotLevel,
      xp2xActive: this.xp2xActive,
      penetratingShotLevel: this.penetratingShotLevel
    }
  }

  loadSaveData(data) {
    if (!data) return

    this.maxHp = data.maxHp ?? this.maxHp
    this.hp = data.hp ?? this.hp
    this.damage = data.damage ?? this.damage
    this.defense = data.defense ?? this.defense
    this.dualShotLevel = data.dualShotLevel ?? 0
    this.tripleShotLevel = data.tripleShotLevel ?? 0
    this.xp2xActive = data.xp2xActive ?? false
    this.penetratingShotLevel = data.penetratingShotLevel ?? 0
  }

  constructor(game, x, y) {
    super(game, x, y, 36, 36)
    this.speed = 320
    this.maxHp = 100
    this.hp = this.maxHp
    this.invulnerable = false
    this._invTimer = 0
    this.shootCooldown = 0.6
    this._shootTimer = 0
    this.damage = 30
    this.defense = 0
    this.dualShotLevel = 0
    this.tripleShotLevel = 0
    this.penetratingShotLevel = 0
    this.hitFlash = 0
    // Bonifications
    this.xp2xActive = false
    this.xp2xTimer = 0

    this.strongShotCharge = 0
    this.strongShotReady = false
  }

  update(dt) {
    const input = this.game.input
    let dx = 0, dy = 0
    // movement from keyboard or left virtual stick
    if (input.stickLeft && input.stickLeft.active) {
      dx = input.stickLeft.x
      dy = input.stickLeft.y
    } else {
      if (input.isDown('w')) dy -= 1
      if (input.isDown('s')) dy += 1
      if (input.isDown('a')) dx -= 1
      if (input.isDown('d')) dx += 1
    }
    // normalize
    const len = Math.hypot(dx, dy) || 1
    this.vx = (dx / len) * this.speed
    this.vy = (dy / len) * this.speed
    this.x += this.vx * dt
    this.y += this.vy * dt

    // Clamp to world bounds (playable limits)
    const ww = this.game.worldWidth
    const wh = this.game.worldHeight
    this.x = Math.max(0, Math.min(this.x, ww - this.w))
    this.y = Math.max(0, Math.min(this.y, wh - this.h))

    if (input.mouse && input.mouse.rightDown) {
      if (!this.strongShotReady) {
        this.strongShotCharge += dt
        if (this.strongShotCharge >= 2.0) {
          this.strongShotReady = true
          this.strongShotCharge = 2.0
        }
      }
    } else {
      if (!this.strongShotReady) this.strongShotCharge = 0
    }

    // shooting
    this._shootTimer -= dt
    // determine aim either from mouse (desktop) or right stick (mobile)
    let aimWorld = null
    if (this.game.input.stickRight && this.game.input.stickRight.active) {
      // right stick aiming: map stick to screen offset then to world coords
      const rect = this.game.canvas.getBoundingClientRect()
      const sx = rect.width / 2 + this.game.input.stickRight.x * rect.width * 0.5
      const sy = rect.height / 2 + this.game.input.stickRight.y * rect.height * 0.5
      aimWorld = this.game.camera.screenToWorld(sx, sy)
      // synthesize mouse.down so firing logic treats it as pressed
      this.game.input.mouse.down = true
    } else {
      // mouse aiming: convert mouse (screen) -> world so bullets go where cursor is
      try {
        const mx = this.game.input.mouse.x
        const my = this.game.input.mouse.y
        aimWorld = this.game.camera.screenToWorld(mx, my)
      } catch (e) { aimWorld = null }
    }

    const noAttack = (this.game && this.game.postBossTimer && this.game.postBossTimer > 0)
    if (!noAttack && aimWorld && this.game.input.mouse.down && this._shootTimer <= 0) {
      const dirx = aimWorld.x - (this.x + this.w / 2)
      const diry = aimWorld.y - (this.y + this.h / 2)
      const norm = Math.hypot(dirx, diry) || 1
      const speed = 900
      const vx = (dirx / norm) * speed
      const vy = (diry / norm) * speed

      const isStrong = this.strongShotReady
      const dmg = isStrong ? (this.damage * 2) : this.damage
      const bulletSize = isStrong ? 18 : 12

      // Sistema de cañones:
      // - Sin mejoras: 1 bala al centro
      // - Doble Cañón: 2 balas (centro + ángulo según spread)
      // - Triple Cañón: 3 balas (2 del doble + 1 extra al centro)

      if (this.dualShotLevel === 0) {
        // Sin mejoras: 1 bala al centro
        this.game.spawnBullet(this.x + this.w / 2, this.y + this.h / 2, vx, vy, { 
          damage: dmg,
          penetrating: this.penetratingShotLevel >= 1,
          size: bulletSize
        })
      } else {
        // Doble Cañón activo: siempre 2 balas + spread variable según nivel
        const ang = Math.atan2(diry, dirx)
        let spread = 0.15  // Nivel 1: spread mínimo
        if (this.dualShotLevel === 2) spread = 0.10  // Nivel 2: spread mediano
        if (this.dualShotLevel === 3) spread = 0.05  // Nivel 3: spread grande

        // Primera bala (derecha del ángulo)
        const a1 = ang + spread
        this.game.spawnBullet(this.x + this.w / 2, this.y + this.h / 2, Math.cos(a1) * speed, Math.sin(a1) * speed, { 
          damage: dmg,
          penetrating: this.penetratingShotLevel >= 1,
          size: bulletSize
        })

        // Segunda bala (izquierda del ángulo)
        const a2 = ang - spread
        this.game.spawnBullet(this.x + this.w / 2, this.y + this.h / 2, Math.cos(a2) * speed, Math.sin(a2) * speed, { 
          damage: dmg,
          penetrating: this.penetratingShotLevel >= 1,
          size: bulletSize
        })

        // Triple Cañón: suma 1 bala extra al centro (total: 3 balas)
        // Solo se desbloquea si Doble Cañón está en nivel 3
        if (this.tripleShotLevel >= 1 && this.dualShotLevel >= 3) {
          this.game.spawnBullet(this.x + this.w / 2, this.y + this.h / 2, vx, vy, { 
            damage: dmg,
            penetrating: this.penetratingShotLevel >= 1,
            size: bulletSize
          })
        }
      }

      if (isStrong) {
        this.strongShotReady = false
        this.strongShotCharge = 0
      }

      this._shootTimer = this.shootCooldown
    }

    // invulnerability timer
    if (this.invulnerable) {
      this._invTimer -= dt
      if (this._invTimer <= 0) this.invulnerable = false
    }

    if (this.hitFlash > 0) this.hitFlash -= dt
  }

  draw(ctx) {
    ctx.save()
    const cx = this.x + this.w / 2
    const cy = this.y + this.h / 2
    // compute aim angle from mouse
    let ang = 0
    try {
      const mx = this.game.input.mouse.x
      const my = this.game.input.mouse.y
      const world = this.game.camera.screenToWorld(mx, my)
      ang = Math.atan2(world.y - cy, world.x - cx)
    } catch (e) { }

    const t = (this.game && this.game.time) ? this.game.time : 0
    const r = Math.max(this.w, this.h) / 2
    const flash = this.hitFlash > 0 ? Math.min(1, this.hitFlash / 0.15) : 0

    ctx.translate(cx, cy)
    ctx.rotate(ang)

    const pulse = 1 + Math.sin(t * 6) * 0.03

    // outer glow
    ctx.save()
    ctx.globalAlpha = 0.8
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.7)
    glow.addColorStop(0, `rgba(120, 255, 220, ${0.35 + flash * 0.25})`)
    glow.addColorStop(1, 'rgba(120, 255, 220, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // hull
    ctx.lineWidth = 3
    ctx.strokeStyle = this.invulnerable ? 'rgba(255, 120, 120, 0.95)' : 'rgba(220, 255, 248, 0.85)'
    ctx.fillStyle = this.invulnerable ? 'rgba(210, 80, 80, 0.95)' : 'rgba(80, 210, 190, 0.95)'
    ctx.beginPath()
    ctx.moveTo(r * 1.05, 0)
    ctx.lineTo(-r * 0.55, r * 0.72)
    ctx.lineTo(-r * 0.35, 0)
    ctx.lineTo(-r * 0.55, -r * 0.72)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // cockpit/core
    const core = ctx.createRadialGradient(-r * 0.05, 0, 0, -r * 0.05, 0, r * 0.7)
    core.addColorStop(0, `rgba(255, 255, 255, ${0.55 + flash * 0.35})`)
    core.addColorStop(1, 'rgba(0, 40, 50, 0.15)')
    ctx.fillStyle = core
    ctx.beginPath()
    ctx.arc(-r * 0.05, 0, r * 0.55 * pulse, 0, Math.PI * 2)
    ctx.fill()

    // gun barrel
    ctx.fillStyle = 'rgba(20, 20, 25, 0.95)'
    ctx.fillRect(r * 0.55, -5, r * 0.9, 10)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.fillRect(r * 0.55, -5, r * 0.9, 3)

    // thruster based on movement
    const mv = Math.hypot(this.vx, this.vy)
    const thr = Math.min(1, mv / Math.max(1, this.speed))
    if (thr > 0.05) {
      ctx.save()
      ctx.globalAlpha = 0.75
      ctx.fillStyle = `rgba(255, 200, 100, ${0.35 + thr * 0.35})`
      ctx.beginPath()
      ctx.moveTo(-r * 0.65, 0)
      ctx.lineTo(-r * (1.25 + thr * 0.4), 6)
      ctx.lineTo(-r * (1.25 + thr * 0.4), -6)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  takeDamage(amount) {
    const dmg = Math.max(0, amount - this.defense)
    this.hp -= dmg
    this.invulnerable = true
    this._invTimer = 1.0
    this.hitFlash = 0.15
    try { if (this.game && this.game.audio && this.game.audio.playPlayerHurt) this.game.audio.playPlayerHurt() } catch (e) { }
  }
}
