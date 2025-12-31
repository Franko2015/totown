export default class ParticleSystem{
  constructor(game){
    this.game = game
    this.particles = []
  }

  spawn(x,y,opts={}){
    const count = opts.count||6
    const color = opts.color || 'rgba(255,200,100,1)'
    for(let i=0;i<count;i++){
      const ang = Math.random()*Math.PI*2
      const speed = (opts.speedMin||60) + Math.random()*(opts.speedMax||220)
      const vx = Math.cos(ang)*speed
      const vy = Math.sin(ang)*speed
      this.particles.push({x,y,vx,vy,size:(opts.size||3)+Math.random()*3,life:(opts.life||0.6)+(Math.random()*0.6),color,age:0,fade:opts.fade!==false})
    }
  }

  spawnExplosion(x,y,opts={}){
    const c = opts.count||28
    const col = opts.color||'rgba(255,140,50,1)'
    for(let i=0;i<c;i++){
      const ang = Math.random()*Math.PI*2
      const speed = 80 + Math.random()*420
      const vx = Math.cos(ang)*speed
      const vy = Math.sin(ang)*speed
      const size = 2 + Math.random()*5
      const life = 0.6 + Math.random()*1.2
      this.particles.push({x,y,vx,vy,size,life,color:col,age:0,fade:true})
    }
  }

  update(dt){
    for(let i=this.particles.length-1;i>=0;i--){
      const p = this.particles[i]
      p.age += dt
      if(p.age >= p.life){ this.particles.splice(i,1); continue }
      // simple physics
      p.vy += 300*dt // gravity-ish
      p.x += p.vx*dt
      p.y += p.vy*dt
      // air drag
      p.vx *= (1-0.2*dt)
      p.vy *= (1-0.2*dt)
    }
  }

  draw(ctx){
    if(this.particles.length===0) return
    ctx.save()
    for(const p of this.particles){
      const t = Math.max(0, 1 - (p.age / p.life))
      ctx.globalAlpha = (p.fade ? t : 1)
      // glow
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI*2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.restore()
  }
}
