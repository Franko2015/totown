import { TAU, clamp, fmtTime, fmtNum, roundRect, circle, mulberry32 } from '../engine/util.js'
import { drawPortrait } from './Portraits.js'
import { SPEAKERS } from '../data/chapters.js'
import { buttonName } from '../engine/Input.js'

const F = (size, w = 700) => `${w} ${size}px "Bahnschrift","Segoe UI",system-ui,sans-serif`

const PROMPT = {
  kb: { dash: 'ESPACIO', emp: 'Q' },
  pad: { dash: 'A', emp: 'RB' },
  touch: { dash: '', emp: '' },
}

// Textos de los botones según el dispositivo y la reasignación de ese mando
function promptsFor(g, p) {
  const c = p.ctrl
  const dev = c.device
  if (dev !== 'pad') return PROMPT[dev] || PROMPT.kb
  const s = c.state || g.input.primary
  if (!s) return PROMPT.pad
  return { dash: buttonName(s.map.dash[0], s.standard), emp: buttonName(s.map.emp[0], s.standard) }
}

function drawPlayerPanel(ctx, g, p, x0, y0, compact) {
  const st = g.stats
  const h = compact ? 78 : 96
  ctx.fillStyle = 'rgba(6,5,16,0.72)'
  roundRect(ctx, x0 - 10, y0 - 8, 300, h, 14); ctx.fill()
  if (g.coop) {
    ctx.strokeStyle = p.pal.ui + '88'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = F(13, 800)
  ctx.fillStyle = p.pal.ui
  const label = g.coop ? (p.slot === 0 ? `J1 · ${(g.settings.name || 'TIBOCS').toUpperCase().slice(0, 10)}` : 'J2') : 'TIBOCS'
  ctx.fillText(label, x0, y0 + 10)
  ctx.fillStyle = '#ffd166'
  if (p.slot === 0) ctx.fillText(`NV ${st.level}`, x0 + ctx.measureText(label).width + 12, y0 + 10)
  ctx.textAlign = 'right'
  ctx.fillStyle = p.alive ? '#ffffff' : '#ff4d6d'
  ctx.fillText(p.alive ? `${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}` : p.downed ? 'DERRIBADO' : 'CAÍDO', x0 + 280, y0 + 10)

  const hpY = y0 + 17, hpW = 280
  bar(ctx, x0, hpY, hpW, 14, p.hpGhost / p.maxHp, 'rgba(255,255,255,0.55)')
  const hpPct = Math.max(0, p.hp / p.maxHp)
  const hpCol = hpPct > 0.5 ? '#46e08a' : hpPct > 0.25 ? '#ffb347' : '#ff4d6d'
  if (hpPct > 0) {
    ctx.fillStyle = hpCol
    roundRect(ctx, x0, hpY, Math.max(14, hpW * hpPct), 14, 7); ctx.fill()
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'
  ctx.lineWidth = 1.5
  for (let v = 25; v < p.maxHp; v += 25) {
    const xx = x0 + (v / p.maxHp) * hpW
    ctx.beginPath(); ctx.moveTo(xx, hpY + 2); ctx.lineTo(xx, hpY + 12); ctx.stroke()
  }
  if (p.slot === 0) bar(ctx, x0, hpY + 20, hpW, 5, st.xp / st.xpNeed, '#5fd3ff')

  const pr = promptsFor(g, p)
  const r = compact ? 13 : 16
  const iy = y0 + (compact ? 52 : 64)
  const dashPct = 1 - Math.max(0, p.dashT) / p.dashCd
  abilityIcon(ctx, x0 + 20, iy, r, dashPct, p.dashT <= 0, '⇶', p.pal.ui, compact ? '' : pr.dash)
  abilityIcon(ctx, x0 + 60, iy, r, p.emp / p.empMax, p.emp >= p.empMax, 'ϟ', '#7ad7ff', compact ? '' : pr.emp)
  if (p.emp >= p.empMax) {
    ctx.font = F(12, 800)
    ctx.textAlign = 'left'
    ctx.fillStyle = `rgba(122,215,255,${0.6 + Math.sin(g.time * 8) * 0.4})`
    ctx.fillText(compact ? `EMP LISTO (${pr.emp})` : '¡EMP LISTO!', x0 + 86, iy + 4)
  }
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function bar(ctx, x, y, w, h, pct, fill, bg = 'rgba(255,255,255,0.08)') {
  ctx.fillStyle = bg
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill()
  if (pct > 0) {
    ctx.fillStyle = fill
    roundRect(ctx, x, y, Math.max(h, w * clamp(pct, 0, 1)), h, h / 2); ctx.fill()
  }
}

function abilityIcon(ctx, x, y, r, pct, ready, icon, color, label) {
  ctx.fillStyle = 'rgba(8,6,20,0.8)'
  circle(ctx, x, y, r); ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 3
  circle(ctx, x, y, r); ctx.stroke()
  ctx.strokeStyle = ready ? color : 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(pct, 0, 1))
  ctx.stroke()
  if (ready) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = color + '33'
    circle(ctx, x, y, r + 3); ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = ready ? '#fff' : 'rgba(255,255,255,0.45)'
  ctx.font = F(r * 0.95, 800)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(icon, x, y + 1)
  if (label) {
    ctx.font = F(10, 700)
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillText(label, x, y + r + 10)
  }
}

export function drawHUD(ctx, g) {
  const p = g.player
  const W0 = g.width, H0 = g.height
  const s = clamp(Math.min(W0 / 1280, H0 / 720), 0.62, 1.25)
  const W = W0 / s, H = H0 / s
  const st = g.stats

  // viñetas de daño / vida baja
  const low = g.players.some((q) => q.alive && q.hp / q.maxHp < 0.3)
  if (g.hurtT > 0 || low) {
    const a = g.hurtT > 0 ? g.hurtT / 0.35 * 0.5 : 0.18 + Math.sin(g.time * 6) * 0.1
    const v = ctx.createRadialGradient(W0 / 2, H0 / 2, Math.min(W0, H0) * 0.35, W0 / 2, H0 / 2, Math.max(W0, H0) * 0.75)
    v.addColorStop(0, 'rgba(255,0,40,0)')
    v.addColorStop(1, `rgba(255,0,40,${a})`)
    ctx.fillStyle = v
    ctx.fillRect(0, 0, W0, H0)
  }
  if (g.warnT > 0) {
    const a = 0.25 + Math.sin(g.warnT * 14) * 0.15
    ctx.fillStyle = `rgba(255,30,60,${a})`
    ctx.fillRect(0, 0, W0, 10)
    ctx.fillRect(0, H0 - 10, W0, 10)
  }

  drawOffscreen(ctx, g)

  ctx.save()
  ctx.scale(s, s)

  // ---------- Panel de cada jugador (arriba izquierda) ----------
  drawPlayerPanel(ctx, g, p, 20, 18, false)
  if (g.players[1]) drawPlayerPanel(ctx, g, g.players[1], 20, 124, true)

  // ---------- Objetivo (arriba centro) ----------
  const info = g.director ? g.director.hud() : null
  if (info && !(g.bossGroup && g.bossGroup.members.some((b) => b.alive))) {
    const ow = 380, ox = W / 2 - ow / 2, oy = 14
    const hasBar = typeof info.pct === 'number'
    ctx.fillStyle = 'rgba(6,5,16,0.72)'
    roundRect(ctx, ox, oy, ow, hasBar ? 62 : 48, 12); ctx.fill()
    ctx.textAlign = 'center'
    ctx.font = F(11, 700)
    ctx.fillStyle = g.theme ? g.theme.accent : '#4fc3f7'
    ctx.fillText(info.label, W / 2, oy + 17)
    ctx.font = F(17, 700)
    ctx.fillStyle = info.urgent ? (Math.floor(g.time * 4) % 2 ? '#ff4d6d' : '#ffffff') : '#ffffff'
    const txt = info.count ? `${info.text}  ·  ${info.count}` : info.text
    ctx.fillText(txt, W / 2, oy + 38)
    if (hasBar) bar(ctx, ox + 20, oy + 48, ow - 40, 5, info.pct, g.theme ? g.theme.accent : '#4fc3f7')
  }

  // ---------- Puntuación (arriba derecha) ----------
  ctx.textAlign = 'right'
  ctx.font = F(28, 800)
  ctx.fillStyle = '#ffffff'
  ctx.fillText(fmtNum(st.score), W - 22, 44)
  ctx.font = F(12, 600)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText(`${fmtTime(g.runTime)}  ·  ${st.kills} eliminaciones`, W - 22, 62)
  if (st.combo > 1) {
    const k = clamp(st.comboT / 2.6, 0, 1)
    ctx.font = F(22, 800)
    ctx.fillStyle = '#ffd166'
    ctx.fillText(`x${g.comboMult().toFixed(2)}`, W - 22, 92)
    ctx.font = F(12, 700)
    ctx.fillStyle = 'rgba(255,209,102,0.8)'
    ctx.fillText(`COMBO ${st.combo}`, W - 92, 90)
    bar(ctx, W - 150, 99, 128, 4, k, '#ffd166')
  }

  // ---------- Barra del jefe ----------
  const grp = g.bossGroup
  if (grp && grp.members.some((b) => b.alive)) {
    let hp = 0, max = 0
    for (const b of grp.members) { hp += Math.max(0, b.alive ? b.hp : 0); max += b.maxHp }
    const bw = Math.min(760, W * 0.62), bx = W / 2 - bw / 2, by = H - 58
    const intro = grp.members.every((b) => b.intro > 0)
    const fillK = intro ? 1 - Math.max(...grp.members.map((b) => b.intro)) / 1.4 : 1
    ctx.fillStyle = 'rgba(6,5,16,0.8)'
    roundRect(ctx, bx - 14, by - 30, bw + 28, 54, 12); ctx.fill()
    ctx.textAlign = 'left'
    ctx.font = F(16, 800)
    ctx.fillStyle = '#ff6b81'
    ctx.fillText(grp.name, bx, by - 10)
    const sh = grp.members.find((b) => b.alive && b.shielded)
    const shielded = !!sh
    ctx.textAlign = 'right'
    ctx.font = F(12, 700)
    ctx.fillStyle = shielded ? '#7ffff0' : 'rgba(255,255,255,0.6)'
    ctx.fillText(shielded ? sh.shieldText || '⛨ BLINDADO — destruye las cápsulas' : grp.title, bx + bw, by - 10)
    const pct = (hp / max) * fillK
    bar(ctx, bx, by, bw, 14, pct, shielded ? '#5a8f9a' : '#ff3b5c')
    // marcas de fase
    const lead = grp.members[0]
    if (lead.phases && grp.members.length === 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      for (const ph of lead.phases) ctx.fillRect(bx + bw * ph - 1, by - 2, 2, 18)
    } else if (grp.members.length > 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      let acc = 0
      for (let i = 0; i < grp.members.length - 1; i++) { acc += grp.members[i].maxHp; ctx.fillRect(bx + bw * (acc / max) - 1, by - 2, 2, 18) }
    }
  }

  // ---------- Radio ----------
  const rc = g.radioCur
  if (rc) {
    const k = Math.min(1, rc.t / 0.25, (rc.dur - rc.t) / 0.25)
    const rw = 420, rh = 84, rx = 20 - (1 - k) * 60, ry = H - rh - (grp && grp.members.some((b) => b.alive) ? 90 : 24)
    ctx.globalAlpha = clamp(k, 0, 1)
    ctx.fillStyle = 'rgba(8,6,22,0.88)'
    roundRect(ctx, rx, ry, rw, rh, 12); ctx.fill()
    const S = SPEAKERS[rc.speaker] || SPEAKERS.narr
    ctx.strokeStyle = S.color
    ctx.lineWidth = 1.5
    ctx.stroke()
    drawPortrait(ctx, rc.speaker, rx + 10, ry + 10, 64)
    ctx.textAlign = 'left'
    ctx.font = F(12, 800)
    ctx.fillStyle = S.color
    ctx.fillText(`${S.name} · RADIO`, rx + 86, ry + 24)
    ctx.font = F(14, 500)
    ctx.fillStyle = '#eef0ff'
    const lines = wrap(ctx, rc.text, rw - 100).slice(0, 3)
    lines.forEach((l, i) => ctx.fillText(l, rx + 86, ry + 44 + i * 17))
    ctx.globalAlpha = 1
  }

  // ---------- Banner ----------
  const bn = g.banners[0]
  if (bn) {
    const k = bn.t / bn.dur
    const inK = Math.min(1, bn.t / 0.25)
    const out = bn.dur - bn.t < 0.4 ? (bn.dur - bn.t) / 0.4 : 1
    const sc = 1 + (1 - inK) * 0.4
    ctx.save()
    ctx.globalAlpha = inK * out
    ctx.translate(W / 2, H * 0.3)
    ctx.scale(sc, sc)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = F(46, 900)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 8
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'
    ctx.strokeText(bn.title, 0, 0)
    ctx.fillStyle = bn.color
    ctx.fillText(bn.title, 0, 0)
    if (bn.sub) {
      ctx.font = F(19, 600)
      ctx.lineWidth = 5
      ctx.strokeText(bn.sub, 0, 40)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(bn.sub, 0, 40)
    }
    ctx.restore()
    void k
  }
  ctx.restore()

  // ---------- Mira (teclado/ratón) ----------
  const mp = g.players.find((q) => q.ctrl.mouseAim)
  if (mp && g.state === 'playing' && mp.alive) {
    const mx = g.input.mouse.x, my = g.input.mouse.y
    const ready = mp.fireT <= 0
    ctx.save()
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'
    ctx.lineWidth = 4
    circle(ctx, mx, my, 11); ctx.stroke()
    ctx.strokeStyle = ready ? '#ffffff' : '#5ff7ff'
    ctx.lineWidth = 2
    circle(ctx, mx, my, 11); ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(mx - 18, my); ctx.lineTo(mx - 7, my)
    ctx.moveTo(mx + 7, my); ctx.lineTo(mx + 18, my)
    ctx.moveTo(mx, my - 18); ctx.lineTo(mx, my - 7)
    ctx.moveTo(mx, my + 7); ctx.lineTo(mx, my + 18)
    ctx.stroke()
    ctx.fillStyle = '#ff4fd8'
    circle(ctx, mx, my, 2); ctx.fill()
    ctx.restore()
  }
}

function drawOffscreen(ctx, g) {
  const cam = g.camera
  const targets = []
  for (const b of g.bosses) if (b.alive) targets.push([b, '#ff3b5c'])
  for (const s of g.structures) if (s.alive && s.objective) targets.push([s, g.theme ? g.theme.accent : '#fff'])
  for (const pk of g.pickups) if (pk.type === 'core') targets.push([pk, '#ffd166'])
  for (const e of g.enemies) if (e.carrier) targets.push([e, '#ffd166'])
  for (const z of g.zones) if (!z.done) targets.push([z, '#4ff0d0'])
  for (const f of g.friendlies) if (f.alive) targets.push([f, '#7CFF9A'])
  if (!targets.length) return
  const W = g.width, H = g.height, m = 34
  for (const [t, col] of targets) {
    if (cam.inView(t.x, t.y, -20)) continue
    const sp = cam.worldToScreen(t.x, t.y)
    const cx = W / 2, cy = H / 2
    const a = Math.atan2(sp.y - cy, sp.x - cx)
    const kx = (W / 2 - m) / Math.abs(Math.cos(a) || 1e-6)
    const ky = (H / 2 - m) / Math.abs(Math.sin(a) || 1e-6)
    const k = Math.min(kx, ky)
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.globalAlpha = 0.75 + Math.sin(g.time * 6) * 0.25
    ctx.fillStyle = col
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    ctx.restore()
  }
}

// ---------- Fondo animado del menú: Totown al atardecer y la Torre Trum ----------
let skyline = null
function buildSkyline(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = Math.ceil(h * 0.5)
  const x = c.getContext('2d')
  const rng = mulberry32(777)
  const base = c.height
  let px = 0
  while (px < w) {
    const bw = 30 + rng() * 70
    const bh = 40 + rng() * base * 0.55
    x.fillStyle = '#0b0618'
    x.fillRect(px, base - bh, bw, bh)
    x.fillStyle = rng() < 0.5 ? 'rgba(255,79,216,0.35)' : 'rgba(79,240,208,0.3)'
    for (let wy = base - bh + 8; wy < base - 6; wy += 12) {
      for (let wx = px + 5; wx < px + bw - 6; wx += 10) if (rng() < 0.3) x.fillRect(wx, wy, 4, 5)
    }
    px += bw + 2
  }
  // Torre Trum
  const tw = Math.max(36, w * 0.035), th = base * 0.62, tx = w / 2 - tw / 2
  const gr = x.createLinearGradient(tx, 0, tx + tw, 0)
  gr.addColorStop(0, '#6b4e12'); gr.addColorStop(0.5, '#ffd166'); gr.addColorStop(1, '#6b4e12')
  x.fillStyle = gr
  x.beginPath()
  x.moveTo(tx, base); x.lineTo(tx + tw * 0.12, base - th); x.lineTo(tx + tw * 0.88, base - th); x.lineTo(tx + tw, base)
  x.closePath(); x.fill()
  x.fillStyle = '#ff3b3b'
  x.fillRect(w / 2 - 2, base - th - 30, 4, 30)
  x.fillStyle = '#ffd166'
  x.font = `900 ${Math.round(tw * 0.45)}px sans-serif`
  x.textAlign = 'center'
  x.fillText('T', w / 2, base - th + tw * 0.6)
  return c
}

export function drawMenuBackground(ctx, W, H, t) {
  if (!skyline || skyline.width !== Math.ceil(W)) skyline = buildSkyline(Math.ceil(W), H)
  const hz = H * 0.62
  const sky = ctx.createLinearGradient(0, 0, 0, hz)
  sky.addColorStop(0, '#05030f')
  sky.addColorStop(0.6, '#1a0730')
  sky.addColorStop(1, '#4a0f4a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, hz)

  // estrellas
  const rng = mulberry32(42)
  for (let i = 0; i < 120; i++) {
    const sx = rng() * W, sy = rng() * hz * 0.8
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * (0.5 + rng()) + i))
    ctx.fillStyle = '#fff'
    ctx.fillRect(sx, sy, 1.5, 1.5)
  }
  ctx.globalAlpha = 1

  // sol
  const sr = Math.min(W, H) * 0.22
  const sunY = hz - sr * 0.35
  const sun = ctx.createLinearGradient(0, sunY - sr, 0, sunY + sr)
  sun.addColorStop(0, '#ffd166')
  sun.addColorStop(1, '#ff3b8d')
  ctx.save()
  circle(ctx, W / 2, sunY, sr)
  ctx.clip()
  ctx.fillStyle = sun
  ctx.fillRect(W / 2 - sr, sunY - sr, sr * 2, sr * 2)
  ctx.fillStyle = '#2a0a3a'
  for (let i = 0; i < 8; i++) {
    const yy = sunY + i * sr * 0.13 + ((t * 12) % (sr * 0.13))
    ctx.fillRect(W / 2 - sr, yy, sr * 2, 2 + i * 1.2)
  }
  ctx.restore()

  ctx.drawImage(skyline, 0, hz - skyline.height)

  // suelo con rejilla en perspectiva
  const gnd = ctx.createLinearGradient(0, hz, 0, H)
  gnd.addColorStop(0, '#12051f')
  gnd.addColorStop(1, '#05030f')
  ctx.fillStyle = gnd
  ctx.fillRect(0, hz, W, H - hz)
  ctx.strokeStyle = 'rgba(255,79,216,0.45)'
  ctx.lineWidth = 1.5
  const off = (t * 0.6) % 1
  for (let i = 0; i < 18; i++) {
    const k = (i + off) / 18
    const y = hz + (H - hz) * k * k
    ctx.globalAlpha = k
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
  }
  ctx.globalAlpha = 0.5
  for (let i = -20; i <= 20; i++) {
    ctx.beginPath()
    ctx.moveTo(W / 2 + i * 12, hz)
    ctx.lineTo(W / 2 + i * W * 0.12, H)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = 'rgba(255,79,216,0.6)'
  ctx.fillRect(0, hz - 1, W, 2)

  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.8)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, W, H)
}
