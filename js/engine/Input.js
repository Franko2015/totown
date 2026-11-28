// Entrada unificada: teclado + ratón, mandos (Gamepad API) y táctil.
// Cada mando conectado tiene su propio estado (para el cooperativo local) y un mapa
// de botones reasignable por modelo de mando (settings.padMaps[pad.id]).

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }

// Acciones reasignables (el movimiento y el apuntado van siempre en los sticks / cruceta)
export const ACTIONS = [
  { id: 'fire', label: 'Disparar' },
  { id: 'dash', label: 'Impulso' },
  { id: 'emp', label: 'Pulso EMP' },
  { id: 'pause', label: 'Pausa' },
  { id: 'confirm', label: 'Aceptar (menús)' },
  { id: 'back', label: 'Volver (menús)' },
]

export const DEFAULT_MAP = Object.freeze({
  fire: [PAD.RT],
  dash: [PAD.A, PAD.LB],
  emp: [PAD.RB, PAD.Y],
  pause: [PAD.START, PAD.SELECT],
  confirm: [PAD.A],
  back: [PAD.B],
})

const BUTTON_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'L3', 'R3', '↑', '↓', '←', '→', 'HOME']
export function buttonName(i, standard = true) {
  return standard && BUTTON_NAMES[i] ? BUTTON_NAMES[i] : `Botón ${i}`
}

const ZERO = Object.freeze({ x: 0, y: 0, m: 0 })
const NAV_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const BLOCK_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'Backspace'])

function stick(x, y, dz = 0.2) {
  const m = Math.hypot(x, y)
  if (m < dz) return ZERO
  const nm = Math.min(1, (m - dz) / (1 - dz))
  return { x: (x / m) * nm, y: (y / m) * nm, m: nm }
}

function padActive(p) {
  for (const b of p.buttons) if (b && (b.pressed || b.value > 0.5)) return true
  for (let i = 0; i < Math.min(4, p.axes.length); i++) if (Math.abs(p.axes[i]) > 0.5) return true
  return false
}

const norm = (x, y) => { const m = Math.hypot(x, y); return { x: x / m, y: y / m, m: 1 } }

export default class Input {
  constructor(canvas) {
    this.canvas = canvas
    this.keys = new Set()
    this.pressed = new Set()
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, down: false, rightPressed: false }
    this.pads = new Map() // index -> estado
    this.primary = null // estado del último mando usado (menús y modo 1 jugador)
    this.padIndex = -1
    this.device = 'kb'
    this.listeners = []
    this.touch = { move: ZERO, aim: ZERO, dash: false, emp: false, pause: false }
    this.settings = { vibration: true, autoFire: true }
    this.padMaps = {}
    this.padNav = null
    this._navHeld = null
    this._navT = 0
    this.anyPadPress = false
    this.capture = null
    this._bind()
  }

  // compatibilidad: datos del mando principal
  get pad() { return this.primary ? this.primary.pad : null }
  get ls() { return this.primary ? this.primary.ls : ZERO }
  get rs() { return this.primary ? this.primary.rs : ZERO }

  onDevice(fn) { this.listeners.push(fn) }

  setDevice(d) {
    if (this.device === d) return
    this.device = d
    document.body.dataset.input = d
    for (const fn of this.listeners) fn(d)
  }

  mapFor(id) {
    const m = (id && this.padMaps && this.padMaps[id]) || null
    return m ? { ...DEFAULT_MAP, ...m } : DEFAULT_MAP
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      const t = e.target
      if (t && t.tagName === 'INPUT' && t.type === 'text') {
        if (e.code === 'Enter' || e.code === 'Escape') { t.blur(); e.preventDefault() }
        return
      }
      if (!this.keys.has(e.code) || (e.repeat && NAV_KEYS.has(e.code))) this.pressed.add(e.code)
      this.keys.add(e.code)
      this.setDevice('kb')
      if (BLOCK_KEYS.has(e.code)) e.preventDefault()
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false })

    window.addEventListener('mousemove', (e) => {
      const dx = e.clientX - this.mouse.x, dy = e.clientY - this.mouse.y
      this.mouse.x = e.clientX
      this.mouse.y = e.clientY
      if (dx * dx + dy * dy > 9) this.setDevice('kb')
    })
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouse.down = true
      if (e.button === 2) this.mouse.rightPressed = true
      this.setDevice('kb')
    })
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.down = false })
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    // Mandos: guardar referencias de los eventos (respaldo para navegadores que no
    // actualizan getGamepads() hasta recibir el evento, p.ej. Firefox/Safari)
    this.eventPads = new Map()
    window.addEventListener('gamepadconnected', (e) => {
      this.eventPads.set(e.gamepad.index, e.gamepad)
      this.padIndex = e.gamepad.index
    })
    window.addEventListener('gamepaddisconnected', (e) => {
      this.eventPads.delete(e.gamepad.index)
      if (this.padIndex === e.gamepad.index) this.padIndex = -1
    })

    this._bindTouch()
  }

  // Lista de mandos conectados; nunca lanza (getGamepads() puede lanzar SecurityError
  // si la página está en un iframe sin permiso "gamepad", lo que congelaría el bucle)
  _readPads() {
    let list = []
    try {
      if (navigator.getGamepads) list = navigator.getGamepads() || []
      else if (navigator.webkitGetGamepads) list = navigator.webkitGetGamepads() || []
    } catch (e) {
      list = []
    }
    const out = []
    for (const p of list) if (p && p.connected !== false && p.buttons && p.buttons.length) out.push(p)
    if (!out.length) for (const p of this.eventPads.values()) if (p && p.connected !== false) out.push(p)
    return out
  }

  _bindTouch() {
    const setupStick = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      const knob = el.querySelector('.joy-knob')
      let touchId = null
      const move = (t) => {
        const r = el.getBoundingClientRect()
        const max = r.width / 2
        let dx = (t.clientX - (r.left + max)) / max
        let dy = (t.clientY - (r.top + max)) / max
        const m = Math.hypot(dx, dy)
        if (m > 1) { dx /= m; dy /= m }
        this.touch[key] = stick(dx, dy, 0.12)
        if (knob) knob.style.transform = `translate(${dx * max * 0.6}px, ${dy * max * 0.6}px)`
      }
      el.addEventListener('touchstart', (e) => {
        e.preventDefault()
        this.setDevice('touch')
        const t = e.changedTouches[0]
        touchId = t.identifier
        move(t)
      }, { passive: false })
      el.addEventListener('touchmove', (e) => {
        e.preventDefault()
        for (const t of e.changedTouches) if (t.identifier === touchId) move(t)
      }, { passive: false })
      const end = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier !== touchId) continue
          touchId = null
          this.touch[key] = ZERO
          if (knob) knob.style.transform = ''
        }
      }
      el.addEventListener('touchend', end)
      el.addEventListener('touchcancel', end)
    }
    setupStick('joyLeft', 'move')
    setupStick('joyRight', 'aim')

    const btn = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener('touchstart', (e) => { e.preventDefault(); this.setDevice('touch'); this.touch[key] = true }, { passive: false })
    }
    btn('tDash', 'dash')
    btn('tEmp', 'emp')
    btn('tPause', 'pause')

    window.addEventListener('touchstart', () => this.setDevice('touch'), { passive: true })
  }

  // ---------- por frame ----------
  update(dt) {
    const list = this._readPads()
    const seen = new Set()
    let active = null
    for (const p of list) {
      seen.add(p.index)
      let s = this.pads.get(p.index)
      if (!s || s.id !== p.id) {
        s = { index: p.index, id: p.id, pad: p, btn: [], prev: [], val: [], ls: ZERO, rs: ZERO, standard: p.mapping === 'standard', map: DEFAULT_MAP }
        this.pads.set(p.index, s)
      }
      s.pad = p
      s.standard = p.mapping === 'standard' || p.mapping === ''
      s.map = this.mapFor(p.id)
      s.prev = s.btn
      s.val = p.buttons.map((b) => (b ? b.value || (b.pressed ? 1 : 0) : 0))
      s.btn = p.buttons.map((b) => !!b && (b.pressed || b.value > 0.5))
      s.ls = stick(p.axes[0] || 0, p.axes[1] || 0)
      s.rs = stick(p.axes[2] || 0, p.axes[3] || 0)
      s.press = s.btn.some((b, i) => b && !s.prev[i])
      if (!active && p.index !== this.padIndex && padActive(p)) active = s
    }
    for (const k of [...this.pads.keys()]) if (!seen.has(k)) this.pads.delete(k)

    // Mando principal: el que el jugador esté tocando (evita quedarse con un mando virtual en el índice 0)
    let prim = active || this.pads.get(this.padIndex) || null
    if (!prim && this.pads.size) prim = [...this.pads.values()].find((s) => padActive(s.pad)) || this.pads.values().next().value
    const switched = !!prim && (!this.primary || prim.index !== this.primary.index)
    this.primary = prim
    this.padIndex = prim ? prim.index : -1
    if (switched) prim.prev = [] // la pulsación que lo activó cuenta

    this.anyPadPress = false
    for (const s of this.pads.values()) {
      if (s.press || s.ls.m > 0.35 || s.rs.m > 0.35) this.setDevice('pad')
      if (s.press) this.anyPadPress = true
    }

    // captura de botón para reasignar
    if (this.capture) {
      for (const s of this.pads.values()) {
        const i = s.btn.findIndex((b, k) => b && !s.prev[k])
        if (i >= 0) {
          const cb = this.capture
          this.capture = null
          this.consumeAll()
          cb(s, i)
          break
        }
      }
    }

    // navegación de menú con repetición al mantener (cruceta / stick)
    let held = null
    const s = prim
    if (s) {
      if (s.btn[PAD.UP]) held = 'up'
      else if (s.btn[PAD.DOWN]) held = 'down'
      else if (s.btn[PAD.LEFT]) held = 'left'
      else if (s.btn[PAD.RIGHT]) held = 'right'
      else if (s.ls.m > 0.5) {
        held = Math.abs(s.ls.x) > Math.abs(s.ls.y) ? (s.ls.x > 0 ? 'right' : 'left') : (s.ls.y > 0 ? 'down' : 'up')
      }
    }
    this.padNav = null
    if (held !== this._navHeld) {
      this._navHeld = held
      this._navT = 0.4
      this.padNav = held
    } else if (held) {
      this._navT -= dt
      if (this._navT <= 0) { this._navT = 0.11; this.padNav = held }
    }
  }

  endFrame() {
    this.pressed.clear()
    this.mouse.rightPressed = false
    this.touch.dash = this.touch.emp = this.touch.pause = false
  }

  // Marca todo lo pulsado en este frame como consumido (evita dobles acciones UI/juego)
  consumeAll() {
    this.pressed.clear()
    for (const s of this.pads.values()) s.prev = s.btn.slice()
    this.padNav = null
    this.mouse.rightPressed = false
    this.touch.dash = this.touch.emp = this.touch.pause = false
  }

  // ---------- consultas por mando ----------
  padList() { return [...this.pads.values()] }
  padState(index) { return this.pads.get(index) || null }

  actDown(s, action) {
    if (!s) return false
    const list = s.map[action] || []
    for (const i of list) if (s.btn[i] || (action === 'fire' && s.val[i] > 0.3)) return true
    return false
  }

  actPressed(s, action) {
    if (!s) return false
    const list = s.map[action] || []
    for (const i of list) if (s.btn[i] && !s.prev[i]) return true
    return false
  }

  // movimiento / apuntado de un mando concreto
  padMove(s) {
    if (!s) return ZERO
    if (s.ls.m > 0) return s.ls
    let x = 0, y = 0
    if (s.btn[PAD.LEFT]) x -= 1
    if (s.btn[PAD.RIGHT]) x += 1
    if (s.btn[PAD.UP]) y -= 1
    if (s.btn[PAD.DOWN]) y += 1
    return x || y ? norm(x, y) : ZERO
  }

  padAim(s) { return s && s.rs.m > 0.25 ? s.rs : null }

  padFiring(s) { return !!s && (this.actDown(s, 'fire') || (this.settings.autoFire && s.rs.m > 0.5)) }

  kbMove() {
    let x = 0, y = 0
    if (this.keyDown('KeyA', 'ArrowLeft')) x -= 1
    if (this.keyDown('KeyD', 'ArrowRight')) x += 1
    if (this.keyDown('KeyW', 'ArrowUp')) y -= 1
    if (this.keyDown('KeyS', 'ArrowDown')) y += 1
    return x || y ? norm(x, y) : ZERO
  }

  rumblePad(s, strong = 0.5, weak = 0.5, ms = 120) {
    if (!this.settings.vibration || !s || !s.pad) return
    const act = s.pad.vibrationActuator
    if (act && act.playEffect) {
      act.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {})
    }
  }

  keyDown(...codes) { for (const c of codes) if (this.keys.has(c)) return true; return false }
  keyPressed(...codes) { for (const c of codes) if (this.pressed.has(c)) return true; return false }
  padDown(i) { return !!this.primary && !!this.primary.btn[i] }
  padPressed(i) { return !!this.primary && !!this.primary.btn[i] && !this.primary.prev[i] }

  // ---------- acciones de juego (modo 1 jugador: cualquier dispositivo) ----------
  moveVec() {
    const k = this.kbMove()
    if (k.m > 0) return k
    const p = this.padMove(this.primary)
    if (p.m > 0) return p
    if (this.touch.move.m > 0) return this.touch.move
    return ZERO
  }

  aimStick() {
    const a = this.padAim(this.primary)
    if (a) return a
    if (this.touch.aim.m > 0.2) return this.touch.aim
    return null
  }

  firing() {
    return this.mouse.down || this.padFiring(this.primary) || this.touch.aim.m > 0.25
  }

  dash() {
    return this.keyPressed('Space', 'ShiftLeft', 'ShiftRight') || this.actPressed(this.primary, 'dash') || this.touch.dash
  }

  emp() {
    return this.keyPressed('KeyQ', 'KeyE') || this.mouse.rightPressed || this.actPressed(this.primary, 'emp') || this.touch.emp
  }

  pause() {
    if (this.keyPressed('Escape', 'KeyP') || this.touch.pause) return true
    for (const s of this.pads.values()) if (this.actPressed(s, 'pause')) return true
    return false
  }

  // ---------- acciones de menú ----------
  menuDir() {
    if (this.keyPressed('ArrowUp', 'KeyW')) return 'up'
    if (this.keyPressed('ArrowDown', 'KeyS')) return 'down'
    if (this.keyPressed('ArrowLeft', 'KeyA')) return 'left'
    if (this.keyPressed('ArrowRight', 'KeyD')) return 'right'
    return this.padNav
  }
  confirm() { return this.keyPressed('Enter', 'NumpadEnter', 'Space') || this.actPressed(this.primary, 'confirm') }
  back() { return this.keyPressed('Escape', 'Backspace') || this.actPressed(this.primary, 'back') }
  padPause() { return this.actPressed(this.primary, 'pause') }

  rumble(strong = 0.5, weak = 0.5, ms = 120) {
    if (this.device !== 'pad') return
    this.rumblePad(this.primary, strong, weak, ms)
  }
}
