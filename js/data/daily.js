import { mulberry32 } from '../engine/util.js'
import { UPGRADES } from './upgrades.js'

// Reto diario: misma arena, mismas reglas y mismas mejoras iniciales para todos
// los jugadores del mundo durante un día (UTC). Sin mejoras del Taller.

export const MODIFIERS = [
  { id: 'glass', name: 'Cañón de cristal', icon: '◇', desc: '+50% de daño, −40% de vida máxima.' },
  { id: 'swarm', name: 'Enjambre', icon: '⁂', desc: '+40% de enemigos.' },
  { id: 'fastShots', name: 'Balas veloces', icon: '➵', desc: 'Las balas enemigas van un 30% más rápido.' },
  { id: 'noHeal', name: 'Sin botiquines', icon: '✕', desc: 'Los enemigos no sueltan curación.' },
  { id: 'bossRush', name: 'Desfile de jefes', icon: '♛', desc: 'Un jefe cada 3 oleadas en vez de cada 5.' },
  { id: 'richXp', name: 'Fiebre de cristales', icon: '◆', desc: '+50% de experiencia.' },
  { id: 'armored', name: 'Blindados', icon: '⛨', desc: 'Los enemigos tienen un 40% más de vida.' },
  { id: 'overcharge', name: 'Sobrecarga', icon: 'ϟ', desc: 'El EMP se carga el doble de rápido.' },
  { id: 'frenzy', name: 'Frenesí', icon: '≫', desc: 'Disparas un 30% más rápido, pero te mueves un 10% más lento.' },
]

const THEME_POOL = ['arena', 'suburbios', 'mercado', 'planta', 'financiero', 'torre']

export function todayUTC(d = new Date()) {
  return d.toISOString().slice(0, 10)
}

function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

export function dailyChallenge(date = todayUTC()) {
  const seed = hashStr('tibocs-daily-' + date)
  const rng = mulberry32(seed)
  const pickN = (arr, n) => {
    const bag = arr.slice()
    const out = []
    while (out.length < n && bag.length) out.push(bag.splice(Math.floor(rng() * bag.length), 1)[0])
    return out
  }
  const mods = pickN(MODIFIERS, 2)
  const theme = THEME_POOL[Math.floor(rng() * THEME_POOL.length)]
  const starts = pickN(UPGRADES.filter((u) => u.max >= 2), 2).map((u) => u.id)
  return { date, seed, theme, arenaSeed: (seed % 9973) + 1, mods: mods.map((m) => m.id), modDefs: mods, starts, diff: 'normal' }
}
