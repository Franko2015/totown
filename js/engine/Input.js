// Entrada unificada: teclado + ratón, mando (Gamepad API, mapeo estándar) y táctil.

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }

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

export default class Input {
  constructor(canvas) {
    this.canvas = canvas
    this.keys = new Set()
    this.pressed = new Set()
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, down: false, rightPressed: false }
    this.pad = null
    this.padIndex = -1
    this.btn = []
    this.prevBtn = []
    this.ls = ZERO
    this.rs = ZERO
    this.lt = 0
    this.rt = 0
    this.device = 'kb'
    this.listeners = []
    this.touch = { move: ZERO, aim: ZERO, dash: false, emp: false, pause: false }
    this.settings = { vibration: true, autoFire: true }
    this.padNav = null
    this._navHeld = null
    this._navT = 0
    this.anyPadPress = false
    this._bind()
  }

  onDevice(fn) { this.listeners.push(fn) }

  setDevice(d) {
    if (this.device === d) return
    this.device = d
    document.body.dataset.input = d
    for (const fn of this.listeners) fn(d)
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
    const pads = this._readPads()
    let pad = null
    // Usa el mando que el jugador esté tocando (evita quedarse con un mando virtual/fantasma en el índice 0)
    for (const p of pads) {
      if (p.index !== this.padIndex && padActive(p)) { pad = p; this.padIndex = p.index; break }
    }
    if (!pad) pad = pads.find((p) => p.index === this.padIndex) || null
    if (!pad && pads.length) { pad = pads.find(padActive) || pads[0]; this.padIndex = pad.index }
    if (!pad) this.padIndex = -1
    const switched = !!pad && (!this.pad || pad.index !== this.pad.index)
    this.pad = pad
    this.prevBtn = switched ? [] : this.btn
    this.anyPadPress = false
    if (pad) {
      this.btn = pad.buttons.map((b) => b.pressed || b.value > 0.5)
      this.lt = pad.buttons[6] ? pad.buttons[6].value : 0
      this.rt = pad.buttons[7] ? pad.buttons[7].value : 0
      this.ls = stick(pad.axes[0] || 0, pad.axes[1] || 0)
      this.rs = stick(pad.axes[2] || 0, pad.axes[3] || 0)
      this.anyPadPress = this.btn.some((b, i) => b && !this.prevBtn[i])
      if (this.anyPadPress || this.ls.m > 0.35 || this.rs.m > 0.35) this.setDevice('pad')
    } else {
      this.btn = []
      this.ls = ZERO
      this.rs = ZERO
      this.lt = this.rt = 0
    }

    // navegación de menú con repetición al mantener (cruceta / stick)
    let held = null
    if (pad) {
      if (this.btn[PAD.UP]) held = 'up'
      else if (this.btn[PAD.DOWN]) held = 'down'
      else if (this.btn[PAD.LEFT]) held = 'left'
      else if (this.btn[PAD.RIGHT]) held = 'right'
      else if (this.ls.m > 0.5) {
        held = Math.abs(this.ls.x) > Math.abs(this.ls.y) ? (this.ls.x > 0 ? 'right' : 'left') : (this.ls.y > 0 ? 'down' : 'up')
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
    this.prevBtn = this.btn.slice()
    this.padNav = null
    this.mouse.rightPressed = false
    this.touch.dash = this.touch.emp = this.touch.pause = false
  }

  keyDown(...codes) { for (const c of codes) if (this.keys.has(c)) return true; return false }
  keyPressed(...codes) { for (const c of codes) if (this.pressed.has(c)) return true; return false }
  padDown(i) { return !!this.btn[i] }
  padPressed(i) { return !!this.btn[i] && !this.prevBtn[i] }

  // ---------- acciones de juego ----------
  moveVec() {
    let x = 0, y = 0
    if (this.keyDown('KeyA', 'ArrowLeft')) x -= 1
    if (this.keyDown('KeyD', 'ArrowRight')) x += 1
    if (this.keyDown('KeyW', 'ArrowUp')) y -= 1
    if (this.keyDown('KeyS', 'ArrowDown')) y += 1
    if (x || y) { const m = Math.hypot(x, y); return { x: x / m, y: y / m, m: 1 } }
    if (this.ls.m > 0) return this.ls
    if (this.pad) {
      if (this.btn[PAD.LEFT]) x -= 1
      if (this.btn[PAD.RIGHT]) x += 1
      if (this.btn[PAD.UP]) y -= 1
      if (this.btn[PAD.DOWN]) y += 1
      if (x || y) { const m = Math.hypot(x, y); return { x: x / m, y: y / m, m: 1 } }
    }
    if (this.touch.move.m > 0) return this.touch.move
    return ZERO
  }

  aimStick() {
    if (this.rs.m > 0.25) return this.rs
    if (this.touch.aim.m > 0.2) return this.touch.aim
    return null
  }

  firing() {
    return this.mouse.down || this.rt > 0.3 || (this.settings.autoFire && this.rs.m > 0.5) || this.touch.aim.m > 0.25
  }

  dash() {
    return this.keyPressed('Space', 'ShiftLeft', 'ShiftRight') || this.padPressed(PAD.A) || this.padPressed(PAD.LB) || this.touch.dash
  }

  emp() {
    return this.keyPressed('KeyQ', 'KeyE') || this.mouse.rightPressed || this.padPressed(PAD.RB) || this.padPressed(PAD.Y) || this.touch.emp
  }

  pause() {
    return this.keyPressed('Escape', 'KeyP') || this.padPressed(PAD.START) || this.padPressed(PAD.SELECT) || this.touch.pause
  }

  // ---------- acciones de menú ----------
  menuDir() {
    if (this.keyPressed('ArrowUp', 'KeyW')) return 'up'
    if (this.keyPressed('ArrowDown', 'KeyS')) return 'down'
    if (this.keyPressed('ArrowLeft', 'KeyA')) return 'left'
    if (this.keyPressed('ArrowRight', 'KeyD')) return 'right'
    return this.padNav
  }
  confirm() { return this.keyPressed('Enter', 'NumpadEnter', 'Space') || this.padPressed(PAD.A) }
  back() { return this.keyPressed('Escape', 'Backspace') || this.padPressed(PAD.B) }

  rumble(strong = 0.5, weak = 0.5, ms = 120) {
    if (!this.settings.vibration || !this.pad || this.device !== 'pad') return
    const act = this.pad.vibrationActuator
    if (act && act.playEffect) {
      act.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {})
    }
  }
}
