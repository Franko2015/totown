import Entity from '../engine/Entity.js'

export default class Enemy extends Entity{
  constructor(game, x,y, type='basic'){
    super(game,x,y,32,32)
    this.type = type
    if(type==='fast'){
      this.speed = 200; this.hp = 30; this.contactDamage = 10
    } else if(type==='tank'){
      this.speed = 90; this.hp = 180; this.contactDamage = 30
    } else {
      this.speed = 120; this.hp = 60; this.contactDamage = 15
    }
    this.alive = true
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
    const maxHp = (this.type==='tank'?180:(this.type==='fast'?30:60))
    const pct = Math.max(0,this.hp/maxHp)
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
