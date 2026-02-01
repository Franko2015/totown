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
      this.contactDamage = 10
    } else if(type==='tank'){
      this.speed = 90
      this.maxHp = Math.ceil(180 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 30
    } else {
      this.speed = 120
      this.maxHp = Math.ceil(60 * levelMultiplier)
      this.hp = this.maxHp
      this.contactDamage = 15
    }
    this.alive = true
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
    this.vx = (dx/dist)*this.speed
    this.vy = (dy/dist)*this.speed
    this.x += this.vx * dt
    this.y += this.vy * dt

    // Tank shooting
    if (this.type === 'tank') {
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
    // type-based styling
    let color = '#ffd27b'
    let radius = Math.max(this.w,this.h)/2
    if(this.type==='fast'){ color = '#ff7b7b'; radius = Math.max(this.w,this.h)/2 * 0.85 }
    if(this.type==='tank'){ color = '#7b9cff'; radius = Math.max(this.w,this.h)/2 * 1.2 }

    const cx = this.x + this.w/2
    const cy = this.y + this.h/2
    ctx.beginPath()
    ctx.fillStyle = color
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = 6
    ctx.arc(cx, cy, radius, 0, Math.PI*2)
    ctx.fill()
    ctx.shadowBlur = 0

    // add an eye or turret for tank
    if(this.type==='tank'){
      ctx.save(); ctx.translate(cx,cy); ctx.fillStyle='#223'; ctx.fillRect(-6,-10,12,6); ctx.restore()
    }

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
    if(this.hp<=0) this.alive = false
  }
}
