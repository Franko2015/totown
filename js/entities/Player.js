import { TAU, rand, angleDiff, circle } from '../engine/util.js'

const SAVE_KEYS = ['maxHp', 'speed', 'damage', 'fireCd', 'bulletSpeed', 'bulletLife', 'projectiles', 'pierce', 'bounce', 'crit',
  'magnet', 'regen', 'lifesteal', 'explosive', 'orbitals', 'dashCd', 'dashDamage', 'empGain', 'empRadius']

export const PALETTES = [
  { name: 'TIBOCS', hull: '#18c7a8', edge: '#c9fff4', aura: '79,240,208', bullet: '#5ff7ff', ui: '#4ff0d0' },
  { name: 'JUGADOR 2', hull: '#ff8f3a', edge: '#ffe3c2', aura: '255,159,67', bullet: '#ffc46b', ui: '#ffa45c' },
]

export default class Player {
  constructor(game, x, y, opts = {}) {
    this.game = game
    this.kind = 'player'
    this.slot = opts.slot || 0
    this.ctrl = opts.ctrl
    this.pal = PALETTES[this.slot] || PALETTES[0]
    this.downed = false
    this.reviveT = 0
    this.x = x
    this.y = y
    this.vx = 0
    this.vy = 0
    this.r = 15

    this.maxHp = 100
    this.hp = 100
    this.speed = 290

    this.damage = 18
    this.fireCd = 0.16
    this.fireT = 0
    this.bulletSpeed = 980
    this.bulletLife = 0.7
    this.projectiles = 1
    this.pierce = 0
    this.bounce = 0
    this.crit = 0.05
    this.magnet = 120
    this.regen = 0
    this.lifesteal = 0
    this.explosive = 0
    this.orbitals = 0

    this.dashCd = 1.0
    this.dashT = 0
    this.dashTime = 0
    this.dashDur = 0.18
    this.dashSpeed = 1000
    this.dashDamage = 0
    this.dashHits = new Set()
    this.dx = 1
    this.dy = 0

    this.emp = 40
    this.empMax = 100
    this.empGain = 1
    this.empRadius = 330

    this.inv = 1.2
    this.flash = 0
    this.aim = -Math.PI / 2
    this.alive = true
    this.upgrades = {}
    this.orbitA = 0
    this.muzzle = 0
    this.ghosts = []
    this.thrust = 0
  }

  serialize() {
    const o = {}
    for (const k of SAVE_KEYS) o[k] = this[k]
    o.upgrades = { ...this.upgrades }
    return o
  }

  restore(o) {
    for (const k of SAVE_KEYS) if (k in o) this[k] = o[k]
    this.upgrades = { ...(o.upgrades || {}) }
    this.hp = this.maxHp
    this.emp = this.empMax
  }

  orbitalPositions() {
    const out = []
    for (let i = 0; i < this.orbitals; i++) {
      const a = this.orbitA + (i / this.orbitals) * TAU
      out.push({ x: this.x + Math.cos(a) * 62, y: this.y + Math.sin(a) * 62, r: 10 })
    }
    return out
  }

  update(dt) {
    const g = this.game
    const inp = this.ctrl
    if (!this.alive) return

    const rg = this.regen + g.diff.regen
    if (rg > 0 && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + rg * dt)

    // --- Apuntado ---
    const st = inp.aimStick()
    if (st) {
      this.aim = Math.atan2(st.y, st.x)
      if (g.settings.aimAssist) {
        const t = g.nearestTarget(this.x, this.y, 750, this.aim, 0.28)
        if (t) this.aim += angleDiff(this.aim, Math.atan2(t.y - this.y, t.x - this.x)) * 0.6
      }
    } else if (inp.mouseAim) {
      const w = g.camera.screenToWorld(g.input.mouse.x, g.input.mouse.y)
      this.aim = Math.atan2(w.y - this.y, w.x - this.x)
    } else if (g.settings.aimAssist && inp.firing()) {
      const t = g.nearestTarget(this.x, this.y, 650)
      if (t) this.aim += angleDiff(this.aim, Math.atan2(t.y - this.y, t.x - this.x)) * Math.min(1, dt * 14)
    }

    // --- Movimiento ---
    const mv = inp.moveVec()
    if (this.dashTime > 0) {
      this.dashTime -= dt
      this.vx = this.dx * this.dashSpeed
      this.vy = this.dy * this.dashSpeed
      this.ghosts.push({ x: this.x, y: this.y, a: this.aim, t: 0.22 })
    } else {
      const k = 1 - Math.exp(-dt * 16)
      this.vx += (mv.x * this.speed - this.vx) * k
      this.vy += (mv.y * this.speed - this.vy) * k
    }
    this.thrust = Math.min(1, Math.hypot(this.vx, this.vy) / this.speed)

    this.dashT -= dt
    if (inp.dash()) {
      if (this.dashT <= 0) this.startDash(mv)
      else g.audio.sfx('denied')
    }

    this.x += this.vx * dt
    this.y += this.vy * dt
    g.resolveObstacles(this)
    g.clampToWorld(this)

    // --- Disparo ---
    this.fireT -= dt
    if (inp.firing() && this.fireT <= 0 && g.canFire()) {
      this.shoot()
      this.fireT = this.fireCd
    }

    if (inp.emp()) {
      if (this.emp >= this.empMax) this.useEmp()
      else g.audio.sfx('denied')
    }

    this.inv -= dt
    this.flash -= dt
    this.muzzle -= dt
    this.orbitA += dt * 2.6
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      this.ghosts[i].t -= dt
      if (this.ghosts[i].t <= 0) this.ghosts.splice(i, 1)
    }
  }

  startDash(mv) {
    const g = this.game
    let dx = mv.x, dy = mv.y
    if (Math.hypot(dx, dy) < 0.2) { dx = Math.cos(this.aim); dy = Math.sin(this.aim) }
    const m = Math.hypot(dx, dy) || 1
    this.dx = dx / m
    this.dy = dy / m
    this.dashTime = this.dashDur
    this.dashT = this.dashCd
    this.inv = Math.max(this.inv, this.dashDur + 0.12)
    this.dashHits.clear()
    g.audio.sfx('dash')
    g.particles.burst(this.x, this.y, { count: 14, color: '#7ffff0', speedMax: 220, angle: Math.atan2(-this.dy, -this.dx), spread: 1.3, spark: true })
    this.ctrl.rumble(0.15, 0.35, 90)
  }

  shoot() {
    const g = this.game
    const n = this.projectiles
    const spread = 0.13
    const base = this.aim - (spread * (n - 1)) / 2
    const mx = this.x + Math.cos(this.aim) * 20
    const my = this.y + Math.sin(this.aim) * 20
    for (let i = 0; i < n; i++) {
      const a = base + spread * i + rand(-0.025, 0.025)
      const crit = Math.random() < this.crit
      g.firePlayerBullet({
        x: mx, y: my,
        vx: Math.cos(a) * this.bulletSpeed,
        vy: Math.sin(a) * this.bulletSpeed,
        r: crit ? 6 : 4.5,
        damage: this.damage * (crit ? 2.5 : 1),
        crit,
        pierce: this.pierce,
        bounce: this.bounce,
        explosive: this.explosive,
        life: this.bulletLife,
        color: crit ? '#ffe14d' : this.pal.bullet,
      })
    }
    this.muzzle = 0.05
    g.audio.sfx('shot')
  }

  useEmp() {
    this.emp = 0
    this.game.empBlast(this.x, this.y, this.empRadius, 40 + this.damage * 4, this)
  }

  _ship(ctx, flash) {
    ctx.fillStyle = flash ? '#ffffff' : this.pal.hull
    ctx.strokeStyle = this.pal.edge
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(23, 0)
    ctx.lineTo(-8, 15)
    ctx.lineTo(-14, 13)
    ctx.lineTo(-8, 0)
    ctx.lineTo(-14, -13)
    ctx.lineTo(-8, -15)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  draw(ctx) {
    const g = this.game
    if (!this.alive) return
    // estela del impulso
    for (const gh of this.ghosts) {
      ctx.save()
      ctx.globalAlpha = (gh.t / 0.22) * 0.35
      ctx.translate(gh.x, gh.y)
      ctx.rotate(gh.a)
      this._ship(ctx, false)
      ctx.restore()
    }

    // orbitales
    if (this.orbitals > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const o of this.orbitalPositions()) {
        ctx.fillStyle = 'rgba(122,215,255,0.25)'
        circle(ctx, o.x, o.y, o.r * 1.8); ctx.fill()
        ctx.fillStyle = '#7ad7ff'
        circle(ctx, o.x, o.y, o.r); ctx.fill()
        ctx.fillStyle = '#fff'
        circle(ctx, o.x, o.y, o.r * 0.45); ctx.fill()
      }
      ctx.restore()
    }

    const blink = this.inv > 0 && this.dashTime <= 0 && Math.floor(this.inv * 18) % 2 === 0
    ctx.save()
    ctx.translate(this.x, this.y)

    // sombra
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.beginPath(); ctx.ellipse(4, 10, 16, 8, 0, 0, TAU); ctx.fill()

    // aura
    ctx.globalCompositeOperation = 'lighter'
    const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 34)
    aura.addColorStop(0, `rgba(${this.pal.aura},0.35)`)
    aura.addColorStop(1, `rgba(${this.pal.aura},0)`)
    ctx.fillStyle = aura
    circle(ctx, 0, 0, 34); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'

    if (blink) ctx.globalAlpha = 0.35
    ctx.rotate(this.aim)

    // propulsor
    if (this.thrust > 0.05) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const fl = 10 + this.thrust * 14 + Math.random() * 6
      ctx.fillStyle = 'rgba(255,170,80,0.8)'
      ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-10 - fl, 0); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,200,0.9)'
      ctx.beginPath(); ctx.moveTo(-10, -2.5); ctx.lineTo(-10 - fl * 0.5, 0); ctx.lineTo(-10, 2.5); ctx.closePath(); ctx.fill()
      ctx.restore()
    }

    this._ship(ctx, this.flash > 0)
    // cabina
    ctx.fillStyle = '#062a33'
    ctx.beginPath(); ctx.ellipse(3, 0, 7, 4.5, 0, 0, TAU); ctx.fill()
    ctx.fillStyle = 'rgba(160,255,240,0.8)'
    ctx.beginPath(); ctx.ellipse(5, -1.2, 3, 1.5, 0, 0, TAU); ctx.fill()
    // luces de alas
    ctx.fillStyle = Math.sin(g.time * 10) > 0 ? '#ff4fd8' : '#4ff0d0'
    circle(ctx, -12, 13, 2); ctx.fill()
    circle(ctx, -12, -13, 2); ctx.fill()

    // fogonazo
    if (this.muzzle > 0) {
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = 'rgba(160,255,255,0.9)'
      circle(ctx, 25, 0, 7); ctx.fill()
    }
    ctx.restore()
  }
}
