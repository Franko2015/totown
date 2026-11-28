import { TAU, rand } from './engine/util.js'

const MAX = 1600

export default class ParticleSystem {
  constructor() {
    this.p = []
    this.rings = []
  }

  clear() {
    this.p.length = 0
    this.rings.length = 0
  }

  burst(x, y, o = {}) {
    const n = o.count ?? 10
    const spread = o.spread ?? TAU
    const base = o.angle ?? 0
    for (let i = 0; i < n; i++) {
      if (this.p.length >= MAX) this.p.shift()
      const a = base + (Math.random() - 0.5) * spread
      const sp = rand(o.speedMin ?? 40, o.speedMax ?? 240)
      this.p.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(o.lifeMin ?? 0.25, o.lifeMax ?? 0.6),
        age: 0,
        size: rand(o.sizeMin ?? 1.5, o.sizeMax ?? 3.5),
        color: o.color ?? '#fff',
        drag: o.drag ?? 3,
        spark: o.spark ?? false,
        grav: o.gravity ?? 0,
      })
    }
  }

  ring(x, y, o = {}) {
    this.rings.push({ x, y, r0: o.r0 ?? 6, r1: o.r1 ?? 80, life: o.life ?? 0.35, age: 0, color: o.color ?? '#fff', width: o.width ?? 3 })
  }

  update(dt) {
    const arr = this.p
    let w = 0
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i]
      p.age += dt
      if (p.age >= p.life) continue
      const d = Math.exp(-p.drag * dt)
      p.vx *= d
      p.vy = p.vy * d + p.grav * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      arr[w++] = p
    }
    arr.length = w
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]
      r.age += dt
      if (r.age >= r.life) this.rings.splice(i, 1)
    }
  }

  draw(ctx, cam) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    for (const p of this.p) {
      if (cam && !cam.inView(p.x, p.y, 40)) continue
      const k = 1 - p.age / p.life
      ctx.globalAlpha = k
      if (p.spark) {
        ctx.strokeStyle = p.color
        ctx.lineWidth = p.size * 0.8
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
        ctx.stroke()
      } else {
        ctx.fillStyle = p.color
        const s = p.size * (0.4 + 0.6 * k)
        ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2)
      }
    }
    for (const r of this.rings) {
      const k = r.age / r.life
      const e = 1 - Math.pow(1 - k, 3)
      ctx.globalAlpha = 1 - k
      ctx.strokeStyle = r.color
      ctx.lineWidth = r.width * (1 - k * 0.6)
      ctx.beginPath()
      ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, TAU)
      ctx.stroke()
    }
    ctx.restore()
  }
}
