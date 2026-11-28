import { clamp } from './util.js'

export default class Camera {
  constructor() {
    this.x = 0
    this.y = 0
    this.zoom = 1
    this.viewW = 800
    this.viewH = 600
    this.worldW = 2400
    this.worldH = 1600
    this.shakeMag = 0
    this.shakeT = 0
    this.shakeDur = 1
    this.ox = 0
    this.oy = 0
    this.enabledShake = true
  }

  resize(w, h) {
    this.viewW = w
    this.viewH = h
    // Muestra ~1280x800 unidades de mundo, adaptado a la pantalla
    this.zoom = clamp(Math.min(w / 1280, h / 780), 0.55, 1.25)
  }

  get vw() { return this.viewW / this.zoom }
  get vh() { return this.viewH / this.zoom }

  center(x, y) {
    this.x = x - this.vw / 2
    this.y = y - this.vh / 2
    this._clamp()
  }

  follow(tx, ty, dt) {
    const cx = this.x + this.vw / 2
    const cy = this.y + this.vh / 2
    const k = 1 - Math.exp(-dt * 7)
    this.center(cx + (tx - cx) * k, cy + (ty - cy) * k)
  }

  _clamp() {
    const vw = this.vw, vh = this.vh, m = 60
    this.x = vw >= this.worldW + m * 2 ? (this.worldW - vw) / 2 : clamp(this.x, -m, this.worldW - vw + m)
    this.y = vh >= this.worldH + m * 2 ? (this.worldH - vh) / 2 : clamp(this.y, -m, this.worldH - vh + m)
  }

  shake(mag, dur = 0.25) {
    if (!this.enabledShake) return
    const current = this.shakeT > 0 ? this.shakeMag * (this.shakeT / this.shakeDur) : 0
    if (mag >= current) {
      this.shakeMag = mag
      this.shakeT = dur
      this.shakeDur = dur
    }
  }

  update(dt) {
    if (this.shakeT > 0) {
      this.shakeT -= dt
      const k = Math.max(0, this.shakeT / this.shakeDur)
      const m = this.shakeMag * k * k
      this.ox = (Math.random() * 2 - 1) * m
      this.oy = (Math.random() * 2 - 1) * m
    } else {
      this.ox = this.oy = 0
    }
  }

  apply(ctx, dpr) {
    const z = this.zoom * dpr
    ctx.setTransform(z, 0, 0, z, (-this.x * this.zoom + this.ox) * dpr, (-this.y * this.zoom + this.oy) * dpr)
  }

  screenToWorld(sx, sy) {
    return { x: this.x + (sx - this.ox) / this.zoom, y: this.y + (sy - this.oy) / this.zoom }
  }

  worldToScreen(wx, wy) {
    return { x: (wx - this.x) * this.zoom + this.ox, y: (wy - this.y) * this.zoom + this.oy }
  }

  inView(x, y, m = 0) {
    return x > this.x - m && x < this.x + this.vw + m && y > this.y - m && y < this.y + this.vh + m
  }
}
