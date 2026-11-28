import Boss from './Boss.js'
import { TAU, rand, circle, segCircle } from '../../engine/util.js'

// Jefe 2: dos hermanas unidas por un rayo. Si una cae, la otra se enfurece.
class Twin extends Boss {
  constructor(game, x, y, cfg) {
    super(game, x, y, cfg)
    this.twin = null
    this.enraged = false
  }

  onDeath() {
    if (this.twin && this.twin.alive) this.twin.enrage()
  }

  enrage() {
    const g = this.game
    this.enraged = true
    this.rate *= 1.4
    this.speedMult *= 1.3
    g.banner(`¡${this.name} SE ENFURECE!`, 'Ha perdido a su gemela', this.color)
    g.audio.sfx('roar')
    g.shake(10, 0.4)
  }

  onPhase() {
    this.rate *= 1.12
    this.game.floatText(this.x, this.y - this.r - 20, '¡MÁS VOLTAJE!', this.color, 18)
  }
}

export class Volt extends Twin {
  constructor(game, x, y) {
    super(game, x, y, { id: 'volt', name: 'VOLT', r: 34, hp: 3600, color: '#3ad7ff', contact: 20, phases: [0.5] })
    this.linkT = 0
    this.spA = 0
  }

  get linkActive() { return this.linkT < 5 }
  get linkWarn() { return this.linkT > 7.4 }

  nextState() {
    const s = this.choose([['spiral', 2], ['burst', 2], ['orbs', 1.5], ['drift', 1]])
    this.setState(s, { spiral: 3, burst: 1.6, orbs: 1.3, drift: 1.1 }[s])
  }

  think(sdt, dt) {
    const g = this.game
    this.hover(360, (this.state === 'spiral' ? 70 : 180) * this.speedMult, dt)
    switch (this.state) {
      case 'spiral': {
        const n = this.every('sp', 0.085, sdt)
        const arms = this.phase > 1 || this.enraged ? 3 : 2
        for (let i = 0; i < n; i++) {
          this.spA += 0.27
          for (let k = 0; k < arms; k++) g.fireEnemyBullet(this.x, this.y, this.spA + (k / arms) * TAU, 200, { damage: 11, color: '#3ad7ff', r: 6 })
        }
        if (n) g.audio.sfx('enemyShot')
        break
      }
      case 'burst': {
        const n = this.every('b', 0.42, sdt)
        for (let i = 0; i < n; i++) { this.fan(this.angleTo(), 5, 0.6, 330, { damage: 12, color: '#7fe9ff', kind: 'bolt', r: 5 }); g.audio.sfx('enemyShot') }
        break
      }
      case 'orbs':
        if (this.once('o')) {
          for (let k = -1; k <= 1; k++) {
            g.fireEnemyBullet(this.x, this.y, this.angleTo() + k * 0.5, 150, { damage: 16, r: 13, kind: 'big', color: '#3ad7ff', life: 1.5, split: { n: 8, speed: 210, damage: 10 } })
          }
          g.audio.sfx('summon')
        }
        break
    }

    // Rayo entre las gemelas
    const prevWarn = this.linkWarn
    this.linkT = (this.linkT + dt) % 8.4
    if (!prevWarn && this.linkWarn) g.audio.sfx('telegraph')
    const tw = this.twin
    if (tw && tw.alive && tw.active && this.linkActive) {
      for (const p of g.players) {
        if (p.alive && segCircle(this.x, this.y, tw.x, tw.y, p.x, p.y, p.r + 5)) g.damagePlayer(14, p.x, p.y, p)
      }
    }
  }

  drawLink(ctx) {
    const tw = this.twin
    if (!tw || !tw.alive || this.intro > 0) return
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    if (this.linkActive) {
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? '#ffffff' : 'rgba(150,230,255,0.7)'
        ctx.lineWidth = pass ? 2.5 : 9
        ctx.beginPath()
        ctx.moveTo(this.x, this.y)
        const segs = 14
        for (let i = 1; i < segs; i++) {
          const k = i / segs
          ctx.lineTo(this.x + (tw.x - this.x) * k + rand(-12, 12), this.y + (tw.y - this.y) * k + rand(-12, 12))
        }
        ctx.lineTo(tw.x, tw.y)
        ctx.stroke()
      }
    } else {
      ctx.setLineDash([8, 10])
      ctx.lineWidth = this.linkWarn ? 4 : 2
      ctx.strokeStyle = this.linkWarn ? (Math.floor(this.t * 14) % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(255,225,77,0.6)') : 'rgba(120,200,255,0.18)'
      ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(tw.x, tw.y); ctx.stroke()
    }
    ctx.restore()
  }

  draw(ctx) {
    this.drawLink(ctx)
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const fl = this.flash > 0
    const R = this.r
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(58,215,255,0.25)'
    circle(ctx, 0, 0, R * 1.5 + Math.sin(this.t * 8) * 3); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    ctx.rotate(this.t * 1.2)
    ctx.fillStyle = fl ? '#fff' : '#0d2e40'
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      const rr = i % 2 ? R * 0.75 : R
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
    ctx.rotate(-this.t * 1.2)
    ctx.fillStyle = this.enraged ? '#ff4d6d' : this.color
    circle(ctx, 0, 0, R * 0.42); ctx.fill()
    ctx.fillStyle = '#fff'
    const a = this.angleTo()
    circle(ctx, Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.15, R * 0.15); ctx.fill()
    ctx.restore()
  }
}

export class Ohm extends Twin {
  constructor(game, x, y) {
    super(game, x, y, { id: 'ohm', name: 'OHM', r: 38, hp: 3800, color: '#ffe14d', contact: 30, phases: [0.5] })
    this.dashA = 0
    this.chain = 0
  }

  windDash() {
    const g = this.game
    this.dashA = this.angleTo()
    this.setState('wind', 0.6)
    g.telegraph({ type: 'line', follow: this, angle: this.dashA, len: 650, width: this.r * 1.6, dur: 0.6 / this.rate, color: '255,225,77' })
    g.audio.sfx('charge')
  }

  stomp() {
    const g = this.game
    this.ring(this.phase > 1 ? 24 : 18, 230, { damage: 12, color: '#ffe14d', r: 6 }, rand(0, TAU))
    for (const p of g.players) {
      if (p.alive && Math.hypot(p.x - this.x, p.y - this.y) < 150 + p.r) g.damagePlayer(22, this.x, this.y, p)
    }
    g.particles.ring(this.x, this.y, { r1: 160, color: '#ffe14d', width: 6, life: 0.35 })
    g.particles.burst(this.x, this.y, { count: 24, color: '#fff27a', speedMax: 380, spark: true })
    g.shake(10, 0.3)
    g.audio.sfx('explode')
  }

  nextState() {
    const g = this.game
    if (this.state === 'wind') { this.setState('dash', 0.55); g.audio.sfx('dash'); return }
    if (this.state === 'dash') {
      if (this.enraged && ++this.chain < 3) { this.windDash(); return }
      this.chain = 0
      this.setState('recover', 0.6)
      return
    }
    if (this.state === 'stompWind') { this.stomp(); this.setState('recover', 0.7); return }
    const near = this.distTo() < 260
    const s = this.choose([['wind', 3], ['stompWind', near ? 3 : 0.4], ['chase', 1.2]])
    if (s === 'wind') this.windDash()
    else if (s === 'stompWind') {
      this.setState('stompWind', 0.75)
      g.telegraph({ type: 'circle', follow: this, r: 150, dur: 0.75 / this.rate, color: '255,225,77' })
    } else this.setState('chase', 1.3)
  }

  think(sdt, dt) {
    const g = this.game
    switch (this.state) {
      case 'idle':
      case 'chase':
        this.steer(this.player.x, this.player.y, 150 * this.speedMult, dt)
        break
      case 'wind':
      case 'stompWind':
      case 'recover':
        this.brake(dt, 10)
        break
      case 'dash': {
        const sp = 900 * this.speedMult
        this.vx = Math.cos(this.dashA) * sp
        this.vy = Math.sin(this.dashA) * sp
        if (this.every('trail', 0.035, sdt)) g.fireEnemyBullet(this.x, this.y, 0, 0, { kind: 'spark', r: 10, damage: 12, life: 1.4, color: '#ffe14d' })
        if (this.bumped && this.stateAge > 0.05) { this.setState('recover', 0.5); g.shake(8, 0.2) }
        break
      }
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const fl = this.flash > 0
    const R = this.r
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = this.state === 'dash' ? 'rgba(255,225,77,0.45)' : 'rgba(255,225,77,0.2)'
    circle(ctx, 0, 0, R * 1.5); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    ctx.rotate(this.state === 'dash' ? this.dashA : this.angleTo())
    ctx.fillStyle = fl ? '#fff' : '#3d340a'
    ctx.beginPath()
    ctx.moveTo(R * 1.15, 0); ctx.lineTo(R * 0.2, R * 0.95); ctx.lineTo(-R * 0.9, R * 0.6); ctx.lineTo(-R * 0.9, -R * 0.6); ctx.lineTo(R * 0.2, -R * 0.95)
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
    ctx.fillStyle = this.enraged ? '#ff4d6d' : this.color
    ctx.beginPath()
    ctx.moveTo(R * 0.1, -R * 0.55); ctx.lineTo(-R * 0.25, R * 0.05); ctx.lineTo(R * 0.05, R * 0.05); ctx.lineTo(-R * 0.1, R * 0.55); ctx.lineTo(R * 0.4, -R * 0.1); ctx.lineTo(R * 0.12, -R * 0.1)
    ctx.closePath(); ctx.fill()
    ctx.restore()
  }
}
