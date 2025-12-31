import Game from './game.js'
import AudioManager from './AudioManager.js'

const canvas = document.getElementById('gameCanvas')
const ctx = canvas.getContext('2d')

const audio = new AudioManager()
const game = new Game(canvas, ctx, audio)

// handle resize to make canvas fullscreen
function resizeCanvas(){
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  game.resize(window.innerWidth, window.innerHeight)
}
window.addEventListener('resize', resizeCanvas)
resizeCanvas()

function _bindUI(){
  const startBtn = document.getElementById('startBtn')
  if(!startBtn){ console.warn('startBtn not found in DOM') }
  else startBtn.addEventListener('click', ()=>{
    console.log('start button clicked')
    const ss = document.getElementById('startScreen')
    if(ss){ ss.classList.add('hide'); ss.classList.remove('show') }
    const hud = document.getElementById('hud')
    if(hud){ hud.classList.remove('hide'); hud.classList.add('show') }
    // show top controls (level/xp/lives/fullscreen/pause)
    try{ const top = document.getElementById('topControls'); if(top){ top.classList.remove('hide'); top.classList.add('show') } }catch(e){}
    // ensure other overlays hidden
    const p = document.getElementById('pauseScreen'); if(p){ p.classList.add('hide'); p.classList.remove('show') }
    const lu = document.getElementById('levelUp'); if(lu){ lu.classList.add('hide'); lu.classList.remove('show') }
    // resume audio on user gesture
    if(audio && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume()
    // optionally play start ping then background
    try{ if(audio && audio.playStart) audio.playStart() }catch(e){}
    audio.playBackground()
    try{ game.start() }catch(err){ console.error('game.start() error:', err) }
  })

  const restartBtn = document.getElementById('restartBtn')
  if(!restartBtn) console.warn('restartBtn not found in DOM')
  else restartBtn.addEventListener('click', ()=>{
    const go = document.getElementById('gameOver')
    if(go){ go.classList.add('hide'); go.classList.remove('show') }
    const hud = document.getElementById('hud')
    if(hud){ hud.classList.remove('hide'); hud.classList.add('show') }
    // show top controls after restart as well
    try{ const top = document.getElementById('topControls'); if(top){ top.classList.remove('hide'); top.classList.add('show') } }catch(e){}
    // hide other overlays
    const p = document.getElementById('pauseScreen'); if(p){ p.classList.add('hide'); p.classList.remove('show') }
    const lu = document.getElementById('levelUp'); if(lu){ lu.classList.add('hide'); lu.classList.remove('show') }
    game.reset()
    try{ game.start() }catch(err){ console.error('game.start() error after restart:', err) }
  })

  const fsBtn = document.getElementById('fullscreenBtn')
  if(fsBtn) fsBtn.addEventListener('click', ()=> game.toggleFullscreen())

  const resumeBtn = document.getElementById('resumeBtn')
  if(resumeBtn) resumeBtn.addEventListener('click', ()=> game.togglePause())

  // mobile pause button
  const pauseBtn = document.getElementById('pauseBtn')
  if(pauseBtn){
    // toggle pause and update icon
    pauseBtn.addEventListener('click', ()=>{
      try{ game.togglePause() }catch(e){}
      try{ pauseBtn.textContent = game.paused ? '▶' : '⏸' }catch(e){}
    })
  }

  // volume slider in pause screen
  const volMusic = document.getElementById('volumeMusic')
  const volSfx = document.getElementById('volumeSfx')
  if(volMusic){
    try{ if(audio && audio.musicGain) volMusic.value = audio.musicGain.gain.value }catch(e){}
    volMusic.addEventListener('input', (ev)=>{ try{ if(audio && audio.setMusicVolume) audio.setMusicVolume(ev.currentTarget.value) }catch(e){} })
  }
  if(volSfx){
    try{ if(audio && audio.sfxGain) volSfx.value = audio.sfxGain.gain.value }catch(e){}
    volSfx.addEventListener('input', (ev)=>{ try{ if(audio && audio.setSfxVolume) audio.setSfxVolume(ev.currentTarget.value) }catch(e){} })
  }

  // start-screen audio toggles
  try{
    const chkMusic = document.getElementById('chkMusic')
    if(chkMusic) chkMusic.addEventListener('change', e=>{ try{ if(audio) audio.setMusicVolume(e.currentTarget.checked?0.6:0) }catch(err){} })
    const map = [ ['chkShot','shot'], ['chkEnemyHit','enemyHit'], ['chkEnemyDie','enemyDie'], ['chkPlayerHurt','playerHurt'], ['chkLevelUp','levelUp'], ['chkStartSound','start'] ]
    map.forEach(([id,key])=>{
      const el = document.getElementById(id)
      if(el) el.addEventListener('change', (ev)=>{ try{ if(audio) audio.setEnabled(key, ev.currentTarget.checked) }catch(err){} })
    })
  }catch(e){}
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bindUI)
else _bindUI()

// mobile detection and enable virtual joysticks
function isMobileDevice(){
  try{
    return ('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints>0) || window.matchMedia && window.matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent)
  }catch(e){ return false }
}

function enableMobileControls(){
  if(!isMobileDevice()) return
  // mark game as mobile and apply adjustments
  try{ game.isMobile = true; if(game.applyMobileSettings) game.applyMobileSettings() }catch(e){}
  // show top controls on mobile
  try{ const top = document.getElementById('topControls'); if(top){ top.classList.remove('hide'); top.classList.add('show') } }catch(e){}
  const joyL = document.getElementById('joyLeft')
  const joyR = document.getElementById('joyRight')
  if(joyL){ joyL.classList.remove('hide'); joyL.classList.add('show') }
  if(joyR){ joyR.classList.remove('hide'); joyR.classList.add('show') }
  // adjust start instructions for touch
  const startP = document.querySelector('#startScreen p')
  if(startP) startP.textContent = 'Sticks táctiles: mueve con el izquierdo y ataca con el derecho.'
  // initialize reticle to canvas center so player sees aim
  try{
    const rect = canvas.getBoundingClientRect()
    if(game && game.input){ game.input.mouse.x = rect.width/2; game.input.mouse.y = rect.height/2 }
  }catch(e){}
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>{ enableMobileControls() })
else enableMobileControls()

// stop audio when page hidden
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){ audio.pauseBackground() } else { audio.resumeBackground() }
})

// simple visibility: show high score on load
const best = localStorage.getItem('bestScore') || 0
console.log('Best score:', best)
