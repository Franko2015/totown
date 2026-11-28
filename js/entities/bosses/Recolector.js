import Boss from './Boss.js'
import { TAU, rand, circle } from '../../engine/util.js'

// Jefe 1: máquina de embargos. Embiste en línea recta; si choca queda aturdido.
export default class Recolector extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'recolector', name: 'EL RECOLECTOR', r: 58, hp: 6000, color: '#ff9f1c', contact: 30, phases: [0.5] })
    this.spin = 0
    this.chargeA = 0
    this.chain = 0
    this.ringN = 0
  }

  damageMult() { return this.state === 'stunned' ? 1.8 : 1 }

  onPhase() {
    const g = this.game
    g.banner('¡SOBRECARGA!', 'El Recolector se enfurece', this.color)
    this.speedMult = 1.3
    this.rate = 1.15
    g.shake(14, 0.5)
    g.audio.sfx('roar')
  }

  nextState() {
    const p2 = this.phase > 1
    switch (this.state) {
      case 'wind': this.setState('charge', 1.1); this.game.audio.sfx('dash'); return
      case 'charge':
        if (p2 && this.chain < 1) { this.chain++; this.wind(); return }
        this.chain = 0
        this.setState('move', 1.0)
        return
      case 'stunned': this.chain = 0; this.setState('move', 0.8); return
    }
    const n = this.choose([['wind', 3], ['ring', 2], ['summon', this.game.enemies.length < 8 ? 1.3 : 0], ['move', 1]])
    if (n === 'wind') this.wind()
    else if (n === 'ring') this.setState('ring', p2 ? 1.8 : 1.2)
    else if (n === 'summon') this.setState('summon', 1.1)
    else this.setState('move', 1.4)
  }

  wind() {
    this.chargeA = this.angleTo()
    const dur = 0.85
    this.setState('wind', dur)
    this.game.telegraph({ type: 'line', follow: this, angle: this.chargeA, len: 1300, width: this.r * 1.7, dur: dur / this.rate, color: '255,159,28' })
    this.game.audio.sfx('charge')
  }

  stun() {
    const g = this.game
    this.setState('stunned', 1.7)
    this.vx = this.vy = 0
    g.shake(16, 0.45)
    g.audio.sfx('explode')
    g.input.rumble(0.6, 0.4, 250)
    g.particles.burst(this.x, this.y, { count: 30, color: '#ffb347', speedMax: 420, spark: true })
    g.floatText(this.x, this.y - this.r - 24, '¡ATURDIDO!', '#fff27a', 20)
    if (this.phase > 1) this.ring(12, 180, { damage: 12, color: '#ffb347', r: 7 }, rand(0, TAU))
  }

  think(sdt, dt) {
    const g = this.game
    this.spin += dt * (this.state === 'charge' ? 16 : 3)
    switch (this.state) {
      case 'idle':
      case 'move':
        this.steer(this.player.x, this.player.y, 90 * this.speedMult, dt)
        break
      case 'wind':
        this.brake(dt, 8)
        break
      case 'charge': {
        const sp = 820 * this.speedMult
        this.vx = Math.cos(this.chargeA) * sp
        this.vy = Math.sin(this.chargeA) * sp
        if (this.every('trail', 0.03, sdt)) g.particles.burst(this.x, this.y, { count: 3, color: '#ffb347', speedMax: 120, lifeMax: 0.4 })
        if (this.bumped && this.stateAge > 0.08) this.stun()
        break
      }
      case 'stunned':
        this.brake(dt, 12)
        if (this.every('spark', 0.15, sdt)) g.particles.burst(this.x + rand(-30, 30), this.y - 30, { count: 3, color: '#fff27a', speedMax: 120 })
        break
      case 'ring': {
        this.brake(dt, 6)
        const p2 = this.phase > 1
        const n = this.every('ring', p2 ? 0.45 : 0.55, sdt)
        for (let i = 0; i < n; i++) {
          this.ringN++
          this.ring(p2 ? 22 : 16, 210, { damage: 14, color: '#ffb347', r: 7 }, this.ringN * 0.13)
          g.audio.sfx('enemyShot')
        }
        break
      }
      case 'summon':
        this.brake(dt, 6)
        if (this.once('s')) {
          const types = this.phase > 1 ? ['grunt', 'grunt', 'kamikaze', 'kamikaze'] : ['grunt', 'grunt', 'grunt']
          types.forEach((t, i) => {
            const a = (i / types.length) * TAU
            g.spawnEnemy(t, this.x + Math.cos(a) * (this.r + 50), this.y + Math.sin(a) * (this.r + 50))
          })
          g.audio.sfx('summon')
          g.particles.ring(this.x, this.y, { r1: 150, color: this.color })
        }
        break
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)

    // sierra giratoria
    ctx.save()
    ctx.rotate(this.spin)
    ctx.fillStyle = fl ? '#fff' : '#4a2f14'
    ctx.beginPath()
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU
      const rr = i % 2 ? R * 0.98 : R * 1.14
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // cuerpo con franjas de peligro
    ctx.fillStyle = fl ? '#fff' : '#ff9f1c'
    circle(ctx, 0, 0, R * 0.86); ctx.fill()
    ctx.save()
    circle(ctx, 0, 0, R * 0.86); ctx.clip()
    ctx.fillStyle = 'rgba(20,12,4,0.45)'
    for (let i = -6; i < 6; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 22, -R); ctx.lineTo(i * 22 + 11, -R); ctx.lineTo(i * 22 + 11 + R * 2, R); ctx.lineTo(i * 22 + R * 2, R)
      ctx.closePath(); ctx.fill()
    }
    ctx.restore()
    ctx.strokeStyle = '#2a1a08'
    ctx.lineWidth = 4
    circle(ctx, 0, 0, R * 0.86); ctx.stroke()

    // placa y ojo
    ctx.fillStyle = '#1e140a'
    circle(ctx, 0, 0, R * 0.5); ctx.fill()
    const a = this.angleTo()
    const angry = this.state === 'wind' || this.state === 'charge'
    if (this.state === 'stunned') {
      ctx.strokeStyle = '#fff27a'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (let i = 0; i < 20; i++) {
        const aa = i * 0.6 + this.t * 6
        const rr = i * 1.3
        ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr)
      }
      ctx.stroke()
    } else {
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = angry ? '#ff2a2a' : '#ffd166'
      circle(ctx, Math.cos(a) * R * 0.18, Math.sin(a) * R * 0.18, R * 0.22); ctx.fill()
      ctx.fillStyle = '#fff'
      circle(ctx, Math.cos(a) * R * 0.22, Math.sin(a) * R * 0.22, R * 0.08); ctx.fill()
    }
    ctx.restore()
  }
}
