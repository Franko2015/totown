import Input from './engine/Input.js'
import AudioManager from './AudioManager.js'
import SaveSystem from './systems/SaveSystem.js'
import Game from './game.js'
import UI from './ui/UI.js'

const canvas = document.getElementById('game')
const save = new SaveSystem()
const input = new Input(canvas)
const audio = new AudioManager()
const game = new Game(canvas, input, audio, save)
const ui = new UI(game, input, audio, save)
game.ui = ui

function applySettings() {
  const s = save.data.settings
  audio.setMusicVolume(s.music)
  audio.setSfxVolume(s.sfx)
  input.settings.vibration = s.vibration
  input.settings.autoFire = s.autoFire
  game.camera.enabledShake = s.shake
}
ui.onSettings = applySettings
applySettings()

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  game.resize(window.innerWidth, window.innerHeight, dpr)
}
window.addEventListener('resize', resize)
resize()

// El audio solo puede arrancar tras una interacción del usuario
function unlockAudio() {
  audio.init()
  applySettings()
  if (game.state === 'menu' && !audio.trackName) audio.music('menu')
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlockAudio, { passive: true })

window.addEventListener('gamepadconnected', (e) => {
  const name = (e.gamepad.id || 'Mando').replace(/\(.*?\)/g, '').trim().slice(0, 40) || 'Mando'
  ui.toast(`🎮 Mando conectado: ${name}`)
})
window.addEventListener('gamepaddisconnected', () => {
  ui.toast('Mando desconectado')
  if (game.state === 'playing') game.pause()
})

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (game.state === 'playing') game.pause()
    audio.suspend()
  } else {
    audio.resume()
  }
})
window.addEventListener('blur', () => { if (game.state === 'playing') game.pause() })
window.addEventListener('beforeunload', (e) => {
  if (game.mode && game.state !== 'result') {
    e.preventDefault()
    e.returnValue = ''
  }
})

ui.showTitle()

let last = performance.now()
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  input.update(dt)
  if (input.anyPadPress) unlockAudio()
  ui.update(dt)
  game.frame(dt)
  input.endFrame()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Acceso para depuración desde la consola
window.tibocs = game
