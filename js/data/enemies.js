// Tipos de enemigos de TrumCorp. Daños son base (se multiplican por la dificultad).
export const ENEMIES = {
  grunt: { name: 'Dron cobrador', r: 15, hp: 34, speed: 118, dmg: 12, xp: 3, score: 10, color: '#ffb347', behavior: 'chase' },
  runner: { name: 'Corredor', r: 11, hp: 18, speed: 210, dmg: 9, xp: 2, score: 12, color: '#ff5d73', behavior: 'zigzag', knock: 1.4 },
  tank: { name: 'Blindado', r: 25, hp: 160, speed: 70, dmg: 22, xp: 9, score: 40, color: '#6c8cff', behavior: 'tank', fire: 2.8, bulletSpeed: 250, bulletDmg: 16, knock: 0.25 },
  shooter: { name: 'Artillero', r: 14, hp: 38, speed: 150, dmg: 10, xp: 5, score: 20, color: '#4dd6ff', behavior: 'orbit', range: 330, fire: 2.4, bulletSpeed: 290, bulletDmg: 10 },
  kamikaze: { name: 'Kamikaze', r: 13, hp: 26, speed: 185, dmg: 28, xp: 4, score: 18, color: '#ff8a00', behavior: 'kamikaze' },
  sniper: { name: 'Francotirador', r: 14, hp: 48, speed: 115, dmg: 10, xp: 6, score: 28, color: '#c77dff', behavior: 'sniper', range: 520, fire: 3.6, bulletSpeed: 900, bulletDmg: 20 },
  splitter: { name: 'Divisor', r: 21, hp: 85, speed: 92, dmg: 15, xp: 6, score: 25, color: '#5cf08a', behavior: 'chase', split: 'mini', knock: 0.5 },
  mini: { name: 'Fragmento', r: 9, hp: 12, speed: 195, dmg: 7, xp: 1, score: 5, color: '#b6ffb0', behavior: 'zigzag', knock: 1.5 },
  mortar: { name: 'Mortero', r: 16, hp: 46, speed: 95, dmg: 10, xp: 5, score: 22, color: '#e0a050', behavior: 'mortar', range: 430, fire: 3.4, knock: 0.6 },
  clone: { name: 'Eco', r: 22, hp: 70, speed: 170, dmg: 12, xp: 2, score: 15, color: '#c77dff', behavior: 'clone', range: 300, fire: 1.5, bulletSpeed: 360, bulletDmg: 10 },
}
