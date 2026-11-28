import Boss from './Boss.js'
import { TAU, rand, circle, poly, angleDiff } from '../../engine/util.js'

// Jefe 3: IA estacionaria con cápsulas que la blindan, espirales y láseres giratorios.
export default class Hidra extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'hidra', name: 'NÚCLEO HIDRA', r: 62, hp: 7500, color: '#00e5c0', contact: 35, phases: [0.5, 0.25], solid: false })
    this.pods = []
    this.podA = 0
    this.spA = 0
    this.respawned = false
    this.wasShielded = true
    this.spawnPods()
  }

  spawnPods() {
    this.pods = []
    for (let i = 0; i < 4; i++) {
      const s = this.game.addStructure('pod', this.x, this.y, { objective: false, owner: this })
      this.pods.push(s)
    }
    this.wasShielded = true
    this.placePods()
  }

  placePods() {
    this.pods.forEach((p, i) => {
      const a = this.podA + (i / 4) * TAU
      p.x = this.x + Math.cos(a) * 165
      p.y = this.y + Math.sin(a) * 165
    })
  }

  get shielded() { return this.pods.some((p) => p.alive) }

  damageMult() {
    if (this.shielded) return 0.15
    return this.phase >= 3 ? 1.15 : 1
  }

  onPodDestroyed() {
    if (this.wasShielded && !this.shielded) {
      this.wasShielded = false
      this.game.banner('¡ESCUDO CAÍDO!', 'El núcleo está expuesto', this.color, 2)
      this.game.audio.sfx('objectiveDone')
    }
  }

  onPhase(n) {
    const g = this.game
    if (n === 2 && !this.respawned) {
      this.respawned = true
      this.pods.forEach((p) => { p.alive = false })
      this.spawnPods()
      g.banner('¡CÁPSULAS REGENERADAS!', 'Destrúyelas otra vez', this.color)
      g.audio.sfx('summon')
    }
    if (n === 3) {
      this.rate = 1.25
      g.banner('¡SOBRECARGA CRÍTICA!', 'El núcleo dispara sin control', '#ff4d6d')
      g.audio.sfx('roar')
    }
    g.shake(12, 0.4)
  }

  onDeath() {
    for (const p of this.pods) {
      if (p.alive) {
        p.alive = false
        this.game.particles.burst(p.x, p.y, { count: 20, color: this.color, speedMax: 300 })
      }
    }
  }

  nextState() {
    const g = this.game
    const s = this.choose([['spiral', 2], ['lasers', 2], ['rings', 1.6], ['summon', g.enemies.length < 6 ? 1 : 0], ['idle', 0.6]])
    this.setState(s, { spiral: 3.6, lasers: 3.9, rings: 2.2, summon: 1, idle: 1 }[s])
  }

  think(sdt, dt) {
    const g = this.game
    this.vx = this.vy = 0
    this.podA += dt * 0.6
    this.placePods()

    switch (this.state) {
      case 'spiral': {
        const n = this.every('sp', 0.075, sdt)
        const arms = this.phase > 1 ? 5 : 4
        for (let i = 0; i < n; i++) {
          this.spA += this.phase > 1 ? 0.21 : 0.17
          for (let k = 0; k < arms; k++) g.fireEnemyBullet(this.x, this.y, this.spA + (k / arms) * TAU, 185, { damage: 11, color: '#5cffe0', r: 6 })
        }
        if (n) g.audio.sfx('enemyShot')
        break
      }
      case 'lasers': {
        const count = this.phase > 1 ? 4 : 3
        if (this.once('wind')) {
          this.laserBase = rand(0, TAU)
          this.laserDir = Math.random() < 0.5 ? 1 : -1
          for (let k = 0; k < count; k++) {
            g.telegraph({ type: 'line', follow: this, angle: this.laserBase + (k / count) * TAU, len: 1500, width: 26, dur: 1.1 / this.rate, color: '0,229,192' })
          }
          g.audio.sfx('charge')
        }
        if (this.stateAge >= 1.1 && this.once('fire')) {
          for (let k = 0; k < count; k++) {
            g.laser({ owner: this, angle: this.laserBase + (k / count) * TAU, len: 1500, width: 22, dur: 2.6 / this.rate, rot: 0.5 * this.laserDir * this.rate, damage: 20, color: '0,229,192' })
          }
          g.audio.sfx('laser')
        }
        break
      }
      case 'rings': {
        const n = this.every('r', 0.65, sdt)
        for (let i = 0; i < n; i++) {
          const gap = rand(0, TAU)
          const off = rand(0, TAU)
          for (let k = 0; k < 30; k++) {
            const a = off + (k / 30) * TAU
            if (Math.abs(angleDiff(a, gap)) < 0.38) continue
            g.fireEnemyBullet(this.x, this.y, a, 170, { damage: 12, color: '#00e5c0', r: 7 })
          }
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'summon':
        if (this.once('s')) {
          const types = this.phase > 1 ? ['shooter', 'shooter', 'runner', 'runner'] : ['shooter', 'shooter']
          types.forEach((t, i) => {
            const a = (i / types.length) * TAU + 0.4
            g.spawnEnemy(t, this.x + Math.cos(a) * 240, this.y + Math.sin(a) * 240)
          })
          g.audio.sfx('summon')
        }
        break
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    const R = this.r
    const fl = this.flash > 0
    // cables hacia las cápsulas
    ctx.save()
    ctx.strokeStyle = 'rgba(0,229,192,0.35)'
    ctx.lineWidth = 5
    for (const p of this.pods) {
      if (!p.alive) continue
      ctx.beginPath()
      ctx.moveTo(this.x, this.y)
      const mx = (this.x + p.x) / 2 + Math.sin(this.t * 3 + p.x) * 14
      const my = (this.y + p.y) / 2 + Math.cos(this.t * 3 + p.y) * 14
      ctx.quadraticCurveTo(mx, my, p.x, p.y)
      ctx.stroke()
    }
    ctx.restore()

    this.drawShadow(ctx, s)
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.save()
    ctx.rotate(this.t * 0.4)
    ctx.fillStyle = fl ? '#fff' : '#0b2624'
    poly(ctx, 6, R * 1.05); ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 4; ctx.stroke()
    ctx.rotate(-this.t * 0.9)
    ctx.fillStyle = '#12403b'
    poly(ctx, 6, R * 0.72, Math.PI / 6); ctx.fill()
    ctx.strokeStyle = 'rgba(0,229,192,0.6)'; ctx.lineWidth = 2; ctx.stroke()
    ctx.restore()

    const a = this.angleTo()
    ctx.globalCompositeOperation = 'lighter'
    const crit = this.phase >= 3
    ctx.fillStyle = crit ? 'rgba(255,77,109,0.8)' : 'rgba(0,229,192,0.8)'
    circle(ctx, 0, 0, R * 0.36 + Math.sin(this.t * 7) * 2); ctx.fill()
    ctx.fillStyle = '#fff'
    circle(ctx, Math.cos(a) * R * 0.14, Math.sin(a) * R * 0.14, R * 0.14); ctx.fill()

    if (this.shielded) {
      ctx.strokeStyle = `rgba(120,255,235,${0.45 + Math.sin(this.t * 5) * 0.2})`
      ctx.lineWidth = 3
      poly(ctx, 6, R * 1.35, this.t * 0.2); ctx.stroke()
      ctx.fillStyle = 'rgba(0,229,192,0.07)'
      ctx.fill()
    }
    ctx.restore()
  }
}
