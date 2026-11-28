import Recolector from './Recolector.js'
import { Volt, Ohm } from './Gemelas.js'
import Hidra from './Hidra.js'
import Spectra from './Spectra.js'
import Trum from './Trum.js'
import { clamp, rand } from '../../engine/util.js'

export const BOSS_INFO = {
  recolector: { name: 'EL RECOLECTOR', title: 'Máquina de embargos de TrumCorp' },
  gemelas: { name: 'GEMELAS VOLTIO', title: 'Hermanas del cortocircuito' },
  hidra: { name: 'NÚCLEO HIDRA', title: 'IA de la red eléctrica' },
  spectra: { name: 'SPECTRA', title: 'Jefa de seguridad de TrumCorp' },
  trum: { name: 'CARLITOS TRUM', title: 'Dueño y CEO de TrumCorp' },
}

export const BOSS_ORDER = ['recolector', 'gemelas', 'hidra', 'spectra', 'trum']

export function spawnBoss(game, id) {
  const p = game.player
  const W = game.world.w, H = game.world.h
  let x, y
  if (id === 'hidra') {
    x = W / 2
    y = H / 2
    const d = Math.hypot(p.x - x, p.y - y)
    if (d < 320) {
      const a = d > 1 ? Math.atan2(p.y - y, p.x - x) : Math.PI / 2
      p.x = x + Math.cos(a) * 340
      p.y = y + Math.sin(a) * 340
    }
  } else {
    const a = Math.atan2(H / 2 - p.y, W / 2 - p.x) + rand(-0.6, 0.6)
    x = clamp(p.x + Math.cos(a) * 480, 140, W - 140)
    y = clamp(p.y + Math.sin(a) * 480, 140, H - 140)
  }

  let group
  switch (id) {
    case 'recolector': group = [new Recolector(game, x, y)]; break
    case 'gemelas': {
      const v = new Volt(game, x - 120, y)
      const o = new Ohm(game, x + 120, y)
      v.twin = o
      o.twin = v
      group = [v, o]
      break
    }
    case 'hidra': group = [new Hidra(game, x, y)]; break
    case 'spectra': group = [new Spectra(game, x, y)]; break
    case 'trum': group = [new Trum(game, x, y)]; break
    default: group = [new Recolector(game, x, y)]
  }
  for (const b of group) game.bosses.push(b)
  game.bossGroup = { id, name: BOSS_INFO[id].name, title: BOSS_INFO[id].title, members: group }
  return group
}
