import { shuffle } from '../engine/util.js'

// Mejoras que se eligen al subir de nivel (1 de 3).
export const UPGRADES = [
  { id: 'damage', name: 'Potencia', icon: '✹', max: 8, w: 1.2, desc: '+15% de daño en cada disparo.', apply: (p) => { p.damage *= 1.15 } },
  { id: 'firerate', name: 'Cadencia', icon: '≫', max: 6, w: 1.2, desc: 'Disparas un 15% más rápido.', apply: (p) => { p.fireCd *= 0.85 } },
  { id: 'multishot', name: 'Multicañón', icon: '⋔', max: 4, w: 1, desc: '+1 proyectil por disparo, en abanico (cada bala hace algo menos de daño).', apply: (p) => { p.projectiles += 1; p.damage *= 0.82 } },
  { id: 'pierce', name: 'Perforación', icon: '➶', max: 3, w: 0.9, desc: 'Tus balas atraviesan +1 enemigo.', apply: (p) => { p.pierce += 1 } },
  { id: 'ricochet', name: 'Rebote', icon: '↯', max: 2, w: 0.7, desc: 'Tus balas rebotan en paredes y obstáculos.', apply: (p) => { p.bounce += 1 } },
  { id: 'crit', name: 'Ojo de halcón', icon: '◎', max: 5, w: 0.9, desc: '+8% de probabilidad de crítico (daño x2,5).', apply: (p) => { p.crit += 0.08 } },
  { id: 'armor', name: 'Blindaje', icon: '⛨', max: 6, w: 1.1, desc: '+25 de vida máxima y te cura 25.', apply: (p) => { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25) } },
  { id: 'speed', name: 'Propulsores', icon: '➤', max: 4, w: 0.8, desc: '+8% de velocidad de movimiento.', apply: (p) => { p.speed *= 1.08 } },
  { id: 'regen', name: 'Nanobots', icon: '✚', max: 3, w: 0.8, desc: 'Regeneras 1 de vida por segundo.', apply: (p) => { p.regen += 1 } },
  { id: 'magnet', name: 'Imán', icon: '⊕', max: 3, w: 0.6, desc: 'Atraes la experiencia desde mucho más lejos.', apply: (p) => { p.magnet *= 1.6 } },
  { id: 'dash', name: 'Impulso cuántico', icon: '⇶', max: 3, w: 0.8, desc: 'El impulso se recarga un 25% antes y daña a lo que atraviesas.', apply: (p) => { p.dashCd *= 0.75; p.dashDamage += 30 } },
  { id: 'emp', name: 'Batería EMP', icon: 'ϟ', max: 3, w: 0.7, desc: 'El EMP se carga un 35% más rápido y es más grande.', apply: (p) => { p.empGain *= 1.35; p.empRadius *= 1.15 } },
  { id: 'orbital', name: 'Escudo orbital', icon: '❂', max: 3, w: 0.8, desc: 'Un orbe gira a tu alrededor: daña enemigos y bloquea balas.', apply: (p) => { p.orbitals += 1 } },
  { id: 'explosive', name: 'Munición explosiva', icon: '✺', max: 3, w: 0.8, desc: 'Tus balas explotan al impactar y dañan en área.', apply: (p) => { p.explosive += 1 } },
  { id: 'vamp', name: 'Sifón', icon: '♥', max: 3, w: 0.7, desc: 'Recuperas 2 de vida por cada eliminación.', apply: (p) => { p.lifesteal += 2 } },
  { id: 'velocity', name: 'Cañón Gauss', icon: '➵', max: 2, w: 0.6, desc: 'Balas un 30% más rápidas y con más alcance.', apply: (p) => { p.bulletSpeed *= 1.3; p.bulletLife *= 1.15 } },
]

const REPAIR = { id: 'repair', name: 'Reparación total', icon: '♻', max: Infinity, desc: 'Restaura toda tu vida.', apply: (p) => { p.hp = p.maxHp } }

export function getUpgrade(id) {
  return UPGRADES.find((u) => u.id === id) || (id === 'repair' ? REPAIR : null)
}

export function rollUpgrades(player, n = 3) {
  const pool = UPGRADES.filter((u) => (player.upgrades[u.id] || 0) < u.max)
  const picks = []
  const bag = shuffle(pool.slice())
  // Muestreo ponderado sin repetición
  while (picks.length < n && bag.length) {
    let total = 0
    for (const u of bag) total += u.w
    let r = Math.random() * total
    let idx = 0
    for (; idx < bag.length; idx++) { r -= bag[idx].w; if (r <= 0) break }
    picks.push(bag.splice(Math.min(idx, bag.length - 1), 1)[0])
  }
  while (picks.length < n) picks.push(REPAIR)
  return picks
}

export function applyUpgrade(player, id) {
  const u = getUpgrade(id)
  if (!u) return
  u.apply(player)
  if (id !== 'repair') player.upgrades[id] = (player.upgrades[id] || 0) + 1
}
