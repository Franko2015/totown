import Boss from './Boss.js'
import { TAU, rand, clamp, circle } from '../../engine/util.js'

// Jefe 4: asesina holográfica. Se teletransporta, lanza cuchillas, barre con un láser y crea ecos.
export default class Spectra extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'spectra', name: 'SPECTRA', r: 26, hp: 8000, color: '#c77dff', contact: 20, phases: [0.5] })
    this.alpha = 1
    this.blinks = 0
    this.tx = x
    this.ty = y
    this.sweepA = 0
    this.sweepDir = 1
  }

  get invulnerable() { return this.intro > 0 || this.alpha < 0.4 }
  get untargetable() { return this.alpha < 0.4 }

  onPhase() {
    const g = this.game
    g.banner('¡MODO ESPECTRAL!', 'Spectra multiplica sus ecos', this.color)
    this.rate = 1.15
    g.audio.sfx('roar')
    g.shake(10, 0.4)
  }

  onDeath() {
    for (const e of this.game.enemies) {
      if (e.type === 'clone' && e.alive) {
        e.alive = false
        this.game.particles.burst(e.x, e.y, { count: 14, color: '#c77dff', speedMax: 260 })
      }
    }
  }

  nextState() {
    const g = this.game
    switch (this.state) {
      case 'fade': {
        const a = rand(0, TAU)
        const p = this.player
        this.tx = clamp(p.x + Math.cos(a) * 230, 80, g.world.w - 80)
        this.ty = clamp(p.y + Math.sin(a) * 230, 80, g.world.h - 80)
        this.setState('telegraph', 0.45)
        g.telegraph({ type: 'circle', x: this.tx, y: this.ty, r: 60, dur: 0.45 / this.rate, color: '199,125,255' })
        g.audio.sfx('telegraph')
        return
      }
      case 'telegraph':
        this.x = this.tx
        this.y = this.ty
        this.vx = this.vy = 0
        this.setState('appear', 0.3)
        this.ring(this.phase > 1 ? 16 : 12, 300, { kind: 'blade', damage: 12, color: '#e0b3ff', r: 7 }, rand(0, TAU))
        g.particles.ring(this.x, this.y, { r1: 90, color: this.color })
        g.audio.sfx('enemyShot')
        return
      case 'appear':
        if (this.phase > 1 && this.blinks < 1) { this.blinks++; this.setState('fade', 0.3); return }
        this.blinks = 0
        break
      case 'sweepWind': {
        this.setState('sweep', 1.5)
        const count = this.phase > 1 ? 2 : 1
        for (let k = 0; k < count; k++) {
          g.laser({ owner: this, angle: this.sweepA + k * Math.PI, len: 1300, width: 16, dur: 1.5 / this.rate, rot: this.sweepDir * 1.45 * this.rate, damage: 18, color: '199,125,255' })
        }
        g.audio.sfx('laser')
        return
      }
    }

    const nClones = g.enemies.filter((e) => e.type === 'clone').length
    const s = this.choose([['stalk', 2], ['fade', 2], ['fan', 1.5], ['sweepWind', 1.6], ['clones', nClones < 2 ? 1.4 : 0]])
    if (s === 'sweepWind') {
      this.sweepDir = Math.random() < 0.5 ? 1 : -1
      this.sweepA = this.angleTo() - this.sweepDir * 1.0
      this.setState('sweepWind', 0.8)
      const count = this.phase > 1 ? 2 : 1
      for (let k = 0; k < count; k++) {
        g.telegraph({ type: 'line', follow: this, angle: this.sweepA + k * Math.PI, len: 1300, width: 16, dur: 0.8 / this.rate, color: '199,125,255' })
      }
      g.audio.sfx('charge')
      return
    }
    this.setState(s, { stalk: 2.0, fade: 0.3, fan: 1.2, clones: 0.8 }[s])
  }

  think(sdt, dt) {
    const g = this.game
    switch (this.state) {
      case 'idle':
      case 'stalk': {
        this.hover(300, 240 * this.speedMult, dt)
        const n = this.every('b', 0.32, sdt)
        for (let i = 0; i < n; i++) {
          g.fireEnemyBullet(this.x, this.y, this.angleTo(), 420, { kind: 'blade', damage: 11, color: '#e0b3ff', r: 7 })
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'fade':
      case 'telegraph':
        this.alpha = Math.max(0, this.alpha - dt * 4)
        this.brake(dt, 10)
        break
      case 'appear':
        this.alpha = Math.min(1, this.alpha + dt * 5)
        break
      case 'fan': {
        this.brake(dt, 6)
        const n = this.every('f', 0.38, sdt)
        for (let i = 0; i < n; i++) { this.fan(this.angleTo(), 7, 1.0, 360, { kind: 'blade', damage: 12, color: '#e0b3ff', r: 7 }); g.audio.sfx('enemyShot') }
        break
      }
      case 'sweepWind':
      case 'sweep':
        this.brake(dt, 10)
        break
      case 'clones':
        this.brake(dt, 6)
        if (this.once('c')) {
          const count = this.phase > 1 ? 3 : 2
          const p = this.player
          for (let i = 0; i < count; i++) {
            const a = rand(0, TAU)
            const x = clamp(p.x + Math.cos(a) * 320, 60, g.world.w - 60)
            const y = clamp(p.y + Math.sin(a) * 320, 60, g.world.h - 60)
            g.spawnEnemy('clone', x, y, { owner: this })
            g.particles.ring(x, y, { r1: 60, color: this.color })
          }
          g.audio.sfx('summon')
        }
        break
    }
    if (this.state !== 'fade' && this.state !== 'telegraph' && this.state !== 'appear') this.alpha = Math.min(1, this.alpha + dt * 5)
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.globalAlpha = Math.max(0.05, this.alpha)
    this.drawShadow(ctx, s)
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(199,125,255,0.25)'
    circle(ctx, 0, 0, R * 1.9); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    const a = this.angleTo()
    ctx.rotate(a)
    // capa
    ctx.fillStyle = '#1e0f30'
    ctx.beginPath()
    ctx.moveTo(-R * 0.2, -R * 0.9)
    ctx.quadraticCurveTo(-R * 1.8, -R * 0.4 + Math.sin(this.t * 6) * 6, -R * 1.9, 0)
    ctx.quadraticCurveTo(-R * 1.8, R * 0.4 - Math.sin(this.t * 6) * 6, -R * 0.2, R * 0.9)
    ctx.closePath()
    ctx.fill()
    // cuerpo
    ctx.fillStyle = fl ? '#fff' : '#2a1640'
    ctx.beginPath(); ctx.moveTo(R * 1.25, 0); ctx.lineTo(-R * 0.1, R * 0.95); ctx.lineTo(-R * 0.8, 0); ctx.lineTo(-R * 0.1, -R * 0.95); ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillRect(R * 0.1, -2.5, R * 0.75, 5)
    ctx.restore()
  }
}
