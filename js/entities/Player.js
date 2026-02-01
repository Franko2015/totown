import Entity from '../engine/Entity.js'

export default class Player extends Entity{
  constructor(game, x,y){
    super(game,x,y,36,36)
    this.speed = 320
    this.maxHp = 100
    this.hp = this.maxHp
    this.invulnerable = false
    this._invTimer = 0
    this.shootCooldown = 0.18
    this._shootTimer = 0
    this.damage = 25
    this.defense = 0
    this.dualShotLevel = 0
    this.tripleShotLevel = 0
    // Bonifications
    this.xp2xActive = false
    this.xp2xTimer = 0
    // Skill points system (after level 10)
    this.skillPoints = 0
  }

  update(dt){
    const input = this.game.input
    let dx=0, dy=0
    // movement from keyboard or left virtual stick
    if(input.stickLeft && input.stickLeft.active){
      dx = input.stickLeft.x
      dy = input.stickLeft.y
    } else {
      if(input.isDown('w')) dy -= 1
      if(input.isDown('s')) dy += 1
      if(input.isDown('a')) dx -= 1
      if(input.isDown('d')) dx += 1
    }
    // normalize
    const len = Math.hypot(dx,dy) || 1
    this.vx = (dx/len)*this.speed
    this.vy = (dy/len)*this.speed
    this.x += this.vx * dt
    this.y += this.vy * dt

    // shooting
    this._shootTimer -= dt
    // determine aim either from mouse (desktop) or right stick (mobile)
    let aimWorld = null
    if(this.game.input.stickRight && this.game.input.stickRight.active){
      // right stick aiming: map stick to screen offset then to world coords
      const rect = this.game.canvas.getBoundingClientRect()
      const sx = rect.width/2 + this.game.input.stickRight.x * rect.width * 0.5
      const sy = rect.height/2 + this.game.input.stickRight.y * rect.height * 0.5
      aimWorld = this.game.camera.screenToWorld(sx, sy)
      // synthesize mouse.down so firing logic treats it as pressed
      this.game.input.mouse.down = true
    } else {
      // mouse aiming: convert mouse (screen) -> world so bullets go where cursor is
      try{
        const mx = this.game.input.mouse.x
        const my = this.game.input.mouse.y
        aimWorld = this.game.camera.screenToWorld(mx, my)
      }catch(e){ aimWorld = null }
    }

    if(aimWorld && this.game.input.mouse.down && this._shootTimer <= 0){
      const dirx = aimWorld.x - (this.x + this.w/2)
      const diry = aimWorld.y - (this.y + this.h/2)
      const norm = Math.hypot(dirx,diry) || 1
      const speed = 900
      const vx = (dirx/norm)*speed
      const vy = (diry/norm)*speed
      
      // Sistema de cañones:
      // - Sin mejoras: 1 bala al centro
      // - Doble Cañón: 2 balas (centro + ángulo según spread)
      // - Triple Cañón: 3 balas (2 del doble + 1 extra al centro)
      
      if (this.dualShotLevel === 0) {
        // Sin mejoras: 1 bala al centro
        this.game.spawnBullet(this.x+this.w/2, this.y+this.h/2, vx, vy, {damage:this.damage})
      } else {
        // Doble Cañón activo: siempre 2 balas + spread variable según nivel
        const ang = Math.atan2(diry,dirx)
        let spread = 0.05  // Nivel 1: spread mínimo
        if (this.dualShotLevel === 2) spread = 0.12  // Nivel 2: spread mediano
        if (this.dualShotLevel === 3) spread = 0.20  // Nivel 3: spread grande
        
        // Primera bala (derecha del ángulo)
        const a1 = ang + spread
        this.game.spawnBullet(this.x+this.w/2, this.y+this.h/2, Math.cos(a1)*speed, Math.sin(a1)*speed, {damage:this.damage})
        
        // Segunda bala (izquierda del ángulo)
        const a2 = ang - spread
        this.game.spawnBullet(this.x+this.w/2, this.y+this.h/2, Math.cos(a2)*speed, Math.sin(a2)*speed, {damage:this.damage})
        
        // Triple Cañón: suma 1 bala extra al centro (total: 3 balas)
        // Solo se desbloquea si Doble Cañón está en nivel 3
        if(this.tripleShotLevel >= 1 && this.dualShotLevel >= 3){
          this.game.spawnBullet(this.x+this.w/2, this.y+this.h/2, vx, vy, {damage:this.damage})
        }
      }
      
      this._shootTimer = this.shootCooldown
    }

    // invulnerability timer
    if(this.invulnerable){
      this._invTimer -= dt
      if(this._invTimer <= 0) this.invulnerable = false
    }
  }

  draw(ctx){
    ctx.save()
    const cx = this.x + this.w/2
    const cy = this.y + this.h/2
    // compute aim angle from mouse
    let ang = 0
    try{
      const mx = this.game.input.mouse.x
      const my = this.game.input.mouse.y
      const world = this.game.camera.screenToWorld(mx,my)
      ang = Math.atan2(world.y - cy, world.x - cx)
    }catch(e){}

    // body
    ctx.beginPath()
    ctx.fillStyle = this.invulnerable ? 'rgba(255,200,200,0.95)' : '#66c2a5'
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = 8
    ctx.arc(cx, cy, Math.max(this.w,this.h)/2, 0, Math.PI*2)
    ctx.fill()
    ctx.shadowBlur = 0

    // gun barrel
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(ang)
    ctx.fillStyle = '#223'
    ctx.fillRect(10, -4, 18, 8)
    ctx.restore()

    // small center highlight
    ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.arc(cx-4, cy-4, 4,0,Math.PI*2); ctx.fill()
    ctx.restore()
  }

  takeDamage(amount){
    const dmg = Math.max(0, amount - this.defense)
    this.hp -= dmg
    this.invulnerable = true
    this._invTimer = 1.0
    try{ if(this.game && this.game.audio && this.game.audio.playPlayerHurt) this.game.audio.playPlayerHurt() }catch(e){}
  }
}
