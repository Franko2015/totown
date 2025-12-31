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

document.addEventListener('DOMContentLoaded', ()=>{
  const startBtn = document.getElementById('startBtn')
  if(!startBtn){ console.warn('startBtn not found in DOM') }
  else startBtn.addEventListener('click', ()=>{
    const ss = document.getElementById('startScreen')
    if(ss){ ss.classList.add('hide'); ss.classList.remove('show') }
    const hud = document.getElementById('hud')
    if(hud){ hud.classList.remove('hide'); hud.classList.add('show') }
    // ensure other overlays hidden
    const p = document.getElementById('pauseScreen'); if(p){ p.classList.add('hide'); p.classList.remove('show') }
    const lu = document.getElementById('levelUp'); if(lu){ lu.classList.add('hide'); lu.classList.remove('show') }
    // resume audio on user gesture
    if(audio && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume()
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
})

// stop audio when page hidden
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){ audio.pauseBackground() } else { audio.resumeBackground() }
})

// simple visibility: show high score on load
const best = localStorage.getItem('bestScore') || 0
console.log('Best score:', best)
