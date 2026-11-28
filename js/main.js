import Input from './engine/Input.js'
import AudioManager from './AudioManager.js'
import SaveSystem from './systems/SaveSystem.js'
import Game from './game.js'
import UI from './ui/UI.js'
import Online from './systems/Online.js'

const canvas = document.getElementById('game')
const save = new SaveSystem()
const input = new Input(canvas)
const audio = new AudioManager()
const game = new Game(canvas, input, audio, save)
const ui = new UI(game, input, audio, save)
game.ui = ui
const online = new Online(save)
game.online = online
ui.online = online

function applySettings() {
  const s = save.data.settings
  audio.setMusicVolume(s.music)
  audio.setSfxVolume(s.sfx)
  input.settings.vibration = s.vibration
  input.settings.autoFire = s.autoFire
  input.padMaps = s.padMaps || (s.padMaps = {})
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

// ---------- PWA: instalable y jugable sin conexión ----------
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ui.setInstallable(e)
})
window.addEventListener('appinstalled', () => ui.setInstallable(null))
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing
        if (!nw) return
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) ui.toast('Nueva versión disponible: recarga para actualizar')
        })
      })
    }).catch(() => {})
  })
}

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
