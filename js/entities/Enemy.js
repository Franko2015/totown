import Entity from '../engine/Entity.js'

export default class Enemy extends Entity{
  constructor(game, x,y, type='basic'){
    super(game,x,y,32,32)
    this.type = type
    // Base stats with level scaling (5% more HP per level)
    const levelMultiplier = Math.pow(1.05, Math.max(0, game.level - 1))
    if(type==='fast'){
      this.speed = 200
      this.maxHp = Math.ceil(30 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 20
    } else if(type==='tank'){
      this.speed = 90
      this.maxHp = Math.ceil(180 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 40
    } else if(type==='shooter'){
      this.speed = 100
      this.maxHp = Math.ceil(50 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 25
    } else {
      this.speed = 120
      this.maxHp = Math.ceil(60 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 35
    }
    this.alive = true
    this.hitFlash = 0
    this.aimAngle = 0
    // Tank shooting
    this.shootTimer = 0
    this.shootInterval = 1.5 // Tank shoots every 1.5 seconds
  }

  update(dt){
    const player = this.game.player
    if(!player) return
    const cx = player.x + player.w/2
    const cy = player.y + player.h/2
    const ex = this.x + this.w/2
    const ey = this.y + this.h/2
    const dx = cx-ex
    const dy = cy-ey
    const dist = Math.hypot(dx,dy) || 1
    this.aimAngle = Math.atan2(dy, dx)
    this.vx = (dx/dist)*this.speed
    this.vy = (dy/dist)*this.speed
    this.x += this.vx * dt
    this.y += this.vy * dt

    if (this.hitFlash > 0) this.hitFlash -= dt

    // Tank shooting
    if (this.type === 'tank' || this.type === 'shooter') {
      this.shootTimer -= dt
      if (this.shootTimer <= 0) {
        this._shoot(cx, cy, ex, ey)
        this.shootTimer = this.shootInterval
      }
    }
  }

  _shoot(px, py, ex, ey) {
    const dx = px - ex
    const dy = py - ey
    const norm = Math.hypot(dx, dy) || 1
    const bulletSpeed = 350
    const vx = (dx / norm) * bulletSpeed
    const vy = (dy / norm) * bulletSpeed
    this.game.spawnEnemyBullet(ex, ey, vx, vy, { damage: 20 })
  }

  draw(ctx){
    ctx.save()
    const cx = this.x + this.w/2
    const cy = this.y + this.h/2

    const flash = this.hitFlash > 0 ? Math.min(1, this.hitFlash / 0.12) : 0
    const a = this.aimAngle
    const r = Math.max(this.w, this.h) / 2

    const roundRect = (x, y, w, h, r) => {
      if (ctx.roundRect) {
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, r)
        return
      }
      const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
      ctx.beginPath()
      ctx.moveTo(x + rr, y)
      ctx.arcTo(x + w, y, x + w, y + h, rr)
      ctx.arcTo(x + w, y + h, x, y + h, rr)
      ctx.arcTo(x, y + h, x, y, rr)
      ctx.arcTo(x, y, x + w, y, rr)
    }

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(a)

    let fill = '#ffd27b'
    let stroke = 'rgba(255,255,255,0.35)'
    let glow = 'rgba(255,210,140,0.35)'
    let scale = 1
    if (this.type === 'fast') {
      fill = '#ff7b7b'
      glow = 'rgba(255,120,120,0.35)'
      scale = 0.9
    } else if (this.type === 'tank') {
      fill = '#7b9cff'
      glow = 'rgba(120,160,255,0.35)'
      scale = 1.25
    } else if (this.type === 'shooter') {
      fill = '#4dabf7'
      glow = 'rgba(77,171,247,0.35)'
      scale = 1.0
    }

    if (flash > 0) {
      fill = '#ffffff'
      stroke = 'rgba(255,255,255,0.85)'
      glow = 'rgba(255,255,255,0.5)'
    }

    ctx.shadowColor = glow
    ctx.shadowBlur = 10
    ctx.lineWidth = 2
    ctx.strokeStyle = stroke
    ctx.fillStyle = fill

    if (this.type === 'fast') {
      ctx.beginPath()
      ctx.moveTo(r * 1.2 * scale, 0)
      ctx.lineTo(-r * 0.9 * scale, r * 0.75 * scale)
      ctx.lineTo(-r * 0.6 * scale, 0)
      ctx.lineTo(-r * 0.9 * scale, -r * 0.75 * scale)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'
      ctx.beginPath()
      ctx.moveTo(-r * 1.2, 0)
      ctx.lineTo(-r * 1.6, 0)
      ctx.stroke()
    } else if (this.type === 'tank') {
      const s = r * 1.05 * scale
      roundRect(-s, -s, s * 2, s * 2, 6)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(20, 20, 30, 0.75)'
      roundRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1, 5)
      ctx.fill()
      ctx.fillStyle = 'rgba(15, 15, 18, 0.95)'
      ctx.fillRect(s * 0.25, -5, s * 1.0, 10)
    } else if (this.type === 'shooter') {
      // Dibujo de enemigo azul que dispara
      const s = r * 0.9 * scale
      ctx.beginPath()
      ctx.moveTo(s * 1.1, 0)
      ctx.lineTo(-s * 0.8, s * 0.6)
      ctx.lineTo(-s * 0.8, s * 0.3)
      ctx.lineTo(-s * 1.0, 0)
      ctx.lineTo(-s * 0.8, -s * 0.3)
      ctx.lineTo(-s * 0.8, -s * 0.6)
      ctx.lineTo(s * 1.1, 0)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      // Cañón
      ctx.fillStyle = 'rgba(30, 30, 40, 0.75)'
      ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4)
      ctx.fillStyle = 'rgba(15, 15, 18, 0.95)'
      ctx.fillRect(-s * 0.1, -s * 0.3, s * 0.2, s * 0.6)
    } else {
      ctx.beginPath()
      ctx.moveTo(r * 1.05, 0)
      for (let i = 1; i < 6; i++) {
        const th = (Math.PI * 2 * i) / 6
        const rr = r * (i % 2 ? 0.92 : 1.05)
        ctx.lineTo(Math.cos(th) * rr, Math.sin(th) * rr)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(30, 30, 35, 0.75)'
      ctx.beginPath()
      ctx.arc(r * 0.25, -r * 0.15, 3, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()

    // HP bar above
    const pct = Math.max(0, this.hp / this.maxHp)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(this.x, this.y-8, this.w,5)
    ctx.fillStyle = '#66c2a5'
    ctx.fillRect(this.x, this.y-8, this.w*pct,5)
    ctx.restore()
  }

  takeDamage(d){
    this.hp -= d
    this.hitFlash = 0.12
    if(this.hp<=0) this.alive = false
  }
}
