import { TAU, weighted, easeOutBack, circle } from '../../engine/util.js'

// Clase base de los jefes: vida por fases, máquina de estados y utilidades de ataque.
export default class Boss {
  constructor(game, x, y, cfg) {
    this.game = game
    this.kind = 'boss'
    this.id = cfg.id
    this.name = cfg.name
    this.x = x
    this.y = y
    this.vx = 0
    this.vy = 0
    this.r = cfg.r
    this.color = cfg.color
    this.maxHp = Math.ceil(cfg.hp * game.diff.enemyHp * (game.bossScale || 1))
    this.hp = this.maxHp
    this.contactDmg = cfg.contact ?? 25
    this.phases = cfg.phases ?? [0.5]
    this.phase = 1
    this.alive = true
    this.t = 0
    this.flash = 0
    this.intro = 1.4
    this.state = 'idle'
    this.stateT = 1.0
    this.stateAge = 0
    this.last = null
    this.rate = 1
    this.speedMult = 1
    this.bumped = false
    this.timers = {}
    this.solid = cfg.solid ?? true
  }

  get pct() { return Math.max(0, this.hp / this.maxHp) }
  get invulnerable() { return this.intro > 0 }
  get active() { return this.intro <= 0 }
  get player() { return this.game.targetPlayer(this.x, this.y) }

  damageMult() { return 1 }

  hit(d) {
    if (this.invulnerable) return
    this.hp -= d * this.damageMult()
    this.flash = 0.08
    while (this.phase - 1 < this.phases.length && this.hp > 0 && this.pct <= this.phases[this.phase - 1]) {
      this.phase++
      this.onPhase(this.phase)
    }
  }

  onPhase() {}
  onDeath() {}
  nextState() { this.setState('idle', 1) }
  think() {}

  update(dt) {
    this.t += dt
    if (this.flash > 0) this.flash -= dt
    if (this.intro > 0) {
      this.intro -= dt
      return
    }
    const sdt = dt * this.rate
    this.stateT -= sdt
    this.stateAge += sdt
    this.think(sdt, dt)
    if (this.stateT <= 0) this.nextState()
    this.move(dt)
  }

  move(dt) {
    this.x += this.vx * dt
    this.y += this.vy * dt
    let b = false
    if (this.solid) b = this.game.resolveObstacles(this) || b
    b = this.game.clampToWorld(this) || b
    this.bumped = b
  }

  setState(s, dur) {
    this.state = s
    this.stateT = dur
    this.stateAge = 0
    this.last = s
    this.timers = {}
  }

  choose(list) {
    const f = list.filter(([n, w]) => n !== this.last && w > 0)
    return weighted(f.length ? f : list)
  }

  // Devuelve cuántas veces se dispara un intervalo en este frame (empieza disparando).
  every(key, interval, sdt) {
    let t = (this.timers[key] ?? 0) - sdt
    let n = 0
    while (t <= 0) { n++; t += interval }
    this.timers[key] = t
    return n
  }

  once(key) {
    const k = 'once_' + key
    if (this.timers[k]) return false
    this.timers[k] = true
    return true
  }

  angleTo() { return Math.atan2(this.player.y - this.y, this.player.x - this.x) }
  distTo() { return Math.hypot(this.player.x - this.x, this.player.y - this.y) }

  steer(tx, ty, speed, dt, sharp = 5) {
    const dx = tx - this.x, dy = ty - this.y
    const d = Math.hypot(dx, dy) || 1
    const k = 1 - Math.exp(-dt * sharp)
    this.vx += ((dx / d) * speed - this.vx) * k
    this.vy += ((dy / d) * speed - this.vy) * k
  }

  brake(dt, k = 6) {
    const f = Math.exp(-dt * k)
    this.vx *= f
    this.vy *= f
  }

  // Mantiene distancia al jugador y se mueve lateralmente
  hover(want, speed, dt) {
    const d = this.distTo(), a = this.angleTo()
    const radial = d > want + 50 ? 1 : d < want - 50 ? -1 : 0
    this.strafe = this.strafe || 1
    if (Math.random() < dt * 0.3) this.strafe *= -1
    const tx = this.x + (Math.cos(a) * radial - Math.sin(a) * this.strafe * 0.9) * 100
    const ty = this.y + (Math.sin(a) * radial + Math.cos(a) * this.strafe * 0.9) * 100
    this.steer(tx, ty, speed, dt, 4)
  }

  ring(n, speed, o = {}, off = 0) {
    for (let i = 0; i < n; i++) this.game.fireEnemyBullet(this.x, this.y, off + (i / n) * TAU, speed, o)
  }

  fan(angle, n, spread, speed, o = {}) {
    this.game.fireFan(this.x, this.y, angle, n, spread, speed, o)
  }

  introScale() {
    if (this.intro <= 0) return 1
    const k = Math.max(0, 1 - this.intro / 1.4)
    return Math.max(0.05, easeOutBack(k))
  }

  drawIntroFx(ctx) {
    if (this.intro <= 0) return
    const k = 1 - this.intro / 1.4
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = this.color
    for (let i = 0; i < 3; i++) {
      const kk = (k + i * 0.33) % 1
      ctx.globalAlpha = 1 - kk
      ctx.lineWidth = 4
      circle(ctx, this.x, this.y, this.r * 3 * (1 - kk) + 10); ctx.stroke()
    }
    ctx.restore()
  }

  drawShadow(ctx, s = 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)'
    ctx.beginPath()
    ctx.ellipse(this.x + 6, this.y + this.r * 0.55, this.r * 1.05 * s, this.r * 0.55 * s, 0, 0, TAU)
    ctx.fill()
  }
}
