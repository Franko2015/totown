import Game from './game.js'
import AudioManager from './AudioManager.js'

const canvas = document.getElementById('gameCanvas')
const ctx = canvas.getContext('2d')

const audio = new AudioManager()
const game = new Game(canvas, ctx, audio)

const AUDIO_SETTINGS_KEY = 'tibocsAudioSettings'

function loadAudioSettings(){
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch (e) { return null }
}

function saveAudioSettings(settings){
  try { localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings)) } catch (e) {}
}

// handle resize to make canvas fullscreen
function resizeCanvas() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  game.resize(window.innerWidth, window.innerHeight)
}
window.addEventListener('resize', resizeCanvas)
resizeCanvas()

function _bindUI() {
  const savedAudio = loadAudioSettings()

  // Verificar si hay partida guardada y mostrar/ocultar botones correspondientes
  const hasSave = localStorage.getItem('shooterGameSave')
  const continueBtnEl = document.getElementById('continueBtn')
  const deleteSaveBtnEl = document.getElementById('deleteSaveBtn')

  if (hasSave && continueBtnEl && deleteSaveBtnEl) {
    continueBtnEl.classList.remove('hide')
    deleteSaveBtnEl.classList.remove('hide')
  }

  const startBtn = document.getElementById('startBtn')
  if (!startBtn) { console.warn('startBtn not found in DOM') }
  else startBtn.addEventListener('click', () => {
    console.log('start button clicked')
    const ss = document.getElementById('startScreen')
    if (ss) { ss.classList.add('hide'); ss.classList.remove('show') }
    const hud = document.getElementById('hud')
    if (hud) { hud.classList.remove('hide'); hud.classList.add('show') }
    // show top controls (level/xp/lives/fullscreen/pause)
    try { const top = document.getElementById('topControls'); if (top) { top.classList.remove('hide'); top.classList.add('show') } } catch (e) { }
    // ensure other overlays hidden
    const p = document.getElementById('pauseScreen'); if (p) { p.classList.add('hide'); p.classList.remove('show') }
    const lu = document.getElementById('levelUp'); if (lu) { lu.classList.add('hide'); lu.classList.remove('show') }
    // resume audio on user gesture
    if (audio && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume()
    // optionally play start ping then background
    try { if (audio && audio.playStart) audio.playStart() } catch (e) { }
    audio.playBackground()
    try { game.reset({ useSaveData: false }) } catch (e) { }
    try { game.start() } catch (err) { console.error('game.start() error:', err) }
  })

  // Botón de continuar partida
  if (continueBtnEl) {
    continueBtnEl.addEventListener('click', () => {
      console.log('continue button clicked')
      const ss = document.getElementById('startScreen')
      if (ss) { ss.classList.add('hide'); ss.classList.remove('show') }
      const hud = document.getElementById('hud')
      if (hud) { hud.classList.remove('hide'); hud.classList.add('show') }
      // show top controls
      try { const top = document.getElementById('topControls'); if (top) { top.classList.remove('hide'); top.classList.add('show') } } catch (e) { }
      // ensure other overlays hidden
      const p = document.getElementById('pauseScreen'); if (p) { p.classList.add('hide'); p.classList.remove('show') }
      const lu = document.getElementById('levelUp'); if (lu) { lu.classList.add('hide'); lu.classList.remove('show') }
      // resume audio on user gesture
      if (audio && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume()
      try { if (audio && audio.playStart) audio.playStart() } catch (e) { }
      audio.playBackground()
      try { game.start() } catch (err) { console.error('game.start() error:', err) }
    })
  }

  // Botón de eliminar partida
  if (deleteSaveBtnEl) {
    deleteSaveBtnEl.addEventListener('click', () => {
      if (confirm('¿Estás seguro de que quieres eliminar la partida guardada?')) {
        game.deleteSave()
        deleteSaveBtnEl.classList.add('hide')
        continueBtnEl.classList.add('hide')
        console.log('Partida eliminada')
      }
    })
  }

  // Botón de volver al menú desde Game Over
  const menuBtn = document.getElementById('menuBtn')
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      location.reload() // Recargar la página para volver al menú
    })
  }

  // Botón de salir al menú desde pausa
  const quitBtn = document.getElementById('quitBtn')
  if (quitBtn) {
    quitBtn.addEventListener('click', () => {
      if (confirm('¿Estás seguro de que quieres salir al menú principal?')) {
        location.reload()
      }
    })
  }

  // Actualizar valores de volumen en tiempo real
  const volumeMusic = document.getElementById('volumeMusic')
  const volumeMusicValue = document.getElementById('volumeMusicValue')
  if (volumeMusic && volumeMusicValue) {
    try {
      if (savedAudio && typeof savedAudio.musicVolume === 'number') {
        volumeMusic.value = savedAudio.musicVolume
        if (audio && audio.setMusicVolume) audio.setMusicVolume(savedAudio.musicVolume)
        volumeMusicValue.textContent = Math.round(savedAudio.musicVolume * 100) + '%'
      }
    } catch (e) { }
    volumeMusic.addEventListener('input', (e) => {
      const value = Math.round(e.target.value * 100)
      volumeMusicValue.textContent = value + '%'
      try {
        const s = loadAudioSettings() || {}
        s.musicVolume = Number(e.target.value)
        saveAudioSettings(s)
      } catch (err) { }
    })
  }

  const volumeSfx = document.getElementById('volumeSfx')
  const volumeSfxValue = document.getElementById('volumeSfxValue')
  if (volumeSfx && volumeSfxValue) {
    try {
      if (savedAudio && typeof savedAudio.sfxVolume === 'number') {
        volumeSfx.value = savedAudio.sfxVolume
        if (audio && audio.setSfxVolume) audio.setSfxVolume(savedAudio.sfxVolume)
        volumeSfxValue.textContent = Math.round(savedAudio.sfxVolume * 100) + '%'
      }
    } catch (e) { }
    volumeSfx.addEventListener('input', (e) => {
      const value = Math.round(e.target.value * 100)
      volumeSfxValue.textContent = value + '%'
      try {
        const s = loadAudioSettings() || {}
        s.sfxVolume = Number(e.target.value)
        saveAudioSettings(s)
      } catch (err) { }
    })
  }

  const restartBtn = document.getElementById('restartBtn')
  if (!restartBtn) console.warn('restartBtn not found in DOM')
  else restartBtn.addEventListener('click', () => {
    const go = document.getElementById('gameOver')
    if (go) { go.classList.add('hide'); go.classList.remove('show') }
    const hud = document.getElementById('hud')
    if (hud) { hud.classList.remove('hide'); hud.classList.add('show') }
    // show top controls after restart as well
    try { const top = document.getElementById('topControls'); if (top) { top.classList.remove('hide'); top.classList.add('show') } } catch (e) { }
    // hide other overlays
    const p = document.getElementById('pauseScreen'); if (p) { p.classList.add('hide'); p.classList.remove('show') }
    const lu = document.getElementById('levelUp'); if (lu) { lu.classList.add('hide'); lu.classList.remove('show') }
    game.reset({ useSaveData: false })
    try { game.start() } catch (err) { console.error('game.start() error after restart:', err) }
  })

  const fsBtn = document.getElementById('fullscreenBtn')
  if (fsBtn) fsBtn.addEventListener('click', () => game.toggleFullscreen())

  const resumeBtn = document.getElementById('resumeBtn')
  if (resumeBtn) resumeBtn.addEventListener('click', () => game.togglePause())

  // mobile pause button
  const pauseBtn = document.getElementById('pauseBtn')
  if (pauseBtn) {
    // toggle pause and update icon
    pauseBtn.addEventListener('click', () => {
      try { game.togglePause() } catch (e) { }
      try { pauseBtn.textContent = game.paused ? '▶' : '⏸' } catch (e) { }
    })
  }

  // volume slider in pause screen
  const volMusic = document.getElementById('volumeMusic')
  const volSfx = document.getElementById('volumeSfx')
  if (volMusic) {
    try { if (audio && audio.musicGain) volMusic.value = audio.musicGain.gain.value } catch (e) { }
    volMusic.addEventListener('input', (ev) => { try { if (audio && audio.setMusicVolume) audio.setMusicVolume(ev.currentTarget.value) } catch (e) { } })
  }
  if (volSfx) {
    try { if (audio && audio.sfxGain) volSfx.value = audio.sfxGain.gain.value } catch (e) { }
    volSfx.addEventListener('input', (ev) => { try { if (audio && audio.setSfxVolume) audio.setSfxVolume(ev.currentTarget.value) } catch (e) { } })
  }

  // start-screen audio toggles
  try {
    const chkMusic = document.getElementById('chkMusic')
    if (chkMusic) {
      try {
        if (savedAudio && typeof savedAudio.musicEnabled === 'boolean') {
          chkMusic.checked = savedAudio.musicEnabled
          if (audio) audio.setMusicVolume(savedAudio.musicEnabled ? (savedAudio.musicVolume ?? 0.6) : 0)
        }
      } catch (e) { }
      chkMusic.addEventListener('change', e => {
        try {
          const s = loadAudioSettings() || {}
          s.musicEnabled = !!e.currentTarget.checked
          saveAudioSettings(s)
          if (audio) audio.setMusicVolume(e.currentTarget.checked ? (s.musicVolume ?? 0.6) : 0)
        } catch (err) { }
      })
    }
    const map = [['chkShot', 'shot'], ['chkEnemyHit', 'enemyHit'], ['chkEnemyDie', 'enemyDie'], ['chkPlayerHurt', 'playerHurt'], ['chkLevelUp', 'levelUp'], ['chkStartSound', 'start']]
    map.forEach(([id, key]) => {
      const el = document.getElementById(id)
      if (el) {
        try {
          const enabled = savedAudio && savedAudio.enabled ? savedAudio.enabled[key] : undefined
          if (typeof enabled === 'boolean') {
            el.checked = enabled
            if (audio) audio.setEnabled(key, enabled)
          }
        } catch (e) { }
        el.addEventListener('change', (ev) => {
          try {
            const s = loadAudioSettings() || {}
            if (!s.enabled) s.enabled = {}
            s.enabled[key] = !!ev.currentTarget.checked
            saveAudioSettings(s)
            if (audio) audio.setEnabled(key, ev.currentTarget.checked)
          } catch (err) { }
        })
      }
    })
  } catch (e) { }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bindUI)
else _bindUI()

// mobile detection and enable virtual joysticks
function isMobileDevice() {
  try {
    return ('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) || window.matchMedia && window.matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent)
  } catch (e) { return false }
}

function enableMobileControls() {
  if (!isMobileDevice()) return
  // mark game as mobile and apply adjustments
  try { game.isMobile = true; if (game.applyMobileSettings) game.applyMobileSettings() } catch (e) { }
  // show top controls on mobile
  try { const top = document.getElementById('topControls'); if (top) { top.classList.remove('hide'); top.classList.add('show') } } catch (e) { }
  const joyL = document.getElementById('joyLeft')
  const joyR = document.getElementById('joyRight')
  if (joyL) { joyL.classList.remove('hide'); joyL.classList.add('show') }
  if (joyR) { joyR.classList.remove('hide'); joyR.classList.add('show') }
  // adjust start instructions for touch
  const startP = document.querySelector('#startScreen p')
  if (startP) startP.textContent = 'Sticks táctiles: mueve con el izquierdo y ataca con el derecho.'
  // initialize reticle to canvas center so player sees aim
  try {
    const rect = canvas.getBoundingClientRect()
    if (game && game.input) { game.input.mouse.x = rect.width / 2; game.input.mouse.y = rect.height / 2 }
  } catch (e) { }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { enableMobileControls() })
else enableMobileControls()

// stop audio when page hidden
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { audio.pauseBackground() } else { audio.resumeBackground() }
})

// simple visibility: show high score on load
const best = localStorage.getItem('bestScore') || 0
console.log('Best score:', best)
