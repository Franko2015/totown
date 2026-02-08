import Entity from '../engine/Entity.js'

export default class Bullet extends Entity{
  constructor(game,x,y,vx,vy,opts={}){
    const size = Number(opts.size || 12)
    const half = size / 2
    super(game, x - half, y - half, size, size)
    this.vx = vx
    this.vy = vy
    this.life = opts.life||1.6
    this.damage = opts.damage||20
    this.speed = Math.hypot(vx,vy)
    this.penetrating = opts.penetrating||false
    this.piercedEnemies = new Set() // Para no atravesar al mismo enemigo múltiples veces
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
    const cx = this.x + this.w/2
    const cy = this.y + this.h/2
    const radius = Math.max(2, this.w/2)
    
    if (this.penetrating) {
      // Balas penetrantes: amarillo brillante con más brillo
      // Outer glow - amarillo intenso
      ctx.fillStyle = 'rgba(255, 255, 0, 0.4)'
      ctx.beginPath()
      ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2)
      ctx.fill()
      
      // Inner glow - amarillo neón
      ctx.fillStyle = 'rgba(255, 255, 100, 0.6)'
      ctx.beginPath()
      ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2)
      ctx.fill()
      
      // Main bullet - amarillo puro
      ctx.beginPath()
      ctx.fillStyle = '#FFFF00'
      ctx.shadowColor = 'rgba(255, 255, 0, 1)'
      ctx.shadowBlur = 15
      ctx.arc(cx, cy, radius, 0, Math.PI*2)
      ctx.fill()
      
      // Highlight - blanco brillante
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.beginPath()
      ctx.arc(cx - 1, cy - 1, radius * 0.5, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Balas normales: amarillo anaranjado
      // Outer glow
      ctx.fillStyle = 'rgba(255, 220, 100, 0.3)'
      ctx.beginPath()
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2)
      ctx.fill()
      
      // Inner glow
      ctx.fillStyle = 'rgba(255, 240, 150, 0.5)'
      ctx.beginPath()
      ctx.arc(cx, cy, radius + 1, 0, Math.PI * 2)
      ctx.fill()
      
      // Main bullet - bright yellow
      ctx.beginPath()
      ctx.fillStyle = '#FFFF00'
      ctx.shadowColor = 'rgba(255, 220, 100, 0.8)'
      ctx.shadowBlur = 10
      ctx.arc(cx, cy, radius, 0, Math.PI*2)
      ctx.fill()
      
      // Highlight
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
      ctx.beginPath()
      ctx.arc(cx - 1, cy - 1, radius * 0.4, 0, Math.PI * 2)
      ctx.fill()
    }
    
    ctx.restore()
  }
}
