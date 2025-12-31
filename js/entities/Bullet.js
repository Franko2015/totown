import Entity from '../engine/Entity.js'

export default class Bullet extends Entity{
  constructor(game,x,y,vx,vy,opts={}){
    super(game,x-6,y-6,12,12)
    this.vx = vx
    this.vy = vy
    this.life = opts.life||1.6
    this.damage = opts.damage||20
    this.speed = Math.hypot(vx,vy)
  }

  update(dt){
    this.x += this.vx * dt
    this.y += this.vy * dt
    this.life -= dt
    if(this.life<=0) this.alive = false
    // out of world
    if(this.x < -100 || this.y < -100 || this.x > this.game.worldWidth+100 || this.y > this.game.worldHeight+100) this.alive=false
  }

  draw(ctx){
    ctx.save()
    // draw circle bullet (centered)
    const cx = this.x + this.w/2
    const cy = this.y + this.h/2
    ctx.beginPath()
    ctx.fillStyle = '#ffd66b'
    ctx.shadowColor = 'rgba(255,200,100,0.6)'
    ctx.shadowBlur = 8
    ctx.arc(cx, cy, Math.max(2, this.w/2), 0, Math.PI*2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.restore()
  }
}
