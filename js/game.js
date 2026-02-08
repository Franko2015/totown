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
    this.time = 0
    this.xp = 0
    this.level = 1
    this.xpToNext = 100
    this.boss = null
    this.miniBoss = null
    this.bossSpawnCount = 0
    
    // Sistema de puntos de habilidad: bolsa acumulable
    this.availableSkillPoints = 0  // Puntos no gastados disponibles

    // Sistema de guardado
    this.saveData = this.loadSaveData()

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

    this.postBossTimer = 0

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
      this.updateHUD()
      this.input.clearPressed()
      return
    }

    this.time += dt

    if (this.postBossTimer > 0) {
      this.postBossTimer -= dt
      if (this.postBossTimer < 0) this.postBossTimer = 0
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
          // Si la bala es penetrante y ya atravesó a este enemigo, continuar
          if (b.penetrating && b.piercedEnemies.has(en)) {
            continue
          }
          
          en.takeDamage(b.damage)
          
          // Si la bala no es penetrante, se destruye al impactar
          if (!b.penetrating) {
            b.alive = false
          } else {
            // Si es penetrante, marcar enemigo como atravesado
            b.piercedEnemies.add(en)
          }
          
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
          
          // Si la bala no es penetrante, salir del loop de enemigos
          if (!b.penetrating) {
            break
          }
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
        if (this.postBossTimer <= 0 && !this.player.invulnerable) {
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
            // XP suficiente para subir de nivel: lo necesario para el siguiente nivel + 10%
            const xpForNextLevel = this.xpToNext - this.xp
            const bonusXp = Math.ceil(xpForNextLevel * 1.1)
            this.addXp(Math.max(100, bonusXp))
            this._spawnRandomPickup(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2)
            this._spawnRandomPickup(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2)
            try{ this.particles.spawnExplosion(this.boss.x + this.boss.w/2, this.boss.y + this.boss.h/2, {count:50}) }catch(e){}

            this.postBossTimer = 2.0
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
        if (this.postBossTimer <= 0 && !this.player.invulnerable) {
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
      if (this.postBossTimer <= 0 && !this.player.invulnerable) {
        this.player.takeDamage(this.boss.contactDamage)
        if (this.player.hp <= 0) {
          this.gameOver()
          return
        }
      }
    }

    // miniboss vs player
    if (this.miniBoss && aabbIntersect(this.miniBoss, this.player)) {
      if (this.postBossTimer <= 0 && !this.player.invulnerable) {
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
    this.updateHUD()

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
  // Aplicar x2 si está activo
  if (this.player && this.player.xp2xActive) {
    amount *= 2
  }

  this.xp += amount

  // Subir todos los niveles que alcance la XP acumulada
  while (this.xp >= this.xpToNext) {
    this.xp -= this.xpToNext
    this.level += 1
    this.xpToNext = Math.floor(this.xpToNext * 1.4)

    // Screen shake
    this.shakeStrength = 15
    this.shakeTimer = 0.3

    // Milestones
    let milestone = ''
    if (this.level === 5) {
      milestone = '⚡ VIENE MINIBOSS! ⚡'
      this.shakeStrength = 20
    } 
    else if (this.level === 8) {
      milestone = '🔥 FUERZA PENETRANTE DESBLOQUEADA! 🔥'
      this.shakeStrength = 25
      if (this.player && this.player.penetratingShotLevel === 0) {
        this.player.penetratingShotLevel = 1
        console.log('✅ Fuerza Penetrante desbloqueada!')
      }
    }
    else if (this.level === 10) {
      milestone = '💀 HA APARECIDO EL BOSS! 💀'
      this.shakeStrength = 30
    } 
    else if (this.level % 5 === 0) {
      milestone = `🎯 LEVEL ${this.level}! 🎯`
      this.shakeStrength = 18
    }

    if (milestone) {
      this.milestoneMessage = milestone
      this.milestoneTimer = 2.0
    }

    // Punto de habilidad acumulable
    this.availableSkillPoints += 1
    console.log(`✅ Nivel ${this.level}. Puntos disponibles: ${this.availableSkillPoints}`)

    // Abrir menú de mejoras (opcional)
    this._openLevelUp()
  }
}


  _openLevelUp() {
    this.paused = true;
    const el = document.getElementById('levelUp');
    if (!el) return
    
    // Mostrar el diálogo
    el.classList.add('show'); 
    el.classList.remove('hide');
    try { if (this.audio) { this.audio.pauseBackground(); if(this.audio.playLevelUp) this.audio.playLevelUp() } } catch (e) { };

    // Actualizar título con puntos disponibles
    const title = el.querySelector('.lvl-title');
    if (title) {
      title.textContent = `Nivel ${this.level} - Puntos de Habilidad Disponibles: ${this.availableSkillPoints}`;
    }

    const pointsEl = document.getElementById('skillPointsLevelUp')
    if (pointsEl) {
      pointsEl.textContent = `${this.availableSkillPoints}`
    }

    // Configurar botones de mejora
    const mainBtns = el.querySelectorAll('button.upgrade-btn-main');
    const minusBtns = el.querySelectorAll('button.upgrade-btn-minus');
    const levelSpans = el.querySelectorAll('span.upgrade-level');
    
    // Handler para mejorar una habilidad
    const upgradeHandler = (e) => {
      const upType = e.currentTarget.getAttribute('data-upgrade');
      const applied = this.applyUpgrade(upType);
      if (applied && title) {
        // Actualizar título después de gastar un punto
        title.textContent = `Nivel ${this.level} - Puntos de Habilidad Disponibles: ${this.availableSkillPoints}`;

        if (pointsEl) {
          pointsEl.textContent = `${this.availableSkillPoints}`
        }

        // Re-actualizar estados de todos los botones
        this._updateUpgradeButtonStates(mainBtns, minusBtns, levelSpans);
        
        // Si no hay puntos disponibles, cerrar automáticamente el diálogo
        if (this.availableSkillPoints <= 0) {
          setTimeout(() => {
            el.classList.add('hide'); 
            el.classList.remove('show');
            this.paused = false;
            try { if (this.audio) this.audio.resumeBackground() } catch (e) { }
          }, 200);
        }
      }
    }
    
    // Configurar cada botón de mejora
    mainBtns.forEach((btn, idx) => {
      const upType = btn.getAttribute('data-upgrade');
      btn.removeEventListener('click', upgradeHandler);
      btn.addEventListener('click', upgradeHandler);
    });
    
    // Configurar botones de revertir
    minusBtns.forEach((btn, idx) => {
      const mainBtn = mainBtns[idx];
      const upType = mainBtn.getAttribute('data-upgrade');
      
      btn.onclick = (e) => {
        e.stopPropagation();
        const removed = this.removeUpgrade(upType);
        if (removed && title) {
          // Actualizar título después de recuperar un punto
          title.textContent = `Nivel ${this.level} - Puntos de Habilidad Disponibles: ${this.availableSkillPoints}`;

          if (pointsEl) {
            pointsEl.textContent = `${this.availableSkillPoints}`
          }

          // Re-actualizar estados de todos los botones
          this._updateUpgradeButtonStates(mainBtns, minusBtns, levelSpans);
        }
      };
    });
    
    // Actualizar estados iniciales de botones
    this._updateUpgradeButtonStates(mainBtns, minusBtns, levelSpans);
    
    // Botón de cierre (solo visible cuando no hay puntos)
    const closeBtn = document.getElementById('closeUpgradeBtn');
    if (closeBtn) {
      if (this.availableSkillPoints <= 0) {
        closeBtn.classList.remove('hide');
      } else {
        closeBtn.classList.add('hide');
      }
      closeBtn.onclick = () => {
        el.classList.add('hide'); 
        el.classList.remove('show');
        this.paused = false;
        try { if (this.audio) this.audio.resumeBackground() } catch (e) { }
      }
    }
    
    if (mainBtns[0]) mainBtns[0].focus();
  }

  _updateUpgradeButtonStates(mainBtns, minusBtns, levelSpans) {
    mainBtns.forEach((btn, idx) => {
      const upType = btn.getAttribute('data-upgrade');
      const canApply = this.upgradeSystem.canApplyUpgrade(upType);
      const level = this.upgradeSystem.getUpgradeLevel(upType);
      const max = this.upgradeSystem.upgradeStats[upType].max;
      const maxText = max === null ? '∞' : max;
      
      // Actualizar span del nivel
      if (levelSpans[idx]) {
        levelSpans[idx].textContent = `${level}/${maxText}`;
      }
      
      // Botón está habilitado si: puede aplicarse AND hay puntos disponibles
      const buttonEnabled = canApply && this.availableSkillPoints > 0;
      
      btn.disabled = !buttonEnabled;
      
      if (!buttonEnabled) {
        btn.style.opacity = '0.5';
        btn.style.cursor = 'not-allowed';
        
        // Mostrar razón por la que está deshabilitado
        if (upType === 'tripleShot' && this.upgradeSystem.upgradeStats['dualShot'].level < 3) {
          btn.title = `🔒 Requiere Doble Cañón Nivel 3`;
        } else if (max !== null && level >= max) {
          btn.title = 'Ya está al máximo nivel';
        } else if (this.availableSkillPoints <= 0) {
          btn.title = 'Sin puntos de habilidad disponibles';
        }
      } else {
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
        btn.title = '';
      }
    });
    
    // Actualizar botones de restar
    minusBtns.forEach((btn, idx) => {
      const upType = mainBtns[idx].getAttribute('data-upgrade');
      const level = this.upgradeSystem.getUpgradeLevel(upType);
      
      // Se puede restar si hay nivel en la mejora
      btn.disabled = (level <= 0);
      
      if (level > 0) {
        btn.style.opacity = '1';
        btn.title = 'Restar 1 punto de habilidad';
      } else {
        btn.style.opacity = '0.5';
        btn.title = 'Esta mejora no tiene niveles';
      }
    });
  }


applyUpgrade(up){
  if (!this.player) return false;
  
  // Verificar que hay puntos disponibles
  if (this.availableSkillPoints <= 0) {
    console.warn('❌ No hay puntos de habilidad disponibles');
    return false;
  }
  
  // Intentar aplicar la mejora
  const applied = this.upgradeSystem.applyUpgrade(up);
  
  if (applied) {
    // Gastar 1 punto de la bolsa
    this.availableSkillPoints -= 1;
    console.log(`✅ Mejora "${up}" aplicada. Puntos restantes: ${this.availableSkillPoints}`);
    
    // Guardar automáticamente la partida
    this.saveGame();
    
    return true;
  }
  
  return false;
}

removeUpgrade(up) {
  if (!this.player) return false;
  
  // Intentar remover la mejora
  const removed = this.upgradeSystem.removeUpgrade(up);
  
  if (removed) {
    // Devolver 1 punto a la bolsa
    this.availableSkillPoints += 1;
    console.log(`⬅️ Mejora "${up}" revertida. Puntos disponibles: ${this.availableSkillPoints}`);
    
    // Guardar automáticamente la partida
    this.saveGame();
    
    return true;
  }
  
  return false;
}

render(){
  const ctx = this.ctx;
  ctx.clearRect(0, 0, this.width, this.height);

  // draw background (futuristic, but playable)
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, this.width, this.height)
  bg.addColorStop(0, '#040915')
  bg.addColorStop(0.45, '#070d1f')
  bg.addColorStop(1, '#0a1326')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, this.width, this.height);

  // subtle vignette
  const vig = ctx.createRadialGradient(this.width / 2, this.height / 2, 50, this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.75)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(0,0,0,0.45)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, this.width, this.height)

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

  // draw biome tiles (cyber palette)
  const colors = ['#061a2b', '#071d2a', '#081525', '#15102a'];
  for (let r = 0; r < this.mapRows; r++) {
    for (let c = 0; c < this.mapCols; c++) {
      const b = this.map[r][c];
      ctx.fillStyle = colors[b] || '#112';
      ctx.fillRect(c * this.tileSize, r * this.tileSize, this.tileSize, this.tileSize);
    }
  }

  // background grid (subtle + readable)
  ctx.save()
  ctx.lineWidth = 1

  ctx.strokeStyle = 'rgba(79, 252, 255, 0.05)'
  for (let gx = 0; gx < this.worldWidth; gx += 100) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, this.worldHeight); ctx.stroke()
  }
  for (let gy = 0; gy < this.worldHeight; gy += 100) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(this.worldWidth, gy); ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(255, 79, 216, 0.05)'
  for (let gx = 0; gx < this.worldWidth; gx += 400) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, this.worldHeight); ctx.stroke()
  }
  for (let gy = 0; gy < this.worldHeight; gy += 400) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(this.worldWidth, gy); ctx.stroke()
  }
  ctx.restore()

  // world boundary frame (so you feel the playable limits)
  ctx.save()
  ctx.strokeStyle = 'rgba(79, 252, 255, 0.18)'
  ctx.lineWidth = 4
  ctx.strokeRect(0, 0, this.worldWidth, this.worldHeight)
  ctx.strokeStyle = 'rgba(255, 79, 216, 0.10)'
  ctx.lineWidth = 2
  ctx.strokeRect(6, 6, this.worldWidth - 12, this.worldHeight - 12)
  ctx.restore()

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

    // draw dynamic reticle in screen space - solo mira sin cursor
    try{
      const mx = this.input.mouse.x
      const my = this.input.mouse.y
      ctx.save()
      
      // Solo mostrar la mira (crosshair) si el juego está activo
      if (this.isRunning && !this.paused) {
        document.body.style.cursor = 'none'
        
        // reticle center
        ctx.beginPath()
        ctx.fillStyle = 'rgba(255, 255, 200, 0.95)'
        ctx.arc(mx, my, 4, 0, Math.PI*2)
        ctx.fill()
        
        // small crosshair
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(mx-10, my); ctx.lineTo(mx-4, my); ctx.moveTo(mx+4, my); ctx.lineTo(mx+10, my);
        ctx.moveTo(mx, my-10); ctx.lineTo(mx, my-4); ctx.moveTo(mx, my+4); ctx.lineTo(mx, my+10); ctx.stroke()
      } else {
        // Si no está en juego, mostrar cursor normal
        document.body.style.cursor = 'auto'
      }
      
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
    const distance = 500
    const x = px + Math.cos(angle) * distance
    const y = py + Math.sin(angle) * distance
    this.bossSpawnCount += 1
    this.boss = new Boss(this, x, y, { appearance: this.bossSpawnCount })
    
    // Mostrar banner de aparición del boss
    this.milestoneMessage = '¡CARLITOS TRUM se acerca a Tibocs!'
    this.milestoneTimer = 3.0
    this.shakeStrength = 35
  }

_spawnMiniBoss(){
  if (this.miniBoss) return // Only one miniboss at a time
  const px = this.player.x + this.player.w / 2
  const py = this.player.y + this.player.h / 2
  const angle = Math.random() * Math.PI * 2
  const distance = 500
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
  
  y += 16
  
  for (let i = 0; i < upgrades.length; i++) {
    const level = this.upgradeSystem.getUpgradeLevel(upgrades[i])
    const max = this.upgradeSystem.upgradeStats[upgrades[i]].max
    
    // Skip tripleShot if dualShot < 3 - show as locked instead
    if (upgrades[i] === 'tripleShot' && this.upgradeSystem.upgradeStats['dualShot'].level < 3) {
      const dualLevel = this.upgradeSystem.upgradeStats['dualShot'].level
      ctx.fillStyle = 'rgba(150, 80, 80, 0.8)' // Reddish for locked
      y += 14
      continue
    }
    
    const maxText = max === null ? '∞' : max
    const text = `${upgradeLabels[i]}: ${level}/${maxText}`
    
    // Color based on level
    if (max !== null && level >= max) ctx.fillStyle = 'rgba(255, 150, 100, 0.95)' // Orange when maxed
    else if (level > 0) ctx.fillStyle = 'rgba(100, 220, 255, 0.95)' // Cyan for active upgrades
    else ctx.fillStyle = 'rgba(200, 200, 200, 0.7)' // Gray for unused
    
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
    ctx.shadowBlur = 0
  }
  
  // Draw kill streak - esquina inferior derecha
  if (this.killStreak > 1) {
    ctx.fillStyle = 'rgba(255, 100, 100, 0.95)'
    ctx.font = 'bold 20px Arial'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.shadowColor = 'rgba(255, 50, 50, 0.8)'
    ctx.shadowBlur = 10
    ctx.fillText(`🔥 STREAK: ${this.killStreak}`, this.width - 10, this.height - 10)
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
  const barY = this.height - 50 // Mover a parte inferior central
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
  
  ctx.restore()
}

gameOver(){
  this.stop()
  const go = document.getElementById('gameOver')
  if(go){ go.classList.add('show'); go.classList.remove('hide') }
  localStorage.clear() // Clear save data on game over
  document.getElementById('finalScore').textContent = this.kills
  if (this.kills > this.best) {
    this.best = this.kills
    localStorage.setItem('bestScore', String(this.best));
    localStorage.setItem('bestLevel', String(this.level));
  }
  
  // Guardar en leaderboard si está disponible la función
  if (window.saveLeaderboardRecord) {
    const teamName = prompt('🏆 ¡Nuevo récord! 🏆\n\nIngresa el nombre de tu equipo:');
    if (teamName && teamName.trim()) {
      window.saveLeaderboardRecord(teamName.trim(), this.kills * 10);
    }
  }
  
  // Restaurar cursor del mouse
  document.body.style.cursor = 'auto'
  // play game over audio if available
  try { if (this.audio) this.audio.playGameOver() } catch (e) { }
}

  _init(){
    this.reset()
  }

  reset(opts = {}){
    const useSaveData = (opts.useSaveData !== undefined) ? opts.useSaveData : true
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

    // Si hay datos guardados, los aplicamos. Si no, usamos valores por defecto
    if (useSaveData && this.saveData) {
      this.applySaveData()
    } else {
      // basic counters/stats (valores por defecto)
      this.kills = 0
      this.wave = 0
      this.waveSystem.wave = 0
      this.isRunning = false
      this.paused = false
      this.xp = 0
      this.level = 1
      this.xpToNext = 100
      this.availableSkillPoints = 0
      this.bossSpawnCount = 0
    }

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

  // Sistema de guardado/carga
  loadSaveData() {
    try {
      const saved = localStorage.getItem('shooterGameSave')
      if (!saved) return null
      
      const data = JSON.parse(saved)
      // Validar que los datos sean válidos
      if (data && typeof data.level === 'number' && data.level >= 1) {
        console.log('📂 Partida cargada:', data)
        return data
      }
    } catch (e) {
      console.warn('Error al cargar partida:', e)
    }
    return null
  }

  saveGame() {
    if (!this.player) return
    
    try {
      const saveData = {
        level: this.level,
        xp: this.xp,
        xpToNext: this.xpToNext,
        wave: this.wave,
        kills: this.kills,
        availableSkillPoints: this.availableSkillPoints,
        bossSpawnCount: this.bossSpawnCount,
        upgrades: {},
        playerStats: {
          speed: this.player.speed,
          damage: this.player.damage,
          maxHp: this.player.maxHp,
          hp: this.player.hp,
          shootCooldown: this.player.shootCooldown,
          dualShotLevel: this.player.dualShotLevel || 0,
          tripleShotLevel: this.player.tripleShotLevel || 0
        },
        timestamp: Date.now()
      }
      
      // Guardar niveles de mejoras
      Object.keys(this.upgradeSystem.upgradeStats).forEach(key => {
        saveData.upgrades[key] = this.upgradeSystem.upgradeStats[key].level
      })
      
      localStorage.setItem('shooterGameSave', JSON.stringify(saveData))
      console.log('💾 Partida guardada:', saveData)
      
      // Mostrar indicador visual de guardado
      this.showSaveIndicator()
    } catch (e) {
      console.warn('Error al guardar partida:', e)
    }
  }

  updateHUD() {
    // Actualizar elementos del HUD principal
    const waveEl = document.getElementById('wave')
    const scoreEl = document.getElementById('score')
    const levelEl = document.getElementById('level')
    const xpEl = document.getElementById('xp')
    const xpToNextEl = document.getElementById('xpToNext')
    const killsEl = document.getElementById('kills')
    const skillPointsEl = document.getElementById('skillPoints')
    const healthBarEl = document.getElementById('healthBar')
    const healthTextEl = document.getElementById('healthText')
    const playerNameEl = document.getElementById('playerName')
    
    if (waveEl) waveEl.innerHTML = this.waveSystem.wave
    if (scoreEl) scoreEl.innerHTML = this.kills * 10
    if (levelEl) levelEl.innerHTML = this.level
    if (xpEl) xpEl.innerHTML = this.xp
    if (xpToNextEl) xpToNextEl.innerHTML = this.xpToNext
    if (killsEl) killsEl.innerHTML = this.kills
    if (skillPointsEl) skillPointsEl.innerHTML = this.availableSkillPoints

    // XP bar visual (CSS variable)
    try {
      const xpItem = xpEl ? xpEl.closest('.hud-item') : null
      if (xpItem) {
        const pct = this.xpToNext > 0 ? (this.xp / this.xpToNext) : 0
        xpItem.style.setProperty('--pct', `${Math.max(0, Math.min(1, pct)) * 100}%`)
      }
    } catch (e) {}
    
    // Actualizar barra de vida con nombre del jugador
    if (this.player && healthBarEl && healthTextEl) {
      const healthPercent = (this.player.hp / this.player.maxHp) * 100
      healthBarEl.style.width = `${healthPercent}%`
      if (playerNameEl) playerNameEl.innerHTML = 'Tibocs'
      healthTextEl.innerHTML = `${Math.floor(this.player.hp)}/${Math.floor(this.player.maxHp)}`
      
      // Cambiar color de la barra de vida según la salud
      if (healthPercent > 60) {
        healthBarEl.style.background = 'linear-gradient(90deg, #44ff44, #66ff66)'
      } else if (healthPercent > 30) {
        healthBarEl.style.background = 'linear-gradient(90deg, #ffaa44, #ffcc66)'
      } else {
        healthBarEl.style.background = 'linear-gradient(90deg, #ff4444, #ff6666)'
      }
    }
    
    // Actualizar controles superiores si existen
    const topWaveEl = document.querySelector('#topControls #wave .tc-text')
    const topScoreEl = document.querySelector('#topControls #score .tc-text')
    const topLevelEl = document.querySelector('#topControls #level .tc-text')
    const topXpEl = document.querySelector('#topControls #xp .tc-text')
    
    if (topWaveEl) topWaveEl.innerHTML = `Oleada: ${this.wave}`
    if (topScoreEl) topScoreEl.innerHTML = `Puntos: ${this.kills * 10}`
    if (topLevelEl) topLevelEl.innerHTML = `Nivel: ${this.level}`
    if (topXpEl) topXpEl.innerHTML = `XP: ${this.xp}/${this.xpToNext}`
  }

  showSaveIndicator() {
    const indicator = document.getElementById('saveIndicator')
    if (indicator) {
      indicator.classList.add('show')
      setTimeout(() => {
        indicator.classList.remove('show')
      }, 2000)
    }
  }

  applySaveData() {
    if (!this.saveData) return
    
    try {
      // Restaurar nivel y XP
      this.level = this.saveData.level
      this.xp = this.saveData.xp
      this.xpToNext = this.saveData.xpToNext
      this.wave = this.saveData.wave
      this.waveSystem.wave = this.saveData.wave
      this.kills = this.saveData.kills
      this.availableSkillPoints = this.saveData.availableSkillPoints
      this.bossSpawnCount = this.saveData.bossSpawnCount ?? Math.floor((this.wave || 0) / 10)
      
      // Restaurar mejoras
      if (this.saveData.upgrades) {
        Object.keys(this.saveData.upgrades).forEach(key => {
          if (this.upgradeSystem.upgradeStats[key]) {
            this.upgradeSystem.upgradeStats[key].level = this.saveData.upgrades[key]
          }
        })
      }
      
      // Restaurar estadísticas del jugador (después de crearlo)
      if (this.player && this.saveData.playerStats) {
        const stats = this.saveData.playerStats
        this.player.speed = stats.speed
        this.player.damage = stats.damage
        this.player.maxHp = stats.maxHp
        this.player.hp = stats.hp
        this.player.shootCooldown = stats.shootCooldown
        this.player.dualShotLevel = stats.dualShotLevel
        this.player.tripleShotLevel = stats.tripleShotLevel
      }
      
      console.log('✅ Datos de partida aplicados')
    } catch (e) {
      console.warn('Error al aplicar datos guardados:', e)
    }
  }

  deleteSave() {
    try {
      localStorage.removeItem('shooterGameSave')
      this.saveData = null
      console.log('🗑️ Partida eliminada')
    } catch (e) {
      console.warn('Error al eliminar partida:', e)
    }
  }
}
