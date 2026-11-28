export const DIFFICULTIES = [
  {
    id: 'easy', name: 'Recluta',
    desc: 'Para disfrutar la historia. Enemigos más débiles, menos daño y te regeneras poco a poco.',
    enemyHp: 0.7, enemyDmg: 0.55, spawn: 0.8, bulletSpeed: 0.85, fireRate: 0.8, score: 0.6, regen: 0.6,
  },
  {
    id: 'normal', name: 'Piloto',
    desc: 'La experiencia pensada. Un reto justo.',
    enemyHp: 1, enemyDmg: 1, spawn: 1, bulletSpeed: 1, fireRate: 1, score: 1, regen: 0,
  },
  {
    id: 'hard', name: 'Veterano',
    desc: 'Más enemigos, más rápidos y más duros. Para quien ya conoce los jefes.',
    enemyHp: 1.3, enemyDmg: 1.35, spawn: 1.2, bulletSpeed: 1.12, fireRate: 1.15, score: 1.5, regen: 0,
  },
  {
    id: 'nightmare', name: 'Pesadilla',
    desc: 'Sin piedad. Se desbloquea al terminar la historia.',
    enemyHp: 1.65, enemyDmg: 1.8, spawn: 1.45, bulletSpeed: 1.25, fireRate: 1.3, score: 2.2, regen: 0, locked: true,
  },
]

export function getDifficulty(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1]
}
