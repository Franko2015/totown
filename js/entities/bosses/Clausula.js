import Boss from './Boss.js'
import { TAU, rand, clamp, circle, roundRect } from '../../engine/util.js'

// Jefe: NOTARIA CLÁUSULA. Lanza muros de contratos (con un hueco: la letra pequeña),
// salta para estampar su sello y deja zonas de multa en el suelo.
export default class Clausula extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'clausula', name: 'NOTARIA CLÁUSULA', r: 46, hp: 7600, color: '#d9d9ff', contact: 22, phases: [0.6, 0.3] })
    this.tx = x
    this.ty = y
    this.spiral = 0
  }

  onPhase(n) {
    const g = this.game
    g.banner(n === 2 ? 'ANEXO II' : 'ANEXO III', n === 2 ? 'Las cláusulas se multiplican' : 'Letra cada vez más pequeña', this.color)
    this.rate = n === 2 ? 1.12 : 1.25
    g.audio.sfx('roar')
  }

  nextState() {
    const g = this.game
    switch (this.state) {
      case 'jump': this.setState('stamp', 0.5); return
    }
    const n = this.choose([['wall', 3], ['jump', 2], ['fines', 1.6], ['spiral', 1.6], ['move', 1]])
    if (n === 'jump') {
      const p = this.player
      this.tx = clamp(p.x, 80, g.world.w - 80)
      this.ty = clamp(p.y, 80, g.world.h - 80)
      this.setState('jump', 0.9)
      g.telegraph({ type: 'circle', x: this.tx, y: this.ty, r: 130, dur: 0.9 / this.rate, color: '217,217,255' })
      g.audio.sfx('telegraph')
    } else if (n === 'wall') this.setState('wall', this.phase > 1 ? 2.6 : 2.0)
    else if (n === 'fines') this.setState('fines', 1.2)
    else if (n === 'spiral') this.setState('spiral', 2.2)
    else this.setState('move', 1.2)
  }

  // muro de papeles perpendicular a la dirección del jugador, con un hueco
  wall() {
    const g = this.game
    const a = this.angleTo()
    const px = -Math.sin(a), py = Math.cos(a)
    const p = this.player
    const rel = (p.x - this.x) * px + (p.y - this.y) * py
    const gap = rel + rand(-160, 160)
    const gapW = this.phase > 2 ? 70 : 90
    for (let s = -900; s <= 900; s += 30) {
      if (Math.abs(s - gap) < gapW) continue
      g.fireEnemyBullet(this.x + px * s, this.y + py * s, a, 190, { kind: 'brick', r: 9, damage: 13, life: 8, color: '#e8e8ff' })
    }
    g.audio.sfx('enemyShot')
  }

  think(sdt, dt) {
    const g = this.game
    switch (this.state) {
      case 'idle':
      case 'move':
        this.hover(320, 140, dt)
        break
      case 'wall': {
        this.brake(dt, 5)
        const n = this.every('w', this.phase > 1 ? 0.8 : 1.0, sdt)
        for (let i = 0; i < n; i++) this.wall()
        break
      }
      case 'jump': {
        // vuela hacia el punto marcado
        const k = 1 - Math.exp(-dt * 6)
        this.x += (this.tx - this.x) * k
        this.y += (this.ty - this.y) * k
        this.vx = this.vy = 0
        break
      }
      case 'stamp':
        if (this.once('st')) {
          g.explosion(this.x, this.y, 130, { playerDmg: 24, color: '#d9d9ff' })
          this.ring(this.phase > 1 ? 20 : 14, 220, { damage: 12, color: '#bfbfff', r: 7 }, rand(0, TAU))
          g.shake(14, 0.35)
          g.floatText(this.x, this.y - 60, '¡SELLADO!', '#ff4d6d', 22)
        }
        break
      case 'fines':
        this.brake(dt, 6)
        if (this.once('f')) {
          const count = this.phase > 2 ? 5 : this.phase > 1 ? 4 : 3
          for (let i = 0; i < count; i++) {
            const p = this.player
            const x = clamp(p.x + rand(-260, 260), 60, g.world.w - 60), y = clamp(p.y + rand(-260, 260), 60, g.world.h - 60)
            g.telegraph({ type: 'circle', x, y, r: 85, dur: 0.9, color: '255,77,109' })
            g.schedule(0.9, () => g.addPool({ x, y, r: 85, dur: 4.5, dmg: 10, color: '255,77,109', label: 'MULTA' }))
          }
          g.audio.sfx('telegraph')
        }
        break
      case 'spiral': {
        this.brake(dt, 6)
        const n = this.every('sp', 0.09, sdt)
        for (let i = 0; i < n; i++) {
          this.spiral += 0.42
          const arms = this.phase > 1 ? 3 : 2
          for (let k = 0; k < arms; k++) g.fireEnemyBullet(this.x, this.y, this.spiral + (k / arms) * TAU, 200, { damage: 11, color: '#bfbfff', r: 6 })
        }
        break
      }
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale() * (this.state === 'jump' ? 1.25 : 1)
    this.drawShadow(ctx, s)
    const R = this.r
    const fl = this.flash > 0
    ctx.save()
    ctx.translate(this.x, this.y - (this.state === 'jump' ? 30 : 0))
    ctx.scale(s, s)
    // papeles orbitando
    for (let i = 0; i < 6; i++) {
      const a = this.t * 1.5 + (i / 6) * TAU
      ctx.save()
      ctx.translate(Math.cos(a) * R * 1.5, Math.sin(a) * R * 1.5)
      ctx.rotate(a)
      ctx.fillStyle = '#f4f4ff'
      ctx.fillRect(-8, -10, 16, 20)
      ctx.fillStyle = '#9090b0'
      for (let k = -6; k < 8; k += 4) ctx.fillRect(-5, k, 10, 1.5)
      ctx.restore()
    }
    // cuerpo (toga)
    ctx.fillStyle = fl ? '#fff' : '#2a2a40'
    ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(R * 0.9, R); ctx.lineTo(-R * 0.9, R); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke()
    // cabeza
    ctx.fillStyle = '#e8d5c4'
    circle(ctx, 0, -R * 0.55, R * 0.38); ctx.fill()
    ctx.fillStyle = '#3a3a50'
    ctx.beginPath(); ctx.ellipse(0, -R * 0.82, R * 0.42, R * 0.2, 0, 0, TAU); ctx.fill()
    // gafas
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2
    circle(ctx, -9, -R * 0.55, 6); ctx.stroke()
    circle(ctx, 9, -R * 0.55, 6); ctx.stroke()
    // sello
    ctx.fillStyle = '#ff4d6d'
    roundRect(ctx, R * 0.35, -R * 0.1, R * 0.45, R * 0.35, 4); ctx.fill()
    ctx.restore()
  }
}
