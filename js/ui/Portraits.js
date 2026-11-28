import { SPEAKERS } from '../data/chapters.js'
import { TAU, circle, poly, roundRect } from '../engine/util.js'

// Imagen del jefe final (opcional: si no carga se dibuja un retrato alternativo)
export const TRUM_IMG = new Image()
export let trumImgReady = false
TRUM_IMG.onload = () => { trumImgReady = true }
TRUM_IMG.src = 'img/boss.png'

// Recorte de la cara dentro de img/boss.png (1024x1024)
export const TRUM_FACE = { sx: 250, sy: 70, sw: 520, sh: 520 }

export function drawTrumFace(ctx, x, y, r) {
  if (trumImgReady) {
    ctx.save()
    circle(ctx, x, y, r)
    ctx.clip()
    const f = TRUM_FACE
    ctx.drawImage(TRUM_IMG, f.sx, f.sy, f.sw, f.sh, x - r, y - r, r * 2, r * 2)
    ctx.restore()
  } else {
    ctx.fillStyle = '#f1c6a0'
    circle(ctx, x, y + r * 0.1, r * 0.8); ctx.fill()
    ctx.fillStyle = '#f2d16b'
    ctx.beginPath()
    ctx.ellipse(x - r * 0.1, y - r * 0.5, r * 0.85, r * 0.38, -0.2, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#222'
    circle(ctx, x - r * 0.28, y + r * 0.05, r * 0.08); ctx.fill()
    circle(ctx, x + r * 0.28, y + r * 0.05, r * 0.08); ctx.fill()
    ctx.strokeStyle = '#8a3b2a'; ctx.lineWidth = r * 0.08
    ctx.beginPath(); ctx.arc(x, y + r * 0.42, r * 0.22, 0.2, Math.PI - 0.2, true); ctx.stroke()
  }
}

export function drawPortrait(ctx, id, x, y, size) {
  const S = SPEAKERS[id] || SPEAKERS.narr
  const c = S.color
  const cx = x + size / 2, cy = y + size / 2, r = size / 2
  ctx.save()
  roundRect(ctx, x, y, size, size, size * 0.16)
  ctx.fillStyle = '#0c0a1e'
  ctx.fill()
  ctx.save()
  ctx.clip()
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.3)
  bg.addColorStop(0, c + '55')
  bg.addColorStop(1, '#0c0a1e')
  ctx.fillStyle = bg
  ctx.fillRect(x, y, size, size)

  switch (id) {
    case 'tibocs':
      ctx.fillStyle = '#0f3b40'
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.9, r * 0.6, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#18c7a8'
      circle(ctx, cx, cy, r * 0.58); ctx.fill()
      ctx.fillStyle = '#05262c'
      roundRect(ctx, cx - r * 0.45, cy - r * 0.18, r * 0.9, r * 0.36, r * 0.15); ctx.fill()
      ctx.fillStyle = '#7ffff0'
      roundRect(ctx, cx - r * 0.38, cy - r * 0.11, r * 0.76, r * 0.16, r * 0.08); ctx.fill()
      ctx.strokeStyle = '#c9fff4'; ctx.lineWidth = r * 0.06
      ctx.beginPath(); ctx.moveTo(cx + r * 0.4, cy - r * 0.45); ctx.lineTo(cx + r * 0.6, cy - r * 0.8); ctx.stroke()
      ctx.fillStyle = '#ff4fd8'; circle(ctx, cx + r * 0.6, cy - r * 0.8, r * 0.07); ctx.fill()
      break
    case 'nora':
      ctx.fillStyle = '#3a1f5c'
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.85, r * 0.6, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#2a1a1a'
      circle(ctx, cx, cy - r * 0.1, r * 0.55); ctx.fill()
      circle(ctx, cx + r * 0.35, cy - r * 0.5, r * 0.22); ctx.fill()
      ctx.fillStyle = '#c68a64'
      circle(ctx, cx, cy + r * 0.02, r * 0.42); ctx.fill()
      ctx.fillStyle = '#2a1a1a'
      circle(ctx, cx - r * 0.15, cy, r * 0.05); ctx.fill()
      circle(ctx, cx + r * 0.15, cy, r * 0.05); ctx.fill()
      ctx.strokeStyle = '#c08bff'; ctx.lineWidth = r * 0.09
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.05, r * 0.52, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke()
      ctx.fillStyle = '#c08bff'
      roundRect(ctx, cx - r * 0.6, cy - r * 0.15, r * 0.18, r * 0.32, r * 0.06); ctx.fill()
      ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r * 0.1); ctx.quadraticCurveTo(cx - r * 0.45, cy + r * 0.4, cx - r * 0.12, cy + r * 0.32); ctx.stroke()
      break
    case 'recolector':
      ctx.fillStyle = '#5a3a1a'; poly(ctx, 12, r * 0.8); ctx.fill()
      ctx.fillStyle = '#ff9f1c'; circle(ctx, cx, cy, r * 0.65); ctx.fill()
      ctx.fillStyle = '#1a1208'; circle(ctx, cx, cy, r * 0.32); ctx.fill()
      ctx.fillStyle = '#ff2a2a'; circle(ctx, cx, cy, r * 0.16); ctx.fill()
      break
    case 'volt':
    case 'ohm': {
      ctx.fillStyle = id === 'volt' ? '#0d2e40' : '#3d340a'
      circle(ctx, cx, cy + r * 0.1, r * 0.6); ctx.fill()
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(cx - r * 0.1, cy - r * 0.85); ctx.lineTo(cx - r * 0.35, cy - r * 0.2); ctx.lineTo(cx - r * 0.05, cy - r * 0.25)
      ctx.lineTo(cx - r * 0.2, cy + r * 0.2); ctx.lineTo(cx + r * 0.3, cy - r * 0.4); ctx.lineTo(cx, cy - r * 0.35); ctx.lineTo(cx + r * 0.2, cy - r * 0.85)
      ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#fff'
      circle(ctx, cx - r * 0.22, cy + r * 0.2, r * 0.09); ctx.fill()
      circle(ctx, cx + r * 0.22, cy + r * 0.2, r * 0.09); ctx.fill()
      break
    }
    case 'hidra':
      ctx.translate(cx, cy)
      ctx.fillStyle = '#0e3c38'; poly(ctx, 6, r * 0.75); ctx.fill()
      ctx.strokeStyle = c; ctx.lineWidth = r * 0.06; ctx.stroke()
      ctx.fillStyle = c; poly(ctx, 6, r * 0.4, Math.PI / 6); ctx.fill()
      ctx.fillStyle = '#fff'; circle(ctx, 0, 0, r * 0.14); ctx.fill()
      break
    case 'spectra':
      ctx.fillStyle = '#2a1640'
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.8); ctx.lineTo(cx + r * 0.55, cy + r * 0.1); ctx.lineTo(cx, cy + r * 0.85); ctx.lineTo(cx - r * 0.55, cy + r * 0.1); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = c; ctx.lineWidth = r * 0.06; ctx.stroke()
      ctx.fillStyle = c
      ctx.fillRect(cx - r * 0.38, cy - r * 0.05, r * 0.76, r * 0.1)
      break
    case 'trum':
      drawTrumFace(ctx, cx, cy, r * 0.95)
      break
    case 'maya':
      ctx.fillStyle = '#1d3a4a'
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.85, r * 0.6, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#d9a066'
      circle(ctx, cx, cy, r * 0.42); ctx.fill()
      ctx.fillStyle = '#e04f2f'
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.05, r * 0.46, Math.PI, TAU); ctx.fill()
      ctx.fillStyle = '#7ad7ff'
      roundRect(ctx, cx - r * 0.42, cy - r * 0.32, r * 0.84, r * 0.2, r * 0.08); ctx.fill()
      ctx.fillStyle = '#2a1a1a'
      circle(ctx, cx - r * 0.15, cy + r * 0.05, r * 0.05); ctx.fill()
      circle(ctx, cx + r * 0.15, cy + r * 0.05, r * 0.05); ctx.fill()
      ctx.strokeStyle = '#999'; ctx.lineWidth = r * 0.08
      ctx.beginPath(); ctx.moveTo(cx + r * 0.45, cy + r * 0.7); ctx.lineTo(cx + r * 0.8, cy + r * 0.2); ctx.stroke()
      break
    case 'rosa':
      ctx.fillStyle = '#7a2a3a'
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.95, r * 0.9, r * 0.6, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#ddd'
      circle(ctx, cx, cy - r * 0.2, r * 0.5); ctx.fill()
      circle(ctx, cx, cy - r * 0.62, r * 0.22); ctx.fill()
      ctx.fillStyle = '#c68a64'
      circle(ctx, cx, cy + r * 0.05, r * 0.4); ctx.fill()
      ctx.fillStyle = '#2a1a1a'
      circle(ctx, cx - r * 0.14, cy, r * 0.05); ctx.fill()
      circle(ctx, cx + r * 0.14, cy, r * 0.05); ctx.fill()
      ctx.strokeStyle = '#8a3b2a'; ctx.lineWidth = r * 0.05
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.12, r * 0.15, 0.2, Math.PI - 0.2); ctx.stroke()
      ctx.fillStyle = '#ff9f6b'
      ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r * 0.5); ctx.lineTo(cx + r * 0.5, cy + r * 0.5); ctx.lineTo(cx, cy + r * 0.85); ctx.closePath(); ctx.fill()
      break
    case 'chatarrin':
      ctx.translate(cx, cy)
      ctx.fillStyle = '#4a2f14'; poly(ctx, 12, r * 0.7); ctx.fill()
      ctx.fillStyle = '#ff9f1c'; circle(ctx, 0, 0, r * 0.52); ctx.fill()
      ctx.fillStyle = '#1a1208'; circle(ctx, 0, 0, r * 0.26); ctx.fill()
      ctx.fillStyle = '#4ff0d0'; circle(ctx, 0, 0, r * 0.13); ctx.fill()
      break
    case 'grua':
      ctx.fillStyle = '#ffcc00'
      roundRect(ctx, cx - r * 0.6, cy - r * 0.4, r * 1.2, r * 0.9, r * 0.1); ctx.fill()
      ctx.fillStyle = '#1a1a22'
      roundRect(ctx, cx - r * 0.4, cy - r * 0.25, r * 0.8, r * 0.4, r * 0.08); ctx.fill()
      ctx.fillStyle = '#ff2a2a'
      circle(ctx, cx - r * 0.18, cy - r * 0.05, r * 0.08); ctx.fill()
      circle(ctx, cx + r * 0.18, cy - r * 0.05, r * 0.08); ctx.fill()
      ctx.strokeStyle = '#777'; ctx.lineWidth = r * 0.06
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.4); ctx.lineTo(cx + r * 0.5, cy - r * 0.85); ctx.stroke()
      break
    case 'clausula':
      ctx.fillStyle = '#2a2a40'
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.2); ctx.lineTo(cx + r * 0.75, cy + r); ctx.lineTo(cx - r * 0.75, cy + r); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#e8d5c4'
      circle(ctx, cx, cy - r * 0.1, r * 0.4); ctx.fill()
      ctx.fillStyle = '#3a3a50'
      ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.45, r * 0.45, r * 0.2, 0, 0, TAU); ctx.fill()
      ctx.strokeStyle = '#111'; ctx.lineWidth = r * 0.04
      circle(ctx, cx - r * 0.15, cy - r * 0.1, r * 0.1); ctx.stroke()
      circle(ctx, cx + r * 0.15, cy - r * 0.1, r * 0.1); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(cx - r * 0.12, cy + r * 0.12); ctx.lineTo(cx + r * 0.12, cy + r * 0.12); ctx.stroke()
      break
    case 'ancla':
      ctx.fillStyle = '#2c4a66'
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.2, r * 0.8, r * 0.45, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#111'
      ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.3, r * 0.6, r * 0.22, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#ffd166'
      circle(ctx, cx, cy - r * 0.32, r * 0.08); ctx.fill()
      ctx.fillStyle = '#ffd166'
      for (let i = -1; i <= 1; i++) { circle(ctx, cx + i * r * 0.3, cy + r * 0.2, r * 0.07); ctx.fill() }
      break
    case 'expreso':
      ctx.fillStyle = '#ff6a3d'
      roundRect(ctx, cx - r * 0.65, cy - r * 0.5, r * 1.3, r * 1.0, r * 0.12); ctx.fill()
      ctx.fillStyle = '#222'
      circle(ctx, cx, cy - r * 0.62, r * 0.2); ctx.fill()
      ctx.fillStyle = '#fff6b0'
      circle(ctx, cx, cy, r * 0.22); ctx.fill()
      ctx.fillStyle = '#ffd166'
      ctx.beginPath(); ctx.moveTo(cx - r * 0.65, cy + r * 0.5); ctx.lineTo(cx, cy + r * 0.85); ctx.lineTo(cx + r * 0.65, cy + r * 0.5); ctx.closePath(); ctx.fill()
      break
    case 'cloud': {
      ctx.globalCompositeOperation = 'lighter'
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.8)
      gr.addColorStop(0, 'rgba(125,249,255,0.9)'); gr.addColorStop(1, 'rgba(125,249,255,0)')
      ctx.fillStyle = gr
      circle(ctx, cx, cy, r * 0.8); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#04121a'
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.42, r * 0.22, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#7df9ff'
      circle(ctx, cx, cy, r * 0.13); ctx.fill()
      break
    }
    default:
      ctx.fillStyle = c
      ctx.font = `${size * 0.5}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('✦', cx, cy)
  }
  ctx.restore()
  roundRect(ctx, x, y, size, size, size * 0.16)
  ctx.strokeStyle = c
  ctx.lineWidth = Math.max(2, size * 0.03)
  ctx.stroke()
  ctx.restore()
}
