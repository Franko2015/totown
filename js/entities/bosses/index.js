import Recolector from './Recolector.js'
import { Volt, Ohm } from './Gemelas.js'
import Hidra from './Hidra.js'
import Spectra from './Spectra.js'
import Trum from './Trum.js'
import Grua from './Grua.js'
import Clausula from './Clausula.js'
import Ancla from './Ancla.js'
import { Locomotora, Vagon } from './Expreso.js'
import TrumCloud from './TrumCloud.js'
import { clamp, rand } from '../../engine/util.js'

export const BOSS_INFO = {
  recolector: { name: 'EL RECOLECTOR', title: 'Máquina de embargos de TrumCorp' },
  gemelas: { name: 'GEMELAS VOLTIO', title: 'Hermanas del cortocircuito' },
  hidra: { name: 'NÚCLEO HIDRA', title: 'IA de la red eléctrica' },
  spectra: { name: 'SPECTRA', title: 'Jefa de seguridad de TrumCorp' },
  trum: { name: 'CARLITOS TRUM', title: 'Dueño y CEO de TrumCorp' },
  grua: { name: 'LA DEMOLEDORA', title: 'Grúa de demolición con mal carácter' },
  clausula: { name: 'NOTARIA CLÁUSULA', title: 'Experta en letra pequeña' },
  ancla: { name: 'ALMIRANTE ANCLA', title: 'Submarino con sombrero caro' },
  expreso: { name: 'EXPRESO TRUM', title: 'Tren blindado sin frenos' },
  cloud: { name: 'TRUMCLOUD', title: 'La nube que lo controla todo' },
}

export const BOSS_ORDER = ['recolector', 'grua', 'gemelas', 'clausula', 'hidra', 'ancla', 'expreso', 'spectra', 'trum', 'cloud']

export function spawnBoss(game, id) {
  const p = game.player
  const W = game.world.w, H = game.world.h
  let x, y
  if (id === 'hidra') {
    x = W / 2
    y = H / 2
    for (const q of game.players || [p]) {
      const d = Math.hypot(q.x - x, q.y - y)
      if (d < 320) {
        const a = d > 1 ? Math.atan2(q.y - y, q.x - x) : Math.PI / 2
        q.x = x + Math.cos(a) * 340
        q.y = y + Math.sin(a) * 340
      }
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
    case 'grua': group = [new Grua(game, x, y)]; break
    case 'clausula': group = [new Clausula(game, x, y)]; break
    case 'ancla': group = [new Ancla(game, x, y)]; break
    case 'cloud': group = [new TrumCloud(game, x, y)]; break
    case 'expreso': {
      const loco = new Locomotora(game, x, y)
      group = [loco]
      let ahead = loco
      for (let i = 0; i < 4; i++) {
        const w = new Vagon(game, x - (i + 1) * 76, y, ahead, i)
        loco.wagons.push(w)
        group.push(w)
        ahead = w
      }
      break
    }
    default: group = [new Recolector(game, x, y)]
  }
  for (const b of group) game.bosses.push(b)
  game.bossGroup = { id, name: BOSS_INFO[id].name, title: BOSS_INFO[id].title, members: group }
  return group
}
