import Boss from './Boss.js'
import { TAU, rand, pick, circle, roundRect } from '../../engine/util.js'
import { drawTrumFace } from '../../ui/Portraits.js'

const QUOTES = [
  '¡Tremendo!',
  'Nadie dispara mejor que yo. Nadie.',
  'Esto es muy injusto. MUY injusto.',
  '¡Estás despedido!',
  'Totown será grandiosa otra vez.',
  'Tengo los mejores drones. Los mejores.',
  '¿Sabes cuánto cuesta este traje?',
  'Mi abogado se va a enterar de esto.',
]

// Jefe final: tres fases. Lluvia de billetes, muros de ladrillos, tarifazos teledirigidos y furia total.
export default class Trum extends Boss {
  constructor(game, x, y) {
    super(game, x, y, { id: 'trum', name: 'CARLITOS TRUM', r: 68, hp: 18000, color: '#ff3b3b', contact: 35, phases: [0.66, 0.33] })
    this.quoteT = 3
    this.quote = null
    this.spA = 0
    this.chargeA = 0
    this.walk = 0
  }

  damageMult() { return this.phase >= 3 ? 1.15 : 1 }

  say(text) { this.quote = { text, t: 2.6 } }

  onPhase(n) {
    const g = this.game
    if (n === 2) {
      g.banner('¡VOY A CONSTRUIR UN MURO!', 'Fase 2 — y lo vas a pagar tú', '#ffd166')
      this.rate = 1.1
      this.say('¡Un muro precioso!')
    }
    if (n === 3) {
      g.banner('¡ESTO ES FAKE NEWS!', 'Carlitos Trum pierde los estribos', '#ff3b3b')
      this.rate = 1.25
      this.speedMult = 1.4
      this.say('¡¡NADIE me hace esto!!')
    }
    g.shake(16, 0.6)
    g.audio.sfx('roar')
    g.input.rumble(0.8, 0.6, 400)
  }

  buildWall() {
    const g = this.game
    const a = this.angleTo()
    const px = -Math.sin(a), py = Math.cos(a)
    const cx = this.x + Math.cos(a) * 90, cy = this.y + Math.sin(a) * 90
    const tp = this.player
    const rel = (tp.x - this.x) * px + (tp.y - this.y) * py
    const gap = rel + rand(-200, 200)
    for (let s = -1100; s <= 1100; s += 34) {
      if (Math.abs(s - gap) < 95) continue
      g.fireEnemyBullet(cx + px * s, cy + py * s, a, 180, { kind: 'brick', r: 11, damage: 16, life: 8, color: '#c8733a' })
    }
    g.audio.sfx('wall')
    g.shake(8, 0.3)
    g.floatText(this.x, this.y - this.r - 40, '¡MURO!', '#ffd166', 24)
  }

  nextState() {
    const g = this.game
    if (this.state === 'wind') { this.setState('charge', 0.9); g.audio.sfx('dash'); return }
    if (this.state === 'charge') { this.setState('walk', 0.8); return }
    const p = this.phase
    const list = [['walk', 1], ['money', 2], ['tri', 1.6], ['guards', g.enemies.length < 6 ? 1 : 0]]
    if (p >= 2) list.push(['wall', 2.2], ['tarifa', 1.6])
    if (p >= 3) list.push(['spiral', 1.8], ['wind', 1.6])
    const s = this.choose(list)
    if (s === 'wind') {
      this.chargeA = this.angleTo()
      this.setState('wind', 0.75)
      g.telegraph({ type: 'line', follow: this, angle: this.chargeA, len: 1200, width: this.r * 1.6, dur: 0.75 / this.rate, color: '255,59,59' })
      g.audio.sfx('charge')
      return
    }
    if (s === 'tarifa') this.say('¡TARIFAZO!')
    if (s === 'money') this.say(pick(['¡Lluvia de billetes!', 'Tengo dinero. Muchísimo dinero.']))
    this.setState(s, { walk: 1.4, money: 2.2, tri: 1.5, guards: 1, wall: 3.0, tarifa: 1.2, spiral: 3 }[s])
  }

  think(sdt, dt) {
    const g = this.game
    this.quoteT -= dt
    if (this.quote) { this.quote.t -= dt; if (this.quote.t <= 0) this.quote = null }
    if (this.quoteT <= 0) { this.quoteT = rand(7, 11); if (!this.quote) this.say(pick(QUOTES)) }

    switch (this.state) {
      case 'idle':
      case 'walk':
        this.steer(this.player.x, this.player.y, 75 * this.speedMult, dt)
        this.walk += dt * 6
        break
      case 'money': {
        this.brake(dt, 4)
        const n = this.every('m', 0.11, sdt)
        for (let i = 0; i < n; i++) {
          for (let k = 0; k < 2; k++) {
            g.fireEnemyBullet(this.x, this.y, this.angleTo() + rand(-0.75, 0.75), rand(170, 290), { kind: 'money', r: 8, damage: 10, wobble: 2.5, color: '#5cd65c', life: 6 })
          }
        }
        break
      }
      case 'tri': {
        this.brake(dt, 6)
        const n = this.every('t', 0.34, sdt)
        for (let i = 0; i < n; i++) { this.fan(this.angleTo(), this.phase > 1 ? 5 : 3, 0.4, 360, { kind: 'coin', r: 7, damage: 13, color: '#ffd166' }); g.audio.sfx('enemyShot') }
        break
      }
      case 'guards':
        this.brake(dt, 6)
        if (this.once('g')) {
          const types = this.phase >= 3 ? ['kamikaze', 'kamikaze', 'kamikaze', 'tank'] : ['tank', 'tank', 'grunt', 'grunt']
          types.forEach((t, i) => {
            const a = (i / types.length) * TAU + 0.3
            g.spawnEnemy(t, this.x + Math.cos(a) * (this.r + 60), this.y + Math.sin(a) * (this.r + 60))
          })
          this.say('¡Guardaespaldas!')
          g.audio.sfx('summon')
        }
        break
      case 'wall':
        this.brake(dt, 6)
        if (this.once('w1')) this.buildWall()
        if (this.stateAge > 1.6 && this.once('w2')) this.buildWall()
        break
      case 'tarifa':
        this.brake(dt, 6)
        if (this.once('t')) {
          const base = this.angleTo()
          for (let i = 0; i < 6; i++) {
            g.fireEnemyBullet(this.x, this.y, base + (i / 5 - 0.5) * 2.4, 230, { kind: 'missile', r: 9, damage: 16, homing: 2.0, life: 4.5, shootable: true, color: '#ff5d2a' })
          }
          g.audio.sfx('laser')
        }
        break
      case 'spiral': {
        this.brake(dt, 6)
        const n = this.every('s', 0.08, sdt)
        for (let i = 0; i < n; i++) {
          this.spA += 0.22
          for (let k = 0; k < 3; k++) g.fireEnemyBullet(this.x, this.y, this.spA + (k / 3) * TAU, 200, { kind: 'coin', r: 7, damage: 12, color: '#ffd166' })
        }
        if (n) g.audio.sfx('enemyShot')
        break
      }
      case 'wind':
        this.brake(dt, 8)
        break
      case 'charge': {
        const sp = 700 * this.speedMult
        this.vx = Math.cos(this.chargeA) * sp
        this.vy = Math.sin(this.chargeA) * sp
        this.walk += dt * 20
        if (this.bumped && this.stateAge > 0.08) {
          this.setState('walk', 1.0)
          this.vx = this.vy = 0
          g.shake(14, 0.4)
          g.audio.sfx('explode')
          this.ring(16, 200, { kind: 'coin', r: 7, damage: 12, color: '#ffd166' }, rand(0, TAU))
        }
        break
      }
    }
  }

  draw(ctx) {
    this.drawIntroFx(ctx)
    const s = this.introScale()
    this.drawShadow(ctx, s)
    const R = this.r
    const fl = this.flash > 0
    const rage = this.phase >= 3
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(s, s)

    // piernas mecánicas
    const step = Math.sin(this.walk) * 8
    ctx.fillStyle = '#14141c'
    roundRect(ctx, -R * 0.62, R * 0.35 + step, R * 0.42, R * 0.6, 8); ctx.fill()
    roundRect(ctx, R * 0.2, R * 0.35 - step, R * 0.42, R * 0.6, 8); ctx.fill()

    // aura
    if (rage) {
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = `rgba(255,59,59,${0.25 + Math.sin(this.t * 10) * 0.1})`
      circle(ctx, 0, 0, R * 1.6); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
    }

    // traje blindado
    ctx.fillStyle = fl ? '#fff' : '#1c2a4a'
    roundRect(ctx, -R, -R * 0.35, R * 2, R * 1.05, 22); ctx.fill()
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke()
    // camisa y corbata
    ctx.fillStyle = '#f4f4f8'
    ctx.beginPath(); ctx.moveTo(-R * 0.28, -R * 0.35); ctx.lineTo(0, R * 0.2); ctx.lineTo(R * 0.28, -R * 0.35); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#d62828'
    ctx.beginPath(); ctx.moveTo(-R * 0.08, -R * 0.3); ctx.lineTo(R * 0.08, -R * 0.3); ctx.lineTo(R * 0.12, R * 0.5); ctx.lineTo(0, R * 0.62); ctx.lineTo(-R * 0.12, R * 0.5); ctx.closePath(); ctx.fill()
    // hombreras doradas con cañones
    ctx.fillStyle = '#ffd166'
    circle(ctx, -R * 0.95, -R * 0.25, R * 0.32); ctx.fill()
    circle(ctx, R * 0.95, -R * 0.25, R * 0.32); ctx.fill()
    ctx.fillStyle = '#2a2a34'
    const a = this.angleTo()
    for (const sx of [-1, 1]) {
      ctx.save()
      ctx.translate(sx * R * 0.95, -R * 0.25)
      ctx.rotate(a)
      ctx.fillRect(0, -6, R * 0.55, 12)
      ctx.restore()
    }

    // cabina con la cara
    const cy = -R * 0.62
    const cr = R * 0.5
    ctx.fillStyle = '#ffd166'
    circle(ctx, 0, cy, cr + 6); ctx.fill()
    drawTrumFace(ctx, 0, cy, cr)
    if (fl) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)'
      circle(ctx, 0, cy, cr); ctx.fill()
    }
    if (rage) {
      ctx.fillStyle = 'rgba(255,40,40,0.25)'
      circle(ctx, 0, cy, cr); ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-cr * 0.6, cy - cr * 0.5); ctx.lineTo(-cr * 0.1, cy - cr * 0.05); ctx.lineTo(-cr * 0.3, cy + cr * 0.3)
      ctx.moveTo(-cr * 0.1, cy - cr * 0.05); ctx.lineTo(cr * 0.35, cy - cr * 0.2)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.beginPath(); ctx.ellipse(-cr * 0.35, cy - cr * 0.45, cr * 0.35, cr * 0.15, -0.6, 0, TAU); ctx.fill()
    ctx.restore()

    // bocadillo
    if (this.quote && this.intro <= 0) {
      ctx.save()
      ctx.font = '700 15px "Bahnschrift","Segoe UI",sans-serif'
      const w = ctx.measureText(this.quote.text).width + 22
      const bx = this.x - w / 2, by = this.y - R * 1.55 - 44
      ctx.globalAlpha = Math.min(1, this.quote.t * 3)
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, bx, by, w, 32, 10); ctx.fill()
      ctx.beginPath(); ctx.moveTo(this.x - 8, by + 31); ctx.lineTo(this.x, by + 42); ctx.lineTo(this.x + 8, by + 31); ctx.fill()
      ctx.fillStyle = '#1c2a4a'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(this.quote.text, this.x, by + 16)
      ctx.restore()
    }
  }
}
