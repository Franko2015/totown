import { ENEMIES } from '../data/enemies.js'
import { TAU, rand, circle, poly, roundRect } from '../engine/util.js'

export default class Enemy {
  constructor(game, type, x, y, opts = {}) {
    const T = ENEMIES[type]
    this.game = game
    this.kind = 'enemy'
    this.type = type
    this.T = T
    this.x = x
    this.y = y
    this.vx = 0
    this.vy = 0
    this.r = T.r
    const scale = (game.hpScale || 1) * game.diff.enemyHp * (opts.hpMult || 1)
    this.maxHp = Math.ceil(T.hp * scale)
    this.hp = this.maxHp
    this.dmg = T.dmg
    this.speed = T.speed * rand(0.9, 1.1) * (opts.speedMult || 1)
    this.color = T.color
    this.carrier = !!opts.carrier
    this.saboteur = !!opts.saboteur
    this.owner = opts.owner || null
    this.alive = true
    this.t = rand(0, 10)
    this.fireT = rand(0.6, 1.4) * (T.fire || 2)
    this.flash = 0
    this.spawnT = opts.instant ? 0 : 0.5
    this.state = 'move'
    this.stateT = 0
    this.kx = 0
    this.ky = 0
    this.angle = 0
    this.lockAngle = 0
    this.strafe = Math.random() < 0.5 ? 1 : -1
    this.selfDestruct = false
  }

  get active() { return this.spawnT <= 0 }

  hit(d, kx = 0, ky = 0) {
    this.hp -= d
    this.flash = 0.09
    const k = this.T.knock ?? 1
    this.kx += kx * k
    this.ky += ky * k
  }

  update(dt) {
    const g = this.game
    const p = (this.saboteur && g.sabotageTarget()) || g.targetPlayer(this.x, this.y)
    this.t += dt
    if (this.flash > 0) this.flash -= dt
    if (this.spawnT > 0) { this.spawnT -= dt; return }

    const dx = p.x - this.x, dy = p.y - this.y
    const d = Math.hypot(dx, dy) || 1
    const ux = dx / d, uy = dy / d
    const toP = Math.atan2(dy, dx)
    const fr = g.diff.fireRate
    let mx = 0, my = 0
    let face = null
    const T = this.T

    switch (T.behavior) {
      case 'chase':
        mx = ux; my = uy
        break
      case 'zigzag': {
        const s = Math.sin(this.t * 7) * 0.75
        mx = ux - uy * s; my = uy + ux * s
        break
      }
      case 'orbit':
      case 'clone': {
        const want = T.range
        const radial = d > want + 40 ? 1 : d < want - 40 ? -1 : 0
        mx = ux * radial - uy * this.strafe * 0.8
        my = uy * radial + ux * this.strafe * 0.8
        if (Math.random() < dt * 0.35) this.strafe *= -1
        face = toP
        this.fireT -= dt * fr
        if (this.fireT <= 0 && d < 850 && p.alive) {
          this.fireT = T.fire
          if (T.behavior === 'clone') g.fireEnemyBullet(this.x, this.y, toP, T.bulletSpeed, { damage: T.bulletDmg, kind: 'blade', r: 7, color: '#e0b3ff' })
          else g.fireFan(this.x, this.y, toP, 3, 0.36, T.bulletSpeed, { damage: T.bulletDmg, color: this.color })
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'mortar': {
        const want = T.range
        const radial = d > want + 50 ? 1 : d < want - 50 ? -1 : 0
        mx = ux * radial - uy * this.strafe * 0.4
        my = uy * radial + ux * this.strafe * 0.4
        if (Math.random() < dt * 0.3) this.strafe *= -1
        face = toP
        this.fireT -= dt * fr
        if (this.fireT <= 0 && d < 900 && p.alive) {
          this.fireT = T.fire
          const tx = p.x + (p.vx || 0) * 0.4, ty = p.y + (p.vy || 0) * 0.4
          const delay = 1.15
          g.telegraph({ type: 'circle', x: tx, y: ty, r: 72, dur: delay, color: '224,160,80' })
          g.schedule(delay, () => g.explosion(tx, ty, 72, { playerDmg: 18, friendlyDmg: 30, color: '#e0a050' }))
          g.particles.burst(this.x, this.y, { count: 6, color: '#e0a050', speedMax: 160, lifeMax: 0.3 })
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'tank':
        mx = ux; my = uy
        face = toP
        this.fireT -= dt * fr
        if (this.fireT <= 0 && d < 900 && p.alive) {
          this.fireT = T.fire
          g.fireEnemyBullet(this.x + Math.cos(toP) * 26, this.y + Math.sin(toP) * 26, toP, T.bulletSpeed, { damage: T.bulletDmg, r: 10, kind: 'big', color: this.color })
          g.audio.sfx('enemyShot')
        }
        break
      case 'kamikaze':
        if (this.state === 'move') {
          mx = ux; my = uy
          if (d < 85) {
            this.state = 'prime'
            this.stateT = 0.65
            g.telegraph({ type: 'circle', follow: this, r: 95, dur: 0.65, color: '255,140,0' })
            g.audio.sfx('telegraph')
          }
        } else {
          this.stateT -= dt
          if (this.stateT <= 0) { this.hp = 0; this.selfDestruct = true }
        }
        break
      case 'sniper':
        if (this.state === 'move') {
          const want = T.range
          const radial = d > want + 60 ? 1 : d < want - 60 ? -1 : 0
          mx = ux * radial - uy * this.strafe * 0.5
          my = uy * radial + ux * this.strafe * 0.5
          face = toP
          this.fireT -= dt * fr
          if (this.fireT <= 0 && d < 1050 && p.alive) { this.state = 'aim'; this.stateT = 0.95 }
        } else {
          this.stateT -= dt
          if (this.stateT > 0.28) this.lockAngle = toP
          face = this.lockAngle
          if (this.stateT <= 0) {
            g.fireEnemyBullet(this.x, this.y, this.lockAngle, T.bulletSpeed, { damage: T.bulletDmg, kind: 'bolt', r: 6, color: '#ff7ad9' })
            g.audio.sfx('laser')
            this.state = 'move'
            this.fireT = T.fire
          }
        }
        break
    }

    const k = 1 - Math.exp(-dt * 6)
    this.vx += (mx * this.speed - this.vx) * k
    this.vy += (my * this.speed - this.vy) * k
    this.x += (this.vx + this.kx) * dt
    this.y += (this.vy + this.ky) * dt
    const kd = Math.exp(-dt * 8)
    this.kx *= kd
    this.ky *= kd
    if (face !== null) this.angle = face
    else if (this.vx * this.vx + this.vy * this.vy > 25) this.angle = Math.atan2(this.vy, this.vx)

    g.resolveObstacles(this)
    g.clampToWorld(this)
  }

  draw(ctx) {
    const g = this.game
    const r = this.r
    let s = 1, a = 1
    if (this.spawnT > 0) {
      const k = 1 - this.spawnT / 0.5
      s = 0.3 + 0.7 * k
      a = k
      ctx.save()
      ctx.globalAlpha = 1 - k
      ctx.strokeStyle = this.color
      ctx.lineWidth = 2
      circle(ctx, this.x, this.y, r * (3 - 2 * k)); ctx.stroke()
      ctx.restore()
    }

    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.globalAlpha = a * (this.type === 'clone' ? 0.5 + Math.sin(this.t * 9) * 0.1 : 1)

    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.beginPath(); ctx.ellipse(3, r * 0.55, r * 0.95, r * 0.45, 0, 0, TAU); ctx.fill()

    if (this.saboteur) {
      ctx.save()
      ctx.rotate(-g.time * 2)
      ctx.strokeStyle = '#ff3b5c'
      ctx.lineWidth = 3
      ctx.setLineDash([5, 5])
      circle(ctx, 0, 0, r + 7); ctx.stroke()
      ctx.restore()
    }
    if (this.carrier) {
      ctx.save()
      ctx.rotate(g.time * 2)
      ctx.strokeStyle = '#ffd166'
      ctx.lineWidth = 3
      ctx.setLineDash([7, 5])
      circle(ctx, 0, 0, r + 8); ctx.stroke()
      ctx.restore()
    }

    ctx.scale(s, s)
    ctx.rotate(this.angle)
    const fl = this.flash > 0
    const col = fl ? '#ffffff' : this.color
    const dark = 'rgba(8,8,20,0.8)'
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.fillStyle = col

    switch (this.type) {
      case 'grunt':
        poly(ctx, 6, r); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; poly(ctx, 6, r * 0.55); ctx.fill()
        ctx.fillStyle = '#fff'; circle(ctx, r * 0.35, 0, r * 0.3); ctx.fill()
        ctx.fillStyle = '#d3261f'; circle(ctx, r * 0.45, 0, r * 0.15); ctx.fill()
        break
      case 'runner':
      case 'mini':
        ctx.beginPath()
        ctx.moveTo(r * 1.35, 0); ctx.lineTo(-r, r * 0.9); ctx.lineTo(-r * 0.45, 0); ctx.lineTo(-r, -r * 0.9)
        ctx.closePath(); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; circle(ctx, r * 0.2, 0, r * 0.28); ctx.fill()
        break
      case 'tank':
        ctx.fillStyle = dark
        ctx.fillRect(-r * 0.95, -r * 1.05, r * 1.9, r * 0.38)
        ctx.fillRect(-r * 0.95, r * 0.67, r * 1.9, r * 0.38)
        ctx.fillStyle = col
        roundRect(ctx, -r * 0.85, -r * 0.75, r * 1.7, r * 1.5, 6); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; ctx.fillRect(0, -4.5, r * 1.25, 9)
        ctx.fillStyle = fl ? '#fff' : '#3d55b8'; circle(ctx, 0, 0, r * 0.45); ctx.fill(); ctx.stroke()
        break
      case 'shooter':
        ctx.fillStyle = dark
        ctx.fillRect(r * 0.2, -r * 0.55, r * 0.9, 4)
        ctx.fillRect(r * 0.2, r * 0.55 - 4, r * 0.9, 4)
        ctx.fillStyle = col
        ctx.beginPath(); ctx.moveTo(r * 1.1, 0); ctx.lineTo(0, r * 0.85); ctx.lineTo(-r * 0.9, 0); ctx.lineTo(0, -r * 0.85); ctx.closePath()
        ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; circle(ctx, 0, 0, r * 0.32); ctx.fill()
        break
      case 'kamikaze': {
        const primed = this.state === 'prime'
        ctx.fillStyle = primed ? (Math.floor(this.t * 16) % 2 ? '#ffffff' : '#ff2a2a') : col
        ctx.beginPath()
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * TAU + this.t * 3
          const rr = i % 2 ? r * 0.8 : r * 1.25
          ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr)
        }
        ctx.closePath(); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; circle(ctx, 0, 0, r * 0.45); ctx.fill()
        ctx.fillStyle = primed ? '#ff2a2a' : '#ffdd55'; circle(ctx, 0, 0, r * 0.22); ctx.fill()
        break
      }
      case 'sniper':
        ctx.fillStyle = dark; ctx.fillRect(r * 0.4, -2.5, r * 1.6, 5)
        ctx.fillStyle = col
        roundRect(ctx, -r, -r * 0.6, r * 1.7, r * 1.2, 5); ctx.fill(); ctx.stroke()
        ctx.fillStyle = '#ff4060'; circle(ctx, r * 0.3, 0, r * 0.22); ctx.fill()
        break
      case 'splitter':
        circle(ctx, -r * 0.3, 0, r * 0.8); ctx.fill(); ctx.stroke()
        circle(ctx, r * 0.35, 0, r * 0.65); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark
        circle(ctx, r * 0.5, -r * 0.22, r * 0.14); ctx.fill()
        circle(ctx, r * 0.5, r * 0.22, r * 0.14); ctx.fill()
        break
      case 'mortar':
        ctx.fillStyle = dark
        ctx.fillRect(-r * 0.2, -5, r * 1.4, 10)
        ctx.fillStyle = col
        poly(ctx, 8, r); ctx.fill(); ctx.stroke()
        ctx.fillStyle = dark; circle(ctx, 0, 0, r * 0.5); ctx.fill()
        ctx.fillStyle = '#ffe0a0'; circle(ctx, 0, 0, r * 0.2); ctx.fill()
        break
      case 'clone':
        ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.lineTo(-r * 0.2, r * 0.9); ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.2, -r * 0.9); ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#fff'; ctx.fillRect(r * 0.15, -2, r * 0.6, 4)
        break
      default:
        circle(ctx, 0, 0, r); ctx.fill()
    }
    ctx.restore()

    if (this.hp < this.maxHp && this.hp > 0 && this.spawnT <= 0) {
      const w = Math.max(24, r * 2)
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(this.x - w / 2, this.y - r - 10, w, 4)
      ctx.fillStyle = this.color
      ctx.fillRect(this.x - w / 2, this.y - r - 10, w * (this.hp / this.maxHp), 4)
    }

    if (this.type === 'sniper' && this.state === 'aim') {
      const locked = this.stateT <= 0.28
      ctx.save()
      ctx.strokeStyle = locked ? 'rgba(255,50,70,0.95)' : 'rgba(255,50,70,0.4)'
      ctx.lineWidth = locked ? 3 : 1.5
      if (!locked) ctx.setLineDash([10, 8])
      ctx.beginPath()
      ctx.moveTo(this.x, this.y)
      ctx.lineTo(this.x + Math.cos(this.lockAngle) * 1200, this.y + Math.sin(this.lockAngle) * 1200)
      ctx.stroke()
      ctx.restore()
    }
  }
}
