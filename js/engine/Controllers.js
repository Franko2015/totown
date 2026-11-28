// Fuentes de control para cada nave. Todas exponen la misma interfaz:
// moveVec() · aimStick() · firing() · dash() · emp() · device · rumble()

// Modo 1 jugador: cualquier dispositivo (teclado, ratón, último mando usado, táctil).
export class AnyController {
  constructor(input) { this.input = input; this.label = '' }
  get device() { return this.input.device }
  get mouseAim() { return this.input.device === 'kb' }
  moveVec() { return this.input.moveVec() }
  aimStick() { return this.input.aimStick() }
  firing() { return this.input.firing() }
  dash() { return this.input.dash() }
  emp() { return this.input.emp() }
  rumble(s, w, ms) { this.input.rumble(s, w, ms) }
}

// Cooperativo: teclado + ratón (y controles táctiles).
export class KeyboardController {
  constructor(input) { this.input = input; this.label = 'Teclado' }
  get device() { return this.input.touch.move.m > 0 || this.input.touch.aim.m > 0 ? 'touch' : 'kb' }
  get mouseAim() { return this.device === 'kb' }
  moveVec() {
    const k = this.input.kbMove()
    if (k.m > 0) return k
    return this.input.touch.move
  }
  aimStick() { return this.input.touch.aim.m > 0.2 ? this.input.touch.aim : null }
  firing() { return this.input.mouse.down || this.input.touch.aim.m > 0.25 }
  dash() { const i = this.input; return i.keyPressed('Space', 'ShiftLeft', 'ShiftRight') || i.touch.dash }
  emp() { const i = this.input; return i.keyPressed('KeyQ', 'KeyE') || i.mouse.rightPressed || i.touch.emp }
  rumble() {}
}

// Cooperativo: un mando concreto (por índice de la Gamepad API).
export class PadController {
  constructor(input, index) { this.input = input; this.index = index; this.label = `Mando ${index + 1}` }
  get state() { return this.input.padState(this.index) }
  get device() { return 'pad' }
  get mouseAim() { return false }
  get connected() { return !!this.state }
  moveVec() { return this.input.padMove(this.state) }
  aimStick() { return this.input.padAim(this.state) }
  firing() { return this.input.padFiring(this.state) }
  dash() { return this.input.actPressed(this.state, 'dash') }
  emp() { return this.input.actPressed(this.state, 'emp') }
  rumble(s, w, ms) { this.input.rumblePad(this.state, s, w, ms) }
}

// Descriptor serializable ('kb' | número de mando) -> controlador
export function makeController(input, dev) {
  if (dev === 'kb') return new KeyboardController(input)
  if (typeof dev === 'number') return new PadController(input, dev)
  return new AnyController(input)
}
