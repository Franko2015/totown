// Equipo especial del Taller: se compra una sola vez. Algunos objetos son
// necesarios para entrar en ciertas misiones de la historia.

export const ITEMS = [
  { id: 'thermal', name: 'Blindaje térmico', icon: '♨', cost: 250, needed: 'Planta Hidroeléctrica', desc: 'Reduce un 80% el daño del vapor y del fuego del escenario.' },
  { id: 'hack', name: 'Módulo de hackeo', icon: '⌬', cost: 400, needed: 'Distrito Financiero', desc: 'Captura y hackea zonas el doble de rápido.' },
  { id: 'jet', name: 'Propulsores de altura', icon: '⇪', cost: 550, needed: 'Torre Trum', desc: 'Permiten subir a la Torre. Además, el impulso se recarga un 10% antes.' },
  { id: 'drone', name: 'Dron de apoyo', icon: '✧', cost: 350, desc: 'Un pequeño dron te sigue y dispara a los enemigos cercanos.' },
  { id: 'medkit', name: 'Seguro antiembargo', icon: '✚', cost: 300, desc: 'Una vez por partida, al caer vuelves con la mitad de la vida.' },
  { id: 'reactive', name: 'Blindaje reactivo', icon: '⛉', cost: 380, desc: 'El primer golpe cada 8 segundos hace la mitad de daño.' },
  { id: 'magnet', name: 'Imán de chatarra', icon: '⊛', cost: 200, desc: '+25% de chatarra al terminar cada partida.' },
]

export const itemById = (id) => ITEMS.find((i) => i.id === id) || null

export function itemCost(it, flags = {}) {
  return Math.round(it.cost * (flags.rosaFriend ? 0.85 : 1))
}
