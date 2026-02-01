import GameLoop from './engine/GameLoop.js'
import Input from './engine/Input.js'
import Camera from './engine/Camera.js'
import { aabbIntersect } from './engine/Collision.js'
import Player from './entities/Player.js'
import Enemy from './entities/Enemy.js'
import Bullet from './entities/Bullet.js'
import Boss from './entities/Boss.js'
import MiniBoss from './entities/MiniBoss.js'
import Pickup from './entities/Pickup.js'
import EnemyBullet from './entities/EnemyBullet.js'
import WaveSystem from './systems/WaveSystem.js'
import SpawnSystem from './systems/SpawnSystem.js'
import UpgradeSystem from './systems/UpgradeSystem.js'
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
    this.enemyBullets = []
    this.enemies = []
    this.pickups = []

    this.loop = new GameLoop(this.update.bind(this), this.render.bind(this))
    this.input = new Input(canvas)
    this.camera = new Camera(this.width, this.height, this.worldWidth, this.worldHeight)
    this.isMobile = false

    this.waveSystem = new WaveSystem(this)
    this.spawnSystem = new SpawnSystem(this)
    this.upgradeSystem = new UpgradeSystem(this)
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
    this.boss = null
    this.miniBoss = null

    // Screen shake effect
    this.shakeStrength = 0
    this.shakeTimer = 0
    
    // Level up milestone notifications
    this.milestoneMessage = ''
    this.milestoneTimer = 0
    
    // Kill streak system
    this.killStreak = 0
    this.streakTimer = 0
    this.streakResetTime = 3.0 // seconds to reset streak if no kills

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
      const row = []
      for (let i = 0; i < this.mapCols; i++) {
        const n = this._randNoise(i, j)
        // simple biome: 0=water,1=grass,2=forest,3=sand
        let b = 1
        if (n < 0.12) b = 0
        else if (n < 0.45) b = 1
        else if (n < 0.75) b = 2
        else b = 3
        row.push(b)
      }
      map.push(row)
    }
    return map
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
    
    // Update screen shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt
    } else {
      this.shakeStrength = 0
    }
    
    // Update milestone message
    if (this.milestoneTimer > 0) {
      this.milestoneTimer -= dt
    }
    
    // Update kill streak
    if (this.streakTimer > 0) {
      this.streakTimer -= dt
    } else if (this.killStreak > 0) {
      this.killStreak = 0 // reset streak if time expires
    }
    
    // update systems
    this.waveSystem.update(dt)
    this.spawnSystem.update(dt)
    this.particles.update(dt)

        // update entities
        for (const e of this.entities) e.update(dt)
        for (const b of this.bullets) b.update(dt)
        for (const eb of this.enemyBullets) eb.update(dt)
        for (const en of this.enemies) en.update(dt)
        for (const p of this.pickups) p.update(dt)
        if (this.boss) this.boss.update(dt)
        if (this.miniBoss) this.miniBoss.update(dt)
        // Update player x2 timer
        if (this.player && this.player.xp2xActive) {
          this.player.xp2xTimer -= dt
          if (this.player.xp2xTimer <= 0) {
            this.player.xp2xActive = false
          }
        }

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
            this.killStreak += 1
            this.streakTimer = this.streakResetTime // reset streak timer
            this.addXp(10)
            this._spawnRandomPickup(en.x + en.w/2, en.y + en.h/2)
            try{ this.particles.spawnExplosion(en.x + en.w/2, en.y + en.h/2, {count:28}) }catch(e){}
            try{ if(this.audio && this.audio.playEnemyDie) this.audio.playEnemyDie() }catch(e){}
          }
          else {
            try{ this.particles.spawn(b.x + b.w/2, b.y + b.h/2, {count:6,color:'rgba(255,220,120,1)',size:2}) }catch(e){}
            try{ if(this.audio && this.audio.playEnemyHit) this.audio.playEnemyHit() }catch(e){}
          }
          break
        }
      }
      if (!b.alive) this.bullets.splice(i, 1)
    }

    // collisions: player bullets vs enemy bullets (destroy enemy bullets only)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i]) continue
      const b = this.bullets[i]
      for (let j = this.enemyBullets.length - 1; j >= 0; j--) {
        const eb = this.enemyBullets[j]
        if (aabbIntersect(b, eb)) {
          eb.alive = false
          // Don't destroy player bullet, only enemy bullet
          break
        }
      }
    }

    // collisions: enemy bullets vs player
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i]
      if (aabbIntersect(eb, this.player)) {
        if (!this.player.invulnerable) {
          this.player.takeDamage(eb.damage)
          eb.alive = false
          if (this.player.hp <= 0) {
            this.gameOver()
            return
          }
        }
      }
      if (!eb.alive) this.enemyBullets.splice(i, 1)
    }

    // collisions: bullets vs boss
    if (this.boss) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        if (!this.bullets[i]) continue
        const b = this.bullets[i]
        if (aabbIntersect(b, this.boss)) {
          this.boss.takeDamage(b.damage)
          b.alive = false
          if (!this.boss.alive) {
            this.kills += 20
            this.killStreak += 5  // 5x multiplier for boss kill
            this.streakTimer = this.streakResetTime
            this.addXp(100)
            this._spawnRandomPickup(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2)
            this._spawnRandomPickup(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2)
            try{ this.particles.spawnExplosion(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2, {count:50}) }catch(e){}
            this.boss = null
          }
          break
        }
      }
    }

    // collisions: bullets vs miniboss
    if (this.miniBoss) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        if (!this.bullets[i]) continue
        const b = this.bullets[i]
        if (aabbIntersect(b, this.miniBoss)) {
          this.miniBoss.takeDamage(b.damage)
          b.alive = false
          if (!this.miniBoss.alive) {
            this.kills += 5
            this.killStreak += 3  // 3x multiplier for miniboss kill
            this.streakTimer = this.streakResetTime
            this.addXp(30)
            this._spawnRandomPickup(this.miniBoss.x + this.miniBoss.w/2, this.miniBoss.y + this.miniBoss.h/2)
            try{ this.particles.spawnExplosion(this.miniBoss.x + this.miniBoss.w/2, this.miniBoss.y + this.miniBoss.h/2, {count:35}) }catch(e){}
            this.miniBoss = null
          }
          break
        }
      }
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

    // boss vs player
    if (this.boss && aabbIntersect(this.boss, this.player)) {
      if (!this.player.invulnerable) {
        this.player.takeDamage(this.boss.contactDamage)
        if (this.player.hp <= 0) {
          this.gameOver()
          return
        }
      }
    }

    // miniboss vs player
    if (this.miniBoss && aabbIntersect(this.miniBoss, this.player)) {
      if (!this.player.invulnerable) {
        this.player.takeDamage(this.miniBoss.contactDamage)
        if (this.player.hp <= 0) {
          this.gameOver()
          return
        }
      }
    }

    // Clean up dead pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      if (!this.pickups[i].alive) this.pickups.splice(i, 1)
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
    // Apply x2 multiplier if active
    if (this.player && this.player.xp2xActive) {
      amount *= 2
    }
    this.xp += amount
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext
      this.level += 1
      this.xpToNext = Math.floor(this.xpToNext * 1.4)
      
      // Screen shake on level up
      this.shakeStrength = 15
      this.shakeTimer = 0.3
      
      // Milestone messages
      let milestone = ''
      if (this.level === 5) {
        milestone = '⚡ MINIBOSS INCOMING! ⚡'
        this.shakeStrength = 20
      } else if (this.level === 10) {
        milestone = '💀 BOSS APPEARS! 💀'
        this.shakeStrength = 30
        this._spawnBoss()
      } else if (this.level % 5 === 0) {
        milestone = `🎯 LEVEL ${this.level}! 🎯`
        this.shakeStrength = 18
      }
      
      if (milestone) {
        this.milestoneMessage = milestone
        this.milestoneTimer = 2.0
      }
      
      // Sistema de puntos de habilidad: antes de nivel 11 es automático, después es manual
      if (this.level <= 10) {
        this._openLevelUp(); // Antes del nivel 11: elegir mejora automáticamente
      } else {
        // Después del nivel 10: agregar puntos de habilidad y abrir el diálogo
        this.player.skillPoints += 1
        console.log(`✅ Ganaste 1 punto de habilidad. Total: ${this.player.skillPoints}`)
        this._openLevelUp(); // Abre el diálogo de habilidades
      }
    }
  }

  _openLevelUp() {
    this.paused = true;
    const el = document.getElementById('levelUp');
    if (!el) return
    // show overlay and pause audio
    el.classList.add('show'); el.classList.remove('hide');
    try { if (this.audio) { this.audio.pauseBackground(); if(this.audio.playLevelUp) this.audio.playLevelUp() } } catch (e) { };

    const title = el.querySelector('.lvl-title');
    if (title) {
      if (this.level > 10) {
        // Nivel 11+: mostrar puntos de habilidad
        title.textContent = `Nivel ${this.level} - Puntos de Habilidad: ${this.player.skillPoints}`;
      } else {
        // Nivel 1-10: elegir mejora normal
        const lockedMsg = this.level > 10 ? ' (Mejoras Bloqueadas)' : '';
        title.textContent = `Nivel ${this.level} - Elige una mejora${lockedMsg}`;
      }
    }

    const opts = el.querySelectorAll('button[data-upgrade]');
    const handler = (e) => {
      const up = e.currentTarget.getAttribute('data-upgrade');
      const applied = this.applyUpgrade(up);
      if (applied) {
        // Si es nivel 11+, no cierra el diálogo automáticamente
        if (this.level <= 10) {
          el.classList.add('hide'); el.classList.remove('show');
          this.paused = false;
          try { if (this.audio) this.audio.resumeBackground() } catch (e) { };
        } else {
          // Nivel 11+: actualizar título y botones para mostrar puntos restantes
          if (title) {
            title.textContent = `Nivel ${this.level} - Puntos de Habilidad: ${this.player.skillPoints}`;
          }
          // Re-actualizar estados de botones después de aplicar mejora
          this._updateUpgradeButtons(opts);
        }
      } else {
        // Upgrade bloqueado o no hay puntos
        if (this.level <= 10) {
          alert('Esta mejora no está disponible');
        }
      }
    }
    

    // Update button states
    opts.forEach(b => {
      const upType = b.getAttribute('data-upgrade');
      const canApply = this.upgradeSystem.canApplyUpgrade(upType);
      const level = this.upgradeSystem.getUpgradeLevel(upType);
      const max = this.upgradeSystem.upgradeStats[upType].max;
      const maxText = max === null ? '∞' : max;
      
      // En nivel 11+, mostrar si hay puntos disponibles
      let buttonEnabled = canApply;
      if (this.level > 10) {
        buttonEnabled = canApply && this.player.skillPoints > 0;
      }
      
      b.disabled = !buttonEnabled;
      const label = b.textContent.split(':')[0];
      b.textContent = `${label}: ${level}/${maxText}`;
      
      if (!buttonEnabled) {
        b.style.opacity = '0.5'
        b.style.cursor = 'not-allowed'
        // Add tooltip for why it's disabled
        if (upType === 'tripleShot' && this.upgradeSystem.upgradeStats['dualShot'].level < 3) {
          const dualLevel = this.upgradeSystem.upgradeStats['dualShot'].level
          b.title = `🔒 Bloqueado - Requiere Doble Cañón lvl 3 (Actual: ${dualLevel}/3)`
          b.style.backgroundColor = 'rgba(150, 50, 50, 0.3)'
        } else if (level >= max && max !== null) {
          b.title = 'Ya está al máximo nivel'
        } else if (this.level > 10 && this.player.skillPoints <= 0) {
          b.title = 'Sin puntos de habilidad disponibles'
        } else if (this.level > 10) {
          b.title = 'Mejoras bloqueadas después del nivel 10'
        }
      } else {
        b.style.opacity = '1'
        b.style.cursor = 'pointer'
        b.style.backgroundColor = ''
        b.title = ''
      }
      
      const oldHandler = b.onclick
      b.removeEventListener('click', handler)
      b.addEventListener('click', handler)
    })
    
    // Botón de cerrar para nivel 11+
    const closeBtn = document.getElementById('closeUpgradeBtn')
    if (closeBtn) {
      if (this.level > 10) {
        closeBtn.classList.remove('hide')
      } else {
        closeBtn.classList.add('hide')
      }
      closeBtn.onclick = () => {
        el.classList.add('hide'); el.classList.remove('show')
        this.paused = false
        try { if (this.audio) this.audio.resumeBackground() } catch (e) { }
      }
    }
    
    if (opts[0]) opts[0].focus();
  }


applyUpgrade(up){
  if (!this.player) return false;
  
  // Sistema antes del nivel 11: consume automáticamente 1 mejora
  if (this.level <= 10) {
    return this.upgradeSystem.applyUpgrade(up);
  }
  
  // Sistema desde nivel 11: consume 1 punto de habilidad
  if (this.player.skillPoints <= 0) {
    alert('No tienes puntos de habilidad disponibles');
    return false;
  }
  
  const applied = this.upgradeSystem.applyUpgrade(up);
  if (applied) {
    this.player.skillPoints -= 1;
    console.log(`✅ Mejora aplicada. Puntos restantes: ${this.player.skillPoints}`);
  }
  return applied;
}

_updateUpgradeButtons(opts) {
  opts.forEach(btn => {
    const upgrade = btn.getAttribute('data-upgrade');
    const u = this.upgradeSystem.upgrades[upgrade];
    if (!u) return;
    
    let disabled = false;
    let reason = '';
    
    // Si es Triple y Doble Cañón no está en nivel 3, deshabilitado
    if (upgrade === 'tripleShotLevel' && this.player.dualShotLevel < 3) {
      disabled = true;
      reason = 'Requiere Doble Cañón Nivel 3';
    }
    // Si ya está al máximo
    else if (u.level >= u.max) {
      disabled = true;
      reason = 'Al Máximo';
    }
    // Si no hay puntos de habilidad en nivel 11+
    else if (this.level > 10 && this.player.skillPoints <= 0) {
      disabled = true;
      reason = 'Sin Puntos';
    }
    
    if (disabled) {
      btn.disabled = true;
      btn.style.opacity = '0.5';
      btn.title = reason;
    } else {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.title = '';
    }
    
    // Actualizar etiqueta
    const upgradeName = {
      'speedLevel': 'Velocidad',
      'damageLevel': 'Daño',
      'defenseLevel': 'Defensa',
      'dualShotLevel': 'Doble Cañón',
      'fireRateLevel': 'Cadencia',
      'tripleShotLevel': 'Triple Cañón'
    }[upgrade] || upgrade;
    
    btn.textContent = `${upgradeName} ${u.level}/${u.max}`;
  });
}

render(){
  const ctx = this.ctx;
  ctx.clearRect(0, 0, this.width, this.height);

  // draw background (simple grid)
  ctx.save();
  ctx.fillStyle = '#081218';
  ctx.fillRect(0, 0, this.width, this.height);

  // apply camera zoom and translate world to camera
  ctx.save();  
  // Apply screen shake
  if (this.shakeStrength > 0) {
    const shakeX = (Math.random() - 0.5) * this.shakeStrength
    const shakeY = (Math.random() - 0.5) * this.shakeStrength
    ctx.translate(shakeX, shakeY)
  }
    ctx.scale(this.camera.zoom, this.camera.zoom);
  ctx.translate(-this.camera.x, -this.camera.y);

  // draw biome tiles
  const colors = ['#0f2a46', '#112b19', '#14331e', '#3a2f1c'];
  for (let r = 0; r < this.mapRows; r++) {
    for (let c = 0; c < this.mapCols; c++) {
      const b = this.map[r][c];
      ctx.fillStyle = colors[b] || '#112';
      ctx.fillRect(c * this.tileSize, r * this.tileSize, this.tileSize, this.tileSize);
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
  for (const eb of this.enemyBullets) eb.draw(ctx)
  for (const en of this.enemies) en.draw(ctx)
  for (const p of this.pickups) p.draw(ctx)
  if (this.boss) this.boss.draw(ctx)
  if (this.miniBoss) this.miniBoss.draw(ctx)

  // draw particles in world space
  this.particles.draw(ctx)

  ctx.restore()
  ctx.restore()

    // Draw upgrade levels and powerups in screen space (top-left)
    this._drawScreenOverlay(ctx)
    
    // Draw boss health bar if boss is alive
    this._drawBossHealthBar(ctx)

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

spawnEnemyBullet(x, y, vx, vy, opts = {}){
  const eb = new EnemyBullet(this, x, y, vx, vy, opts)
  this.enemyBullets.push(eb)
  return eb
}

spawnEnemy(type, x, y){
  const en = new Enemy(this, x, y, type)
  this.enemies.push(en)
  return en
}

_spawnBoss(){
  if (this.boss) return // Only one boss at a time
  const px = this.player.x + this.player.w / 2
  const py = this.player.y + this.player.h / 2
  const angle = Math.random() * Math.PI * 2
  const distance = 400
  const x = px + Math.cos(angle) * distance
  const y = py + Math.sin(angle) * distance
  this.boss = new Boss(this, x, y)
}

_spawnMiniBoss(){
  if (this.miniBoss) return // Only one miniboss at a time
  const px = this.player.x + this.player.w / 2
  const py = this.player.y + this.player.h / 2
  const angle = Math.random() * Math.PI * 2
  const distance = 350
  const x = px + Math.cos(angle) * distance
  const y = py + Math.sin(angle) * distance
  this.miniBoss = new MiniBoss(this, x, y)
}

_spawnRandomPickup(x, y){
  // Probabilidad de soltar bonificación aumenta con el nivel
  // Nivel 1-5: 10%, Nivel 6-10: 20%, Nivel 11+: 30%
  let dropChance = 0.1
  if (this.level > 10) dropChance = 0.3
  else if (this.level > 5) dropChance = 0.2
  
  if (Math.random() > dropChance) return // No drop

  const rand = Math.random()
  let type = 'xp2x'
  if (rand < 0.33) type = 'heal'
  else if (rand < 0.66) type = 'bomb'
  const p = new Pickup(this, x, y, type)
  this.pickups.push(p)
  return p
}

spawnPickup(x, y, type){
  const p = new Pickup(this, x, y, type)
  this.pickups.push(p)
  return p
}

_drawScreenOverlay(ctx){
  ctx.save()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.font = 'bold 13px Arial'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  
  let y = 10
  
  // Draw upgrade levels with better formatting
  const upgrades = ['speed', 'damage', 'defense', 'dualShot', 'fireRate', 'tripleShot']
  const upgradeLabels = ['Velocidad', 'Daño', 'Defensa', 'Doble Cañón', 'RdF', 'Triple Cañón']
  
  ctx.fillText('=== ESTADÍSTICAS ===' , 10, y)
  y += 16
  
  for (let i = 0; i < upgrades.length; i++) {
    const level = this.upgradeSystem.getUpgradeLevel(upgrades[i])
    const max = this.upgradeSystem.upgradeStats[upgrades[i]].max
    
    // Skip tripleShot if dualShot < 3 - show as locked instead
    if (upgrades[i] === 'tripleShot' && this.upgradeSystem.upgradeStats['dualShot'].level < 3) {
      const dualLevel = this.upgradeSystem.upgradeStats['dualShot'].level
      ctx.fillStyle = 'rgba(150, 80, 80, 0.8)' // Reddish for locked
      ctx.fillText(`${upgradeLabels[i]}: 🔒 Requiere Doble Cañón ${dualLevel}/3`, 10, y)
      y += 14
      continue
    }
    
    const maxText = max === null ? '∞' : max
    const text = `${upgradeLabels[i]}: ${level}/${maxText}`
    
    // Color based on level
    if (max !== null && level >= max) ctx.fillStyle = 'rgba(255, 150, 100, 0.95)' // Orange when maxed
    else if (level > 0) ctx.fillStyle = 'rgba(100, 220, 255, 0.95)' // Cyan for active upgrades
    else ctx.fillStyle = 'rgba(200, 200, 200, 0.7)' // Gray for unused
    
    ctx.fillText(text, 10, y)
    y += 14
  }
  
  // Draw X2 XP indicator if active - at bottom center
  if (this.player && this.player.xp2xActive) {
    ctx.fillStyle = 'rgba(255, 215, 0, 1)'
    ctx.font = 'bold 26px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.shadowColor = 'rgba(255, 215, 0, 0.8)'
    ctx.shadowBlur = 15
    ctx.fillText(`✨ x2 XP (${Math.ceil(this.player.xp2xTimer)}s) ✨`, this.width / 2, this.height - 20)
    ctx.shadowBlur = 0
  }
  
  // Draw kill streak - top right corner
  if (this.killStreak > 1) {
    ctx.fillStyle = 'rgba(255, 100, 100, 0.95)'
    ctx.font = 'bold 20px Arial'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.shadowColor = 'rgba(255, 50, 50, 0.8)'
    ctx.shadowBlur = 10
    ctx.fillText(`🔥 STREAK: ${this.killStreak}`, this.width - 10, 10)
    ctx.shadowBlur = 0
  }
    // Draw milestone message if active
  if (this.milestoneTimer > 0) {
    const alpha = Math.max(0, Math.min(1, this.milestoneTimer > 1.5 ? 1 : this.milestoneTimer - 0.5))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = 'rgba(255, 100, 50, 1)'
    ctx.font = 'bold 48px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(255, 50, 0, 0.9)'
    ctx.shadowBlur = 20
    ctx.fillText(this.milestoneMessage, this.width / 2, this.height / 2 - 50)
    ctx.shadowBlur = 0
    ctx.restore()
  }
  
  ctx.restore()
}

_drawBossHealthBar(ctx){
  if (!this.boss) return
  
  ctx.save()
  const barWidth = this.width * 0.6
  const barHeight = 30
  const barX = (this.width - barWidth) / 2
  const barY = 10
  const pct = Math.max(0, this.boss.hp / this.boss.maxHp)
  
  // Background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
  ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4)
  
  // Border
  ctx.strokeStyle = 'rgba(255, 50, 50, 0.9)'
  ctx.lineWidth = 2
  ctx.strokeRect(barX, barY, barWidth, barHeight)
  
  // Health bar
  ctx.fillStyle = `rgba(${Math.floor(255 * (1 - pct))}, ${Math.floor(255 * pct)}, 0, 0.9)`
  ctx.fillRect(barX, barY, barWidth * pct, barHeight)
  
  // HP text
  ctx.fillStyle = '#FFF'
  ctx.font = 'bold 14px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`BOSS - ${Math.ceil(this.boss.hp)}/${this.boss.maxHp}`, this.width / 2, barY + barHeight / 2)
  
  ctx.restore()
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

  _init(){
    this.reset()
  }

  reset(){
    // stop whatever's running
    try{ this.stop() }catch(e){}
    // reset collections
    this.entities = []
    this.bullets = []
    this.enemyBullets = []
    this.enemies = []
    this.pickups = []
    this.boss = null
    this.miniBoss = null
    // reset systems
    try{ this.waveSystem.reset() }catch(e){}
    try{ this.upgradeSystem.reset() }catch(e){}
    if(this.spawnSystem) this.spawnSystem.queue = []
    // reset particles
    this.particles = new ParticleSystem(this)
    // reset player in center
    const px = Math.max(20, Math.floor(this.worldWidth/2 - 18))
    const py = Math.max(20, Math.floor(this.worldHeight/2 - 18))
    this.player = new Player(this, px, py)
    this.entities.push(this.player)

    // basic counters/stats
    this.kills = 0
    this.wave = 0
    this.isRunning = false
    this.paused = false
    this.xp = 0
    this.level = 1
    this.xpToNext = 100

    // ensure camera fits and follows player
    try{ this.camera.viewW = this.width; this.camera.viewH = this.height }catch(e){}
    try{ this.camera.follow(this.player) }catch(e){}
    // apply mobile adjustments if flagged
    try{ if(this.isMobile) this.applyMobileSettings() }catch(e){}
  }

  applyMobileSettings(){
    // reduce player speed and zoom out a bit to show more world on small screens
    if(this.player){
      this.player.speed = Math.max(140, this.player.speed * 0.7)
    }
    if(this.camera){
      // zoom <1 => zoom out (show more world)
      this.camera.zoom = 0.85
      // ensure camera uses updated view sizes
      this.camera.viewW = this.width
      this.camera.viewH = this.height
      this.camera.follow(this.player)
    }
    // make UI smaller via body class so CSS can adapt
    try{ document.documentElement.classList.add('mobile-game') }catch(e){}
  }

  resize(w,h){
    this.width = w
    this.height = h
    if(this.camera){ this.camera.viewW = w; this.camera.viewH = h }
  }
}
