import { TAU, clamp, rand, angleDiff, circle } from '../engine/util.js'

export default class Projectile {
  constructor(game, o) {
    this.game = game
    this.x = o.x
    this.y = o.y
    this.vx = o.vx
    this.vy = o.vy
    this.r = o.r ?? 5
    this.damage = o.damage ?? 10
    this.team = o.team
    this.life = o.life ?? 4
    this.pierce = o.pierce ?? 0
    this.bounce = o.bounce ?? 0
    this.color = o.color ?? '#fff'
    this.kind = o.kind ?? 'orb'
    this.crit = !!o.crit
    this.explosive = o.explosive ?? 0
    this.homing = o.homing ?? 0
    this.accel = o.accel ?? 0
    this.shootable = !!o.shootable
    this.split = o.split ?? null
    this.wobble = o.wobble ?? 0
    this.alive = true
    this.age = 0
    this.hit = null
    this.spin = rand(0, TAU)
    this.angle = Math.atan2(this.vy, this.vx)
  }

  update(dt) {
    const g = this.game
    this.age += dt
    const hp = this.homing ? g.targetPlayer(this.x, this.y) : null
    if (hp && hp.alive) {
      const want = Math.atan2(hp.y - this.y, hp.x - this.x)
      const cur = Math.atan2(this.vy, this.vx)
      const turn = clamp(angleDiff(cur, want), -this.homing * dt, this.homing * dt)
      const sp = Math.hypot(this.vx, this.vy)
      this.vx = Math.cos(cur + turn) * sp
      this.vy = Math.sin(cur + turn) * sp
      if (Math.random() < dt * 30) g.particles.burst(this.x, this.y, { count: 1, color: '#ff9a3c', speedMax: 40, lifeMax: 0.35, sizeMax: 3 })
    }
    if (this.accel) {
      const sp = Math.hypot(this.vx, this.vy) || 1
      const ns = Math.max(0, sp + this.accel * dt)
      this.vx *= ns / sp
      this.vy *= ns / sp
    }
    let ox = 0, oy = 0
    if (this.wobble) {
      const sp = Math.hypot(this.vx, this.vy) || 1
      const w = Math.cos(this.age * 6 + this.spin) * this.wobble * 30
      ox = (-this.vy / sp) * w
      oy = (this.vx / sp) * w
    }
    this.x += (this.vx + ox) * dt
    this.y += (this.vy + oy) * dt
    if (this.vx || this.vy) this.angle = Math.atan2(this.vy, this.vx)

    if (this.age >= this.life) {
      this.alive = false
      if (this.split) this._split()
      return
    }

    const W = g.world.w, H = g.world.h
    if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) {
      if (this.team === 'player' && this.bounce > 0) {
        this.bounce--
        if (this.x < 0 || this.x > W) { this.vx *= -1; this.x = clamp(this.x, 0, W) }
        if (this.y < 0 || this.y > H) { this.vy *= -1; this.y = clamp(this.y, 0, H) }
        this.hit = null
      } else {
        this.alive = false
      }
      return
    }

    const ob = g.obstacleAt(this.x, this.y, this.r)
    if (ob) {
      if (this.team === 'player' && this.bounce > 0) {
        this.bounce--
        const nx = this.x - ob.x, ny = this.y - ob.y
        const nm = Math.hypot(nx, ny) || 1
        const ux = nx / nm, uy = ny / nm
        const dot = this.vx * ux + this.vy * uy
        this.vx -= 2 * dot * ux
        this.vy -= 2 * dot * uy
        this.x = ob.x + ux * (ob.r + this.r + 1)
        this.y = ob.y + uy * (ob.r + this.r + 1)
        this.hit = null
      } else {
        this.alive = false
        if (this.kind !== 'spark') g.particles.burst(this.x, this.y, { count: 4, color: this.color, speedMax: 160, lifeMax: 0.3, spark: true })
      }
    }
  }

  _split() {
    const s = this.split
    const off = rand(0, TAU)
    for (let i = 0; i < s.n; i++) {
      this.game.fireEnemyBullet(this.x, this.y, off + (i / s.n) * TAU, s.speed, { damage: s.damage, color: this.color, r: 6 })
    }
    this.game.particles.ring(this.x, this.y, { r1: 50, color: this.color, life: 0.3 })
  }

  draw(ctx) {
    const c = this.color
    if (this.team === 'player') {
      const tl = 0.024
      ctx.lineCap = 'round'
      ctx.strokeStyle = c
      ctx.globalAlpha = 0.6
      ctx.lineWidth = this.r * 2.2
      ctx.beginPath(); ctx.moveTo(this.x - this.vx * tl, this.y - this.vy * tl); ctx.lineTo(this.x, this.y); ctx.stroke()
      ctx.globalAlpha = 1
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = this.r
      ctx.beginPath(); ctx.moveTo(this.x - this.vx * tl * 0.5, this.y - this.vy * tl * 0.5); ctx.lineTo(this.x, this.y); ctx.stroke()
      return
    }

    const r = this.r
    switch (this.kind) {
      case 'bolt': {
        const ca = Math.cos(this.angle), sa = Math.sin(this.angle)
        ctx.lineCap = 'round'
        ctx.strokeStyle = c
        ctx.lineWidth = r * 2.4
        ctx.beginPath(); ctx.moveTo(this.x - ca * 26, this.y - sa * 26); ctx.lineTo(this.x, this.y); ctx.stroke()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = r
        ctx.beginPath(); ctx.moveTo(this.x - ca * 18, this.y - sa * 18); ctx.lineTo(this.x, this.y); ctx.stroke()
        break
      }
      case 'blade':
        ctx.save()
        ctx.translate(this.x, this.y)
        ctx.rotate(this.age * 14)
        ctx.fillStyle = c
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU
          const rr = i % 2 ? r * 0.5 : r * 1.5
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
        }
        ctx.closePath(); ctx.fill(); ctx.stroke()
        ctx.restore()
        break
      case 'money':
        ctx.save()
        ctx.translate(this.x, this.y)
        ctx.rotate(this.age * 5 + this.spin)
        ctx.fillStyle = '#1f7a35'
        ctx.fillRect(-10, -6, 20, 12)
        ctx.fillStyle = '#8ce99a'
        ctx.fillRect(-8, -4, 16, 8)
        ctx.fillStyle = '#1f7a35'
        circle(ctx, 0, 0, 3); ctx.fill()
        ctx.restore()
        break
      case 'coin':
        ctx.fillStyle = 'rgba(0,0,0,0.5)'
        circle(ctx, this.x, this.y, r + 2); ctx.fill()
        ctx.fillStyle = '#ffd166'
        circle(ctx, this.x, this.y, r); ctx.fill()
        ctx.fillStyle = '#f59f00'
        circle(ctx, this.x, this.y, r * 0.55); ctx.fill()
        break
      case 'brick':
        ctx.save()
        ctx.translate(this.x, this.y)
        ctx.rotate(this.angle + Math.PI / 2)
        ctx.fillStyle = '#7a3418'
        ctx.fillRect(-15, -9, 30, 18)
        ctx.fillStyle = '#c8733a'
        ctx.fillRect(-13, -7, 26, 14)
        ctx.strokeStyle = '#e9b48a'
        ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -7); ctx.lineTo(0, 0); ctx.stroke()
        ctx.restore()
        break
      case 'missile':
        ctx.save()
        ctx.translate(this.x, this.y)
        ctx.rotate(this.angle)
        ctx.fillStyle = Math.random() < 0.5 ? '#ffb347' : '#ff5d2a'
        ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-20 - Math.random() * 8, 0); ctx.lineTo(-10, 4); ctx.fill()
        ctx.fillStyle = '#e8e8f0'
        ctx.fillRect(-11, -4.5, 17, 9)
        ctx.fillStyle = '#ff2a2a'
        ctx.beginPath(); ctx.moveTo(6, -4.5); ctx.lineTo(13, 0); ctx.lineTo(6, 4.5); ctx.fill()
        ctx.fillStyle = '#222'
        ctx.font = 'bold 8px sans-serif'
        ctx.fillText('%', -6, 3)
        ctx.restore()
        break
      case 'spark': {
        const k = 1 - this.age / this.life
        ctx.save()
        ctx.globalAlpha = Math.max(0, k)
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = c
        circle(ctx, this.x, this.y, r * (0.8 + Math.random() * 0.5)); ctx.fill()
        ctx.fillStyle = '#fff'
        circle(ctx, this.x, this.y, r * 0.4); ctx.fill()
        ctx.restore()
        break
      }
      default: {
        // orb / big
        ctx.fillStyle = 'rgba(0,0,0,0.55)'
        circle(ctx, this.x, this.y, r + 2.5); ctx.fill()
        ctx.fillStyle = c
        circle(ctx, this.x, this.y, r); ctx.fill()
        ctx.fillStyle = '#fff'
        circle(ctx, this.x, this.y, r * 0.45); ctx.fill()
        if (this.kind === 'big') {
          ctx.strokeStyle = c
          ctx.lineWidth = 2
          circle(ctx, this.x, this.y, r + 5 + Math.sin(this.age * 12) * 2); ctx.stroke()
        }
      }
    }
  }
}
