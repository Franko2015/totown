import GameLoop from './engine/GameLoop.js'
import Input from './engine/Input.js'
import Camera from './engine/Camera.js'
import { aabbIntersect } from './engine/Collision.js'
import Player from './entities/Player.js'
import Enemy from './entities/Enemy.js'
import Bullet from './entities/Bullet.js'
import WaveSystem from './systems/WaveSystem.js'
import SpawnSystem from './systems/SpawnSystem.js'
import ParticleSystem from './ParticleSystem.js'

export default class Game {
  constructor(canvas, ctx, audio) {
    this.canvas = canvas
    this.ctx = ctx
    this.width = canvas.width
    this.height = canvas.height
    this.audio = audio

    this.worldWidth = 2400
    this.worldHeight = 1600

    this.entities = []
    this.bullets = []
    this.enemies = []

    this.loop = new GameLoop(this.update.bind(this), this.render.bind(this))
    this.input = new Input(canvas)
    this.camera = new Camera(this.width, this.height, this.worldWidth, this.worldHeight)

    this.waveSystem = new WaveSystem(this)
    this.spawnSystem = new SpawnSystem(this)
    this.particles = new ParticleSystem(this)

    this.player = null
    this.kills = 0
    this.wave = 0
    this.best = parseInt(localStorage.getItem('bestScore') || '0', 10)
    this.isRunning = false
    this.paused = false
    this.xp = 0
    this.level = 1
    this.xpToNext = 100

    // simple tile map / biomes
    this.tileSize = 160
    this.mapCols = Math.ceil(this.worldWidth / this.tileSize)
    this.mapRows = Math.ceil(this.worldHeight / this.tileSize)
    this.map = this._generateMap()
    this._init()
  }

  _randNoise(x, y) {
    const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
    return v - Math.floor(v)
  }

  _generateMap() {
    const map = []
    for (let j = 0; j < this.mapRows; j++) {
    // improved background: gradient + subtle tile noise + small decorations
    ctx.save()
    // overall sky/ground tint
    const g = ctx.createLinearGradient(0,0,0,this.height)
    g.addColorStop(0,'#071017')
    g.addColorStop(1,'#081a12')
    ctx.fillStyle = g
    ctx.fillRect(0,0,this.width,this.height)

    // translate world to camera
    ctx.translate(-this.camera.x, -this.camera.y)

    // textured tiles with small trees/rocks
    for(let r=0;r<this.mapRows;r++){
      for(let c=0;c<this.mapCols;c++){
        const b = this.map[r][c]
        const x = c*this.tileSize, y = r*this.tileSize
        // base color per biome
        let base = '#0f2a46'
        if(b===1) base='#152a18'
        else if(b===2) base='#16351a'
        else if(b===3) base='#3b2f1a'
        ctx.fillStyle = base
        ctx.fillRect(x,y,this.tileSize,this.tileSize)
        // add noise overlay
        ctx.fillStyle = 'rgba(0,0,0,0.06)'
        const noise = this._randNoise(c,r)
        if(noise>0.6){ ctx.fillRect(x+Math.random()*20, y+Math.random()*20, 6,6) }
        // draw small tree or rock
        if(noise>0.85 && b!==0){
          ctx.fillStyle = '#0b2'
          ctx.beginPath(); ctx.arc(x+this.tileSize*0.6, y+this.tileSize*0.35, 6,0,Math.PI*2); ctx.fill()
          ctx.fillStyle = '#4a2'
          ctx.fillRect(x+this.tileSize*0.58, y+this.tileSize*0.35, 4,6)
        } else if(noise<0.05 && b===3){
          ctx.fillStyle = '#6b4a2a'
          ctx.fillRect(x+20,y+20,8,6)
        }
      }
    }
    this.entities = []
    this.bullets = []
    this.enemies = []
    this.kills = 0
    this.wave = 0
    this.xp = 0
    this.xpToNext = 100
    this.level = 1
    this.player = new Player(this, this.worldWidth / 2, this.worldHeight / 2)
    this.entities.push(this.player)
    this.waveSystem.reset()
    // ensure overlays hidden on reset
    try {
      const g = document.getElementById('gameOver'); if (g) { g.classList.add('hide'); g.classList.remove('show') }
      const p = document.getElementById('pauseScreen'); if (p) { p.classList.add('hide'); p.classList.remove('show') }
      const lu = document.getElementById('levelUp'); if (lu) { lu.classList.add('hide'); lu.classList.remove('show') }
    } catch (e) { }
  }

  start() {
    if (this.isRunning) return
    this.isRunning = true
    this.loop.start()
  }

  stop() {
    this.isRunning = false
    this.loop.stop()
  }

  update(dt) {
    // handle toggles (edge-press)
    if (this.input.wasPressed('p') || this.input.wasPressed('escape')) this.togglePause()
    if (this.input.wasPressed('f')) this.toggleFullscreen()

    if (this.paused) {
      this._updateHUD()
      this.input.clearPressed()
      return
    }
    // update systems
    this.waveSystem.update(dt)
    this.spawnSystem.update(dt)
    this.particles.update(dt)

    // update entities
    for (const e of this.entities) e.update(dt)
    for (const b of this.bullets) b.update(dt)
    for (const en of this.enemies) en.update(dt)

    // collisions: bullets vs enemies
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const en = this.enemies[j]
        if (aabbIntersect(b, en)) {
          en.takeDamage(b.damage)
          b.alive = false
          if (!en.alive) {
            this.enemies.splice(j, 1)
            this.kills += 1
            // grant XP on kill
            this.addXp(10)
            // spawn explosion at enemy center (world coords)
            try{ this.particles.spawnExplosion(en.x + en.w/2, en.y + en.h/2, {count:28}) }catch(e){}
          }
          else {
            // hit spark even if not killed
            try{ this.particles.spawn(b.x + b.w/2, b.y + b.h/2, {count:6,color:'rgba(255,220,120,1)',size:2}) }catch(e){}
          }
          break
        }
      }
      if (!b.alive) this.bullets.splice(i, 1)
    }

    // enemy vs player
    for (const en of this.enemies) {
      if (aabbIntersect(en, this.player)) {
        if (!this.player.invulnerable) {
          this.player.takeDamage(en.contactDamage)
          if (this.player.hp <= 0) {
            this.gameOver()
            return
          }
        }
      }
    }

    // camera follows player
    this.camera.follow(this.player)

    // update HUD
    this._updateHUD()

    // clear per-frame pressed keys
    this.input.clearPressed()
  }

  togglePause() {
    this.paused = !this.paused
    const el = document.getElementById('pauseScreen')
    if (this.paused) {
      if (el) { el.classList.add('show'); el.classList.remove('hide') }
      try { if (this.audio) this.audio.pauseBackground() } catch (e) { }
    } else {
      if (el) { el.classList.add('hide'); el.classList.remove('show') }
      try { if (this.audio) this.audio.resumeBackground() } catch (e) { }
    }
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { })
    } else {
      document.exitFullscreen().catch(() => { })
    }
  }

  addXp(amount) {
    this.xp += amount
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext
      this.level += 1
      this.xpToNext = Math.floor(this.xpToNext * 1.4)
      this._openLevelUp()
    }
  }

  _openLevelUp() {
    this.paused = true
    const el = document.getElementById('levelUp')
    if (!el) return
    // show overlay and pause audio
    el.classList.add('show'); el.classList.remove('hide')
    try { if (this.audio) this.audio.pauseBackground() } catch (e) { }

    const title = el.querySelector('.lvl-title')
    if (title) title.textContent = `Nivel ${this.level} - Elige una mejora`

    const opts = el.querySelectorAll('button[data-upgrade]')
    const handler = (e) => {
      const up = e.currentTarget.getAttribute('data-upgrade')
      this.applyUpgrade(up)
      el.classList.add('hide'); el.classList.remove('show')
      this.paused = false
      try { if (this.audio) this.audio.resumeBackground() } catch (e) { }
    }

    // attach once-only handlers to avoid duplicates
    opts.forEach(b => b.addEventListener('click', handler, { once: true }))
    if (opts[0]) opts[0].focus()
  }

applyUpgrade(up){
  if (!this.player) return
  if (up === 'speed') this.player.speed = Math.min(900, this.player.speed + 40)
  else if (up === 'damage') this.player.damage = (this.player.damage || 25) + 8
  else if (up === 'defense') this.player.maxHp = Math.min(1000, this.player.maxHp + 20), this.player.hp += 20
  else if (up === 'shot') this.player.shootCooldown = Math.max(0.05, this.player.shootCooldown - 0.02)
}

render(){
  const ctx = this.ctx
  ctx.clearRect(0, 0, this.width, this.height)

  // draw background (simple grid)
  ctx.save()
  ctx.fillStyle = '#081218'
  ctx.fillRect(0, 0, this.width, this.height)

  // translate world to camera
  ctx.translate(-this.camera.x, -this.camera.y)

  // draw biome tiles
  const colors = ['#0f2a46', '#112b19', '#14331e', '#3a2f1c']
  for (let r = 0; r < this.mapRows; r++) {
    for (let c = 0; c < this.mapCols; c++) {
      const b = this.map[r][c]
      ctx.fillStyle = colors[b] || '#112'
      ctx.fillRect(c * this.tileSize, r * this.tileSize, this.tileSize, this.tileSize)
    }
  }

  // background grid
  ctx.strokeStyle = '#1b2a33'
  ctx.lineWidth = 1
  for (let gx = 0; gx < this.worldWidth; gx += 100) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, this.worldHeight); ctx.stroke()
  }
  for (let gy = 0; gy < this.worldHeight; gy += 100) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(this.worldWidth, gy); ctx.stroke()
  }

  // draw entities
  for (const e of this.entities) e.draw(ctx)
  for (const b of this.bullets) b.draw(ctx)
  for (const en of this.enemies) en.draw(ctx)

  // draw particles in world space
  this.particles.draw(ctx)

  ctx.restore()

    // draw dynamic reticle in screen space
    try{
      const mx = this.input.mouse.x
      const my = this.input.mouse.y
      ctx.save()
      // reticle outer glow
      ctx.beginPath(); ctx.fillStyle='rgba(255,255,200,0.08)'; ctx.arc(mx,my,18,0,Math.PI*2); ctx.fill()
      // reticle center
      ctx.beginPath(); ctx.fillStyle='rgba(255,255,200,0.95)'; ctx.arc(mx,my,4,0,Math.PI*2); ctx.fill()
      // small crosshair
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(mx-10,my); ctx.lineTo(mx-4,my); ctx.moveTo(mx+4,my); ctx.lineTo(mx+10,my);
      ctx.moveTo(mx,my-10); ctx.lineTo(mx,my-4); ctx.moveTo(mx,my+4); ctx.lineTo(mx,my+10); ctx.stroke()
      ctx.restore()
    }catch(e){}
}

spawnBullet(x, y, vx, vy, opts = {}){
  const b = new Bullet(this, x, y, vx, vy, opts)
  this.bullets.push(b)
  return b
}

spawnEnemy(type, x, y){
  const en = new Enemy(this, x, y, type)
  this.enemies.push(en)
  return en
}

gameOver(){
  this.stop()
    const go = document.getElementById('gameOver')
    if(go){ go.classList.add('show'); go.classList.remove('hide') }
  document.getElementById('finalScore').textContent = this.kills
  if (this.kills > this.best) {
    this.best = this.kills
    localStorage.setItem('bestScore', String(this.best))
  }
  // play game over audio if available
  try { if (this.audio) this.audio.playGameOver() } catch (e) { }
}

_updateHUD(){
  document.getElementById('wave').textContent = `Oleada: ${this.waveSystem.wave}`
  document.getElementById('score').textContent = `Puntos: ${this.kills}`
  const lvlEl = document.getElementById('level')
  if (lvlEl) lvlEl.textContent = `Nivel: ${this.level}`
  const xpEl = document.getElementById('xp')
  if (xpEl) xpEl.textContent = `XP: ${this.xp}/${this.xpToNext}`
  const lifeEl = document.getElementById('lives')
  if (this.player) {
    const pct = Math.max(0, this.player.hp / this.player.maxHp) * 100
    lifeEl.innerHTML = `<i style="width:${pct}%"></i>`
  }
}
}
