import { TAU, rand, circle, poly, roundRect } from '../engine/util.js'

const DEFS = {
  generator: { r: 38, hp: 520, color: '#00e5c0' },
  turret: { r: 34, hp: 640, color: '#ff4d4d' },
  pod: { r: 22, hp: 450, color: '#00e5c0' },
  drill: { r: 40, hp: 560, color: '#ffcc00' },
  cage: { r: 30, hp: 220, color: '#ffd166' },
  antenna: { r: 30, hp: 520, color: '#5aa9ff' },
}

export default class Structure {
  constructor(game, type, x, y, opts = {}) {
    const D = DEFS[type]
    this.game = game
    this.kind = 'structure'
    this.type = type
    this.x = x
    this.y = y
    this.r = D.r
    this.color = D.color
    this.maxHp = Math.ceil(D.hp * game.diff.enemyHp * (game.hpScale || 1) * (opts.hpMult || 1))
    this.hp = this.maxHp
    this.objective = opts.objective ?? type !== 'pod'
    this.owner = opts.owner || null
    this.solid = type !== 'pod'
    this.alive = true
    this.t = rand(0, 10)
    this.flash = 0
    this.fireT = rand(1, 2.5)
    this.spawnT = rand(3, 5)
    this.volley = 0
    this.aim = 0
  }

  get active() { return true }

  hit(d) {
    this.hp -= d
    this.flash = 0.08
  }

  update(dt) {
    const g = this.game
    const p = g.targetPlayer(this.x, this.y)
    this.t += dt
    if (this.flash > 0) this.flash -= dt
    const dx = p.x - this.x, dy = p.y - this.y
    const d = Math.hypot(dx, dy)
    this.aim = Math.atan2(dy, dx)

    if (this.type === 'antenna') {
      if (p.alive && d < 900) {
        this.fireT -= dt * g.diff.fireRate
        if (this.fireT <= 0) {
          this.fireT = 3.2
          for (let i = 0; i < 12; i++) g.fireEnemyBullet(this.x, this.y, this.t * 0.7 + (i / 12) * TAU, 190, { damage: 11, color: '#8fc8ff', r: 6 })
          g.audio.sfx('enemyShot')
        }
      }
    } else if (this.type === 'cage') {
      // las jaulas no atacan
    } else if (this.type === 'generator' || this.type === 'drill') {
      this.spawnT -= dt * g.diff.spawn
      if (this.spawnT <= 0) {
        this.spawnT = 7
        if (g.enemies.length < 30) {
          const a = rand(0, TAU)
          g.spawnEnemy(Math.random() < 0.5 ? 'grunt' : 'runner', this.x + Math.cos(a) * (this.r + 30), this.y + Math.sin(a) * (this.r + 30))
        }
      }
    } else if (this.type === 'turret') {
      if (d < 800 && p.alive) {
        this.fireT -= dt * g.diff.fireRate
        if (this.fireT <= 0) {
          this.volley++
          if (this.volley % 3 === 0) {
            for (let i = 0; i < 14; i++) g.fireEnemyBullet(this.x, this.y, this.t + (i / 14) * TAU, 200, { damage: 12, color: '#ff8f8f', r: 7 })
            this.fireT = 2.6
          } else {
            g.fireFan(this.x, this.y, this.aim, 3, 0.3, 300, { damage: 13, color: '#ff4d4d', r: 7 })
            this.fireT = 1.5
          }
          g.audio.sfx('enemyShot')
        }
      }
    } else if (this.type === 'pod') {
      if (p.alive) {
        this.fireT -= dt * g.diff.fireRate
        if (this.fireT <= 0) {
          this.fireT = 2.4
          g.fireEnemyBullet(this.x, this.y, this.aim, 240, { damage: 11, color: '#5cffe0', r: 6 })
        }
      }
    }
  }

  draw(ctx) {
    const fl = this.flash > 0
    const t = this.t
    const r = this.r
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.beginPath(); ctx.ellipse(5, r * 0.5, r * 1.05, r * 0.55, 0, 0, TAU); ctx.fill()

    if (this.type === 'drill') {
      ctx.fillStyle = fl ? '#fff' : '#3a3420'
      roundRect(ctx, -r, -r * 0.8, r * 2, r * 1.6, 8); ctx.fill()
      ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 3; ctx.stroke()
      ctx.save()
      ctx.rotate(t * 5)
      ctx.fillStyle = '#9a9a9a'
      ctx.beginPath()
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr = i % 2 ? r * 0.45 : r * 0.62; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
      ctx.closePath(); ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#ffcc00'
      circle(ctx, 0, 0, r * 0.2); ctx.fill()
    } else if (this.type === 'cage') {
      ctx.fillStyle = 'rgba(255,209,102,0.12)'
      roundRect(ctx, -r, -r, r * 2, r * 2, 6); ctx.fill()
      ctx.fillStyle = '#c68a64'
      circle(ctx, -r * 0.3, r * 0.1, r * 0.25); ctx.fill()
      circle(ctx, r * 0.3, r * 0.15, r * 0.22); ctx.fill()
      ctx.strokeStyle = fl ? '#fff' : '#8a8a96'
      ctx.lineWidth = 4
      for (let k = -r; k <= r; k += r / 2.5) { ctx.beginPath(); ctx.moveTo(k, -r); ctx.lineTo(k, r); ctx.stroke() }
      ctx.strokeRect(-r, -r, r * 2, r * 2)
      ctx.fillStyle = '#ffd166'
      roundRect(ctx, -9, r - 10, 18, 16, 4); ctx.fill()
    } else if (this.type === 'antenna') {
      ctx.fillStyle = fl ? '#fff' : '#1d3346'
      poly(ctx, 4, r, Math.PI / 4); ctx.fill()
      ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
      ctx.strokeStyle = '#8fc8ff'; ctx.lineWidth = 3
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = ((t * 1.5 + i / 3) % 1)
        circle(ctx, 0, 0, r * 0.3 + ((t * 1.5 + i / 3) % 1) * r * 1.4); ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = '#ff4d4d'
      circle(ctx, 0, 0, r * 0.22); ctx.fill()
    } else if (this.type === 'generator') {
      ctx.fillStyle = fl ? '#fff' : '#12282b'
      poly(ctx, 8, r, Math.PI / 8); ctx.fill()
      ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
      ctx.save()
      ctx.rotate(t * 1.5)
      ctx.strokeStyle = 'rgba(0,229,192,0.7)'
      ctx.lineWidth = 4
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(0, 0, r * 0.68, (i / 3) * TAU, (i / 3) * TAU + 1.2); ctx.stroke()
      }
      ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
      const pulse = 0.6 + Math.sin(t * 6) * 0.25
      ctx.fillStyle = `rgba(0,229,192,${pulse})`
      circle(ctx, 0, 0, r * 0.38); ctx.fill()
      ctx.fillStyle = '#fff'
      circle(ctx, 0, 0, r * 0.15); ctx.fill()
    } else if (this.type === 'turret') {
      ctx.fillStyle = fl ? '#fff' : '#2a1014'
      poly(ctx, 6, r); ctx.fill()
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke()
      ctx.rotate(this.aim)
      ctx.fillStyle = '#1a1a22'
      ctx.fillRect(0, -10, r + 12, 7)
      ctx.fillRect(0, 3, r + 12, 7)
      ctx.fillStyle = fl ? '#fff' : this.color
      circle(ctx, 0, 0, r * 0.55); ctx.fill()
      ctx.fillStyle = '#ffd166'
      circle(ctx, 0, 0, r * 0.2); ctx.fill()
    } else {
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = 'rgba(0,229,192,0.25)'
      circle(ctx, 0, 0, r * 1.5); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = fl ? '#fff' : '#0e3c38'
      circle(ctx, 0, 0, r); ctx.fill()
      ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = '#5cffe0'
      circle(ctx, Math.cos(this.aim) * r * 0.35, Math.sin(this.aim) * r * 0.35, r * 0.3); ctx.fill()
    }
    ctx.restore()

    const w = r * 2.2
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(this.x - w / 2, this.y - r - 14, w, 5)
    ctx.fillStyle = this.type === 'cage' ? '#ffd166' : this.color
    ctx.fillRect(this.x - w / 2, this.y - r - 14, w * Math.max(0, this.hp / this.maxHp), 5)
  }
}
