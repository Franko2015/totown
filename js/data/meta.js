// Progresión entre partidas: la Chatarra se gana al terminar cualquier partida
// y se gasta en el Taller en mejoras permanentes del Chispa-7.

export const SCRAP_ICON = '⚙'

export const META_UPGRADES = [
  { id: 'hull', name: 'Casco reforzado', icon: '⛨', max: 5, cost: 60, step: 1.5, desc: '+10 de vida máxima por nivel.', apply: (p, n) => { p.maxHp += 10 * n; p.hp = p.maxHp } },
  { id: 'cannon', name: 'Cañones calibrados', icon: '✹', max: 5, cost: 80, step: 1.6, desc: '+5% de daño por nivel.', apply: (p, n) => { p.damage *= 1 + 0.05 * n } },
  { id: 'trigger', name: 'Gatillo rápido', icon: '≫', max: 4, cost: 90, step: 1.6, desc: '+4% de cadencia de disparo por nivel.', apply: (p, n) => { p.fireCd *= 1 - 0.04 * n } },
  { id: 'engine', name: 'Motores', icon: '➤', max: 4, cost: 50, step: 1.5, desc: '+3% de velocidad por nivel.', apply: (p, n) => { p.speed *= 1 + 0.03 * n } },
  { id: 'magnet', name: 'Recolector', icon: '⊕', max: 3, cost: 40, step: 1.6, desc: '+20% de alcance del imán de cristales por nivel.', apply: (p, n) => { p.magnet *= 1 + 0.2 * n } },
  { id: 'capacitor', name: 'Condensador EMP', icon: 'ϟ', max: 3, cost: 70, step: 1.7, desc: 'Empiezas con más EMP y se carga un 10% más rápido por nivel.', apply: (p, n) => { p.empGain *= 1 + 0.1 * n; p.emp = Math.min(p.empMax, p.emp + 20 * n) } },
  { id: 'thruster', name: 'Inyectores', icon: '⇶', max: 3, cost: 70, step: 1.7, desc: 'El impulso se recarga un 8% antes por nivel.', apply: (p, n) => { p.dashCd *= 1 - 0.08 * n } },
  { id: 'scope', name: 'Mira láser', icon: '◎', max: 3, cost: 90, step: 1.8, desc: '+3% de probabilidad de crítico por nivel.', apply: (p, n) => { p.crit += 0.03 * n } },
  { id: 'salvage', name: 'Desguace', icon: SCRAP_ICON, max: 3, cost: 120, step: 2, desc: '+15% de Chatarra al final de cada partida por nivel.', apply: () => {} },
]

export function metaCost(u, level) {
  return Math.round(u.cost * Math.pow(u.step, level))
}

export function applyMeta(player, levels) {
  for (const u of META_UPGRADES) {
    const n = levels[u.id] || 0
    if (n > 0) u.apply(player, n)
  }
}

// Chatarra ganada por una partida
export function scrapForRun({ score = 0, kills = 0, wave = 0, victory = false, rank = null, daily = false }, levels = {}) {
  let v = score / 250 + kills / 6 + wave * 3
  if (victory) v += 40 + ({ S: 40, A: 25, B: 12, C: 5 }[rank] || 0)
  if (daily) v *= 1.25
  v *= 1 + 0.15 * (levels.salvage || 0)
  return Math.max(1, Math.round(v))
}
