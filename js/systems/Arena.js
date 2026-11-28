import { TAU, mulberry32, circle, poly, roundRect } from '../engine/util.js'

export const THEMES = {
  suburbios: { seed: 11, floor: '#17110e', floor2: '#2a1c12', grid: 'rgba(255,150,80,0.07)', accent: '#ff8c42', ob: '#3a2a1e', obTop: '#5c4330', style: 'crate', deco: 'rust', obstacles: 11 },
  mercado: { seed: 22, floor: '#120c1a', floor2: '#24123a', grid: 'rgba(255,80,200,0.08)', accent: '#ff4fd8', ob: '#2a1838', obTop: '#43285a', style: 'kiosk', deco: 'neon', obstacles: 12 },
  planta: { seed: 33, floor: '#0a1517', floor2: '#10272a', grid: 'rgba(0,229,192,0.08)', accent: '#00e5c0', ob: '#16302f', obTop: '#22504b', style: 'pipe', deco: 'pipes', obstacles: 9 },
  financiero: { seed: 44, floor: '#0f0f17', floor2: '#1a1a2c', grid: 'rgba(255,215,100,0.07)', accent: '#ffd166', ob: '#232338', obTop: '#3a3a5a', style: 'pillar', deco: 'marble', obstacles: 12 },
  torre: { seed: 55, floor: '#160b0d', floor2: '#2a1016', grid: 'rgba(255,70,70,0.08)', accent: '#ff4d4d', ob: '#3a2a10', obTop: '#a8862e', style: 'gold', deco: 'carpet', obstacles: 8 },
  arena: { seed: 66, floor: '#090e1a', floor2: '#101a30', grid: 'rgba(79,195,247,0.08)', accent: '#4fc3f7', ob: '#1a2440', obTop: '#2c3c66', style: 'pillar', deco: 'hex', obstacles: 10 },
  obras: { seed: 77, floor: '#15130b', floor2: '#2b2510', grid: 'rgba(255,204,0,0.07)', accent: '#ffcc00', ob: '#3a3420', obTop: '#ffcc00', style: 'beam', deco: 'site', obstacles: 10 },
  barrio: { seed: 88, floor: '#170d12', floor2: '#2c1420', grid: 'rgba(255,120,160,0.07)', accent: '#ff7aa8', ob: '#3a2030', obTop: '#ff9f6b', style: 'house', deco: 'roofs', obstacles: 13 },
  puerto: { seed: 99, floor: '#08121a', floor2: '#0d2433', grid: 'rgba(90,169,255,0.08)', accent: '#5aa9ff', ob: '#1d3346', obTop: '#e0573a', style: 'container', deco: 'docks', obstacles: 11 },
  metro: { seed: 111, floor: '#100f0f', floor2: '#221c1a', grid: 'rgba(255,106,61,0.07)', accent: '#ff6a3d', ob: '#2c2624', obTop: '#c9b8a6', style: 'pillar', deco: 'rails', obstacles: 9 },
  datos: { seed: 122, floor: '#050b10', floor2: '#0a1a24', grid: 'rgba(125,249,255,0.09)', accent: '#7df9ff', ob: '#0f2230', obTop: '#7df9ff', style: 'server', deco: 'circuit', obstacles: 12 },
}

export function buildArena(game, themeName, reserved = [], seedOverride = null) {
  const theme = THEMES[themeName] || THEMES.arena
  const W = game.world.w, H = game.world.h
  const rng = mulberry32((seedOverride ?? theme.seed) * 7919 + 13)
  const R = (a, b) => a + rng() * (b - a)

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')

  x.fillStyle = theme.floor
  x.fillRect(0, 0, W, H)

  // manchas de color
  for (let i = 0; i < 45; i++) {
    const px = R(0, W), py = R(0, H), pr = R(80, 320)
    const gr = x.createRadialGradient(px, py, 0, px, py, pr)
    gr.addColorStop(0, theme.floor2)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    x.globalAlpha = R(0.3, 0.7)
    x.fillStyle = gr
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2)
  }
  x.globalAlpha = 1

  // decoración temática
  switch (theme.deco) {
    case 'rust':
      x.strokeStyle = 'rgba(0,0,0,0.35)'
      for (let i = 0; i < 70; i++) {
        x.lineWidth = R(1, 3)
        x.beginPath()
        let px = R(0, W), py = R(0, H)
        x.moveTo(px, py)
        for (let k = 0; k < 5; k++) { px += R(-40, 40); py += R(-40, 40); x.lineTo(px, py) }
        x.stroke()
      }
      x.fillStyle = 'rgba(255,140,66,0.06)'
      for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(R(0, W), R(0, H), R(20, 70), R(10, 30), R(0, TAU), 0, TAU); x.fill() }
      // calle
      x.fillStyle = 'rgba(0,0,0,0.25)'
      x.fillRect(0, H / 2 - 90, W, 180)
      x.fillStyle = 'rgba(255,209,102,0.25)'
      for (let px = 20; px < W; px += 120) x.fillRect(px, H / 2 - 4, 60, 8)
      break
    case 'neon': {
      const cols = ['rgba(255,79,216,0.18)', 'rgba(79,240,208,0.15)', 'rgba(255,209,102,0.15)']
      for (let i = 0; i < 40; i++) {
        x.fillStyle = cols[i % 3]
        const horiz = rng() < 0.5
        x.fillRect(R(0, W), R(0, H), horiz ? R(80, 260) : 4, horiz ? 4 : R(80, 260))
      }
      for (let i = 0; i < 18; i++) {
        x.strokeStyle = cols[i % 3]
        x.lineWidth = 3
        roundRect(x, R(0, W), R(0, H), R(60, 140), R(40, 90), 8)
        x.stroke()
      }
      break
    }
    case 'pipes':
      x.lineCap = 'round'
      for (let i = 0; i < 14; i++) {
        const horiz = i % 2 === 0
        const pos = R(60, horiz ? H - 60 : W - 60)
        x.strokeStyle = 'rgba(0,0,0,0.4)'
        x.lineWidth = 26
        x.beginPath()
        if (horiz) { x.moveTo(0, pos); x.lineTo(W, pos) } else { x.moveTo(pos, 0); x.lineTo(pos, H) }
        x.stroke()
        x.strokeStyle = 'rgba(0,229,192,0.12)'
        x.lineWidth = 18
        x.stroke()
        x.fillStyle = 'rgba(0,229,192,0.2)'
        for (let k = 0; k < 6; k++) {
          const t = R(0, horiz ? W : H)
          if (horiz) x.fillRect(t - 6, pos - 14, 12, 28)
          else x.fillRect(pos - 14, t - 6, 28, 12)
        }
      }
      break
    case 'marble':
      x.strokeStyle = 'rgba(255,215,100,0.05)'
      x.lineWidth = 1
      for (let d = -H; d < W; d += 60) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + H, H); x.stroke() }
      for (let d = 0; d < W + H; d += 60) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d - H, H); x.stroke() }
      x.fillStyle = 'rgba(255,215,100,0.05)'
      for (let i = 0; i < 20; i++) x.fillRect(R(0, W), R(0, H), R(100, 260), R(100, 260))
      break
    case 'carpet': {
      x.fillStyle = 'rgba(160,20,30,0.35)'
      x.fillRect(W / 2 - 260, 0, 520, H)
      x.strokeStyle = 'rgba(255,209,102,0.35)'
      x.lineWidth = 6
      x.strokeRect(W / 2 - 250, -10, 500, H + 20)
      x.fillStyle = 'rgba(255,209,102,0.08)'
      for (let py = 40; py < H; py += 120) { x.beginPath(); x.moveTo(W / 2, py); x.lineTo(W / 2 + 30, py + 40); x.lineTo(W / 2, py + 80); x.lineTo(W / 2 - 30, py + 40); x.fill() }
      break
    }
    case 'site':
      x.fillStyle = 'rgba(0,0,0,0.25)'
      for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(R(0, W), R(0, H), R(40, 140), R(20, 70), R(0, TAU), 0, TAU); x.fill() }
      x.fillStyle = 'rgba(255,204,0,0.10)'
      for (let i = 0; i < 6; i++) {
        const sx = R(0, W - 300), sy = R(0, H - 40)
        x.save(); x.translate(sx, sy)
        for (let k = 0; k < 300; k += 30) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 15, 0); x.lineTo(k + 5, 30); x.lineTo(k - 10, 30); x.fill() }
        x.restore()
      }
      x.strokeStyle = 'rgba(255,255,255,0.05)'
      x.lineWidth = 2
      for (let i = 0; i < 40; i++) { const px = R(0, W), py = R(0, H); x.beginPath(); x.moveTo(px, py); x.lineTo(px + R(-60, 60), py + R(-60, 60)); x.stroke() }
      break
    case 'roofs': {
      const cols = ['rgba(255,122,168,0.10)', 'rgba(255,159,107,0.10)', 'rgba(122,215,255,0.08)', 'rgba(255,209,102,0.09)']
      for (let i = 0; i < 70; i++) {
        x.fillStyle = cols[i % cols.length]
        const w = R(60, 160), h = R(50, 120)
        x.fillRect(R(0, W), R(0, H), w, h)
      }
      x.strokeStyle = 'rgba(0,0,0,0.35)'
      x.lineWidth = 10
      for (let i = 0; i < 8; i++) { x.beginPath(); const py = R(0, H); x.moveTo(0, py); x.bezierCurveTo(W * 0.3, py + R(-200, 200), W * 0.7, py + R(-200, 200), W, py + R(-100, 100)); x.stroke() }
      break
    }
    case 'docks': {
      x.fillStyle = 'rgba(20,80,140,0.35)'
      x.fillRect(0, 0, W, 170)
      x.fillRect(0, H - 170, W, 170)
      x.strokeStyle = 'rgba(120,200,255,0.12)'
      x.lineWidth = 2
      for (let i = 0; i < 50; i++) { const px = R(0, W), py = R(0, 1) < 0.5 ? R(10, 160) : R(H - 160, H - 10); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 20, py - 6, px + 40, py); x.stroke() }
      x.strokeStyle = 'rgba(255,255,255,0.04)'
      x.lineWidth = 1
      for (let py = 170; py < H - 170; py += 24) { x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke() }
      x.fillStyle = 'rgba(224,87,58,0.12)'
      for (let i = 0; i < 12; i++) x.fillRect(R(0, W), R(200, H - 260), R(80, 140), 34)
      break
    }
    case 'rails':
      for (let k = 0; k < 4; k++) {
        const py = H * (0.2 + k * 0.2)
        x.fillStyle = 'rgba(0,0,0,0.35)'
        x.fillRect(0, py - 40, W, 80)
        x.fillStyle = 'rgba(201,184,166,0.12)'
        for (let px = 0; px < W; px += 34) x.fillRect(px, py - 34, 12, 68)
        x.fillStyle = 'rgba(201,184,166,0.3)'
        x.fillRect(0, py - 22, W, 4)
        x.fillRect(0, py + 18, W, 4)
      }
      x.fillStyle = 'rgba(255,255,255,0.03)'
      for (let py = 0; py < H; py += 40) for (let px = (py / 40) % 2 ? 20 : 0; px < W; px += 40) x.fillRect(px, py, 20, 20)
      break
    case 'circuit':
      x.strokeStyle = 'rgba(125,249,255,0.10)'
      x.lineWidth = 3
      for (let i = 0; i < 60; i++) {
        let px = Math.round(R(0, W) / 40) * 40, py = Math.round(R(0, H) / 40) * 40
        x.beginPath(); x.moveTo(px, py)
        for (let k = 0; k < 4; k++) { if (rng() < 0.5) px += Math.round(R(-4, 4)) * 40; else py += Math.round(R(-4, 4)) * 40; x.lineTo(px, py) }
        x.stroke()
        x.fillStyle = 'rgba(125,249,255,0.25)'
        x.fillRect(px - 4, py - 4, 8, 8)
      }
      break
    case 'hex':
      x.strokeStyle = 'rgba(79,195,247,0.07)'
      x.lineWidth = 2
      for (let py = 0; py < H + 60; py += 52) {
        for (let px = (py / 52) % 2 ? 45 : 0; px < W + 60; px += 90) {
          x.save(); x.translate(px, py); poly(x, 6, 30, Math.PI / 6); x.stroke(); x.restore()
        }
      }
      break
  }

  // cuadrícula
  x.strokeStyle = theme.grid
  x.lineWidth = 1
  for (let gx = 0; gx <= W; gx += 80) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke() }
  for (let gy = 0; gy <= H; gy += 80) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke() }
  x.lineWidth = 3
  for (let gx = 0; gx <= W; gx += 400) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke() }
  for (let gy = 0; gy <= H; gy += 400) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke() }

  // borde con franjas de peligro
  x.save()
  const bw = 14
  x.fillStyle = 'rgba(0,0,0,0.6)'
  x.fillRect(0, 0, W, bw); x.fillRect(0, H - bw, W, bw); x.fillRect(0, 0, bw, H); x.fillRect(W - bw, 0, bw, H)
  x.fillStyle = theme.accent
  x.globalAlpha = 0.35
  for (let p = 0; p < W; p += 40) { x.fillRect(p, 0, 20, bw); x.fillRect(p + 20, H - bw, 20, bw) }
  for (let p = 0; p < H; p += 40) { x.fillRect(0, p, bw, 20); x.fillRect(W - bw, p + 20, bw, 20) }
  x.globalAlpha = 0.8
  x.strokeStyle = theme.accent
  x.lineWidth = 3
  x.strokeRect(bw, bw, W - bw * 2, H - bw * 2)
  x.restore()

  // obstáculos
  const obstacles = []
  const avoid = [{ x: W / 2, y: H / 2, r: 330 }, ...reserved.map((p) => ({ x: p.x, y: p.y, r: 220 }))]
  let tries = 0
  while (obstacles.length < theme.obstacles && tries++ < 500) {
    const r = R(26, 52)
    const ox = R(140, W - 140), oy = R(140, H - 140)
    let ok = true
    for (const a of avoid) if (Math.hypot(ox - a.x, oy - a.y) < a.r + r) { ok = false; break }
    if (ok) for (const o of obstacles) if (Math.hypot(ox - o.x, oy - o.y) < o.r + r + 150) { ok = false; break }
    if (ok) obstacles.push({ x: ox, y: oy, r, seed: rng() })
  }

  return { theme, floor: c, obstacles }
}

export function drawObstacle(ctx, o, theme, t) {
  const r = o.r
  ctx.save()
  ctx.translate(o.x, o.y)
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.beginPath(); ctx.ellipse(8, 10, r * 1.05, r * 0.85, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = theme.ob
  switch (theme.style) {
    case 'crate':
      roundRect(ctx, -r * 0.92, -r * 0.92, r * 1.84, r * 1.84, 6); ctx.fill()
      ctx.strokeStyle = theme.obTop; ctx.lineWidth = 4; ctx.stroke()
      ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.8); ctx.lineTo(r * 0.8, r * 0.8); ctx.moveTo(r * 0.8, -r * 0.8); ctx.lineTo(-r * 0.8, r * 0.8); ctx.stroke()
      break
    case 'kiosk':
      circle(ctx, 0, 0, r); ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.6 + Math.sin(t * 3 + o.seed * 10) * 0.3
      ctx.lineWidth = 3
      circle(ctx, 0, 0, r * 0.8); ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillStyle = theme.obTop
      circle(ctx, 0, 0, r * 0.5); ctx.fill()
      break
    case 'pipe':
      circle(ctx, 0, 0, r); ctx.fill()
      ctx.strokeStyle = theme.obTop; ctx.lineWidth = 6
      circle(ctx, 0, 0, r * 0.75); ctx.stroke()
      ctx.fillStyle = 'rgba(0,229,192,0.25)'
      circle(ctx, 0, 0, r * 0.4); ctx.fill()
      break
    case 'beam':
      ctx.rotate(o.seed * TAU)
      ctx.fillRect(-r * 1.2, -r * 0.45, r * 2.4, r * 0.9)
      ctx.fillStyle = theme.obTop
      for (let k = -1; k <= 1; k++) ctx.fillRect(k * r * 0.7 - 6, -r * 0.45, 12, r * 0.9)
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3
      ctx.strokeRect(-r * 1.2, -r * 0.45, r * 2.4, r * 0.9)
      break
    case 'house': {
      const cols = ['#ff7aa8', '#ff9f6b', '#7ad7ff', '#ffd166', '#a0f0a0']
      ctx.fillStyle = cols[Math.floor(o.seed * cols.length)]
      ctx.globalAlpha = 0.85
      roundRect(ctx, -r * 0.9, -r * 0.9, r * 1.8, r * 1.8, 6); ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.9); ctx.lineTo(0, -r * 0.2); ctx.lineTo(r * 0.9, -r * 0.9); ctx.closePath(); ctx.fill()
      ctx.fillStyle = 'rgba(255,240,180,' + (0.5 + Math.sin(t * 2 + o.seed * 9) * 0.3) + ')'
      ctx.fillRect(-r * 0.4, r * 0.05, r * 0.3, r * 0.3)
      ctx.fillRect(r * 0.15, r * 0.05, r * 0.3, r * 0.3)
      break
    }
    case 'container': {
      const cols = ['#e0573a', '#3a8fe0', '#e0b03a', '#3ab07a']
      ctx.rotate(o.seed > 0.5 ? 0 : Math.PI / 2)
      ctx.fillStyle = cols[Math.floor(o.seed * 7) % cols.length]
      ctx.fillRect(-r * 1.25, -r * 0.62, r * 2.5, r * 1.24)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      for (let k = -r * 1.1; k < r * 1.2; k += 9) ctx.fillRect(k, -r * 0.62, 3, r * 1.24)
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3
      ctx.strokeRect(-r * 1.25, -r * 0.62, r * 2.5, r * 1.24)
      break
    }
    case 'server':
      roundRect(ctx, -r * 0.8, -r * 0.95, r * 1.6, r * 1.9, 5); ctx.fill()
      ctx.strokeStyle = theme.obTop; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1
      for (let k = 0; k < 5; k++) {
        const yy = -r * 0.75 + k * r * 0.36
        ctx.fillStyle = 'rgba(0,0,0,0.5)'
        ctx.fillRect(-r * 0.6, yy, r * 1.2, r * 0.22)
        ctx.fillStyle = Math.sin(t * 7 + k * 2 + o.seed * 20) > 0.2 ? '#7df9ff' : '#ff4fd8'
        ctx.fillRect(r * 0.32, yy + r * 0.06, r * 0.1, r * 0.1)
      }
      break
    case 'gold':
      poly(ctx, 8, r, Math.PI / 8); ctx.fill()
      ctx.strokeStyle = theme.obTop; ctx.lineWidth = 5; ctx.stroke()
      ctx.fillStyle = theme.obTop
      poly(ctx, 8, r * 0.45, Math.PI / 8); ctx.fill()
      break
    default:
      poly(ctx, 8, r, Math.PI / 8); ctx.fill()
      ctx.strokeStyle = theme.obTop; ctx.lineWidth = 4; ctx.stroke()
      ctx.fillStyle = theme.obTop
      poly(ctx, 8, r * 0.6, Math.PI / 8); ctx.fill()
  }
  ctx.restore()
}
