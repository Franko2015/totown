import Camera from './engine/Camera.js'
import ParticleSystem from './ParticleSystem.js'
import Player from './entities/Player.js'
import Enemy from './entities/Enemy.js'
import Projectile from './entities/Projectile.js'
import Pickup from './entities/Pickup.js'
import Structure from './entities/Structure.js'
import { buildArena, drawObstacle, THEMES } from './systems/Arena.js'
import { StoryDirector, EndlessDirector } from './systems/Director.js'
import { rollUpgrades, applyUpgrade } from './data/upgrades.js'
import { getDifficulty } from './data/difficulty.js'
import { CHAPTERS } from './data/chapters.js'
import { drawHUD, drawMenuBackground } from './ui/HUD.js'
import { TAU, clamp, rand, dist2, overlap, segCircle, angleDiff, circle } from './engine/util.js'

export default class Game {
  constructor(canvas, input, audio, save) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.input = input
    this.audio = audio
    this.save = save
    this.settings = save.data.settings
    this.camera = new Camera()
    this.particles = new ParticleSystem()
    this.dpr = 1
    this.width = 800
    this.height = 600
    this.state = 'menu'
    this.mode = null
    this.ui = null
    this.world = { w: 2400, h: 1600 }
    this.time = 0
    this.menuT = 0
    this.diff = getDifficulty('normal')
    this.diffId = 'normal'
    this.checkpoint = null
    this._clearWorld()
  }

  _clearWorld() {
    this.player = null
    this.enemies = []
    this.pBullets = []
    this.eBullets = []
    this.pickups = []
    this.structures = []
    this.bosses = []
    this.obstacles = []
    this.telegraphs = []
    this.lasers = []
    this.texts = []
    this.banners = []
    this.radioQ = []
    this.radioCur = null
    this.particles.clear()
    this.director = null
    this.arena = null
    this.bossGroup = null
    this.warnT = 0
    this.hurtT = 0
  }

  resize(w, h, dpr) {
    this.width = w
    this.height = h
    this.dpr = dpr
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.camera.resize(w, h)
    if (this.player) this.camera.center(this.player.x, this.player.y)
  }

  // ------------------------------------------------------------------
  // Inicio de partidas
  // ------------------------------------------------------------------
  _newRun(mode, diffId, themeName, reserved = []) {
    this._clearWorld()
    this.mode = mode
    this.diffId = diffId
    this.diff = getDifficulty(diffId)
    this.hpScale = 1
    this.bossScale = 1
    this.arena = buildArena(this, themeName, reserved)
    this.obstacles = this.arena.obstacles
    this.theme = this.arena.theme
    this.player = new Player(this, this.world.w / 2, this.world.h / 2 + 220)
    this.stats = { kills: 0, score: 0, combo: 0, comboT: 0, maxCombo: 0, damageTaken: 0, hits: 0, level: 1, xp: 0, xpNeed: 12, wave: 0 }
    this.pendingLevels = 0
    this.levelUpTitle = null
    this.levelUpSub = null
    this.runTime = 0
    this.time = 0
    this.freezeT = 0
    this.slowT = 0
    this.deathT = 0
    this.hpGhost = this.player.hp
    this.camera.worldW = this.world.w
    this.camera.worldH = this.world.h
    this.camera.center(this.player.x, this.player.y)
  }

  startStory(index, diffId, opts = {}) {
    const ch = CHAPTERS[index]
    const reserved = []
    for (const o of ch.objectives) if (o.positions) for (const [fx, fy] of o.positions) reserved.push({ x: fx * this.world.w, y: fy * this.world.h })
    this._newRun('story', diffId, ch.theme, reserved)
    this.chapterIndex = index
    this.chapter = ch
    this.hpScale = 1 + index * 0.3
    const p = this.player
    p.damage *= 1 + index * 0.2
    p.maxHp += index * 20
    p.hp = p.maxHp
    if (opts.checkpoint) {
      p.restore(opts.checkpoint.player)
      Object.assign(this.stats, opts.checkpoint.stats)
      this.runTime = opts.checkpoint.runTime
    } else {
      this.checkpoint = null
    }
    this.director = new StoryDirector(this, index, { fromCheckpoint: !!opts.checkpoint })
    this.audio.music('level', ch.transpose || 0)
    this.state = 'playing'
    this.ui.closeAll()
    this.director.next()
  }

  startEndless(diffId) {
    this._newRun('endless', diffId, 'arena')
    this.checkpoint = null
    this.chapter = null
    this.director = new EndlessDirector(this)
    this.audio.music('level', 0)
    this.state = 'playing'
    this.ui.closeAll()
    this.banner('SUPERVIVENCIA', 'Aguanta todo lo que puedas', '#4fc3f7', 2.5)
  }

  restart() {
    if (this.mode === 'story') this.startStory(this.chapterIndex, this.diffId)
    else this.startEndless(this.diffId)
  }

  retryCheckpoint() {
    if (!this.checkpoint) return this.restart()
    this.startStory(this.chapterIndex, this.diffId, { checkpoint: this.checkpoint })
  }

  saveCheckpoint() {
    this.checkpoint = { player: this.player.serialize(), stats: { ...this.stats }, runTime: this.runTime }
  }

  quitToMenu() {
    this.state = 'menu'
    this.mode = null
    this._clearWorld()
    this.audio.duck(false)
    this.audio.music('menu')
    this.ui.showTitle()
  }

  pause() {
    if (this.state !== 'playing') return
    this.state = 'paused'
    this.audio.duck(true)
    this.ui.openPause()
  }

  resume() {
    this.state = 'playing'
    this.audio.duck(false)
    this.ui.closeAll()
  }

  // ------------------------------------------------------------------
  // Diálogos y subidas de nivel (pausan la simulación)
  // ------------------------------------------------------------------
  openDialogue(lines, onDone, opts = {}) {
    this.state = 'dialogue'
    this.ui.dialogue(lines, () => {
      this.state = 'playing'
      if (this.player) this.player.inv = Math.max(this.player.inv, 0.8)
      onDone && onDone()
    }, opts)
  }

  grantLevelUps(n, title, sub) {
    this.pendingLevels += n
    this.levelUpTitle = title
    this.levelUpSub = sub
  }

  openLevelUp() {
    this.state = 'levelup'
    this.audio.sfx('levelup')
    const choices = rollUpgrades(this.player, 3)
    const title = this.levelUpTitle || `¡NIVEL ${this.stats.level}!`
    const sub = this.levelUpSub || (this.pendingLevels > 1 ? `Elige una mejora · ${this.pendingLevels} pendientes` : 'Elige una mejora')
    this.ui.openLevelUp({ title, sub, choices, player: this.player }, (id) => {
      applyUpgrade(this.player, id)
      this.pendingLevels--
      if (this.pendingLevels > 0) {
        this.openLevelUp()
      } else {
        this.levelUpTitle = null
        this.levelUpSub = null
        this.state = 'playing'
        this.ui.closeAll()
        this.player.inv = Math.max(this.player.inv, 0.6)
      }
    })
  }

  // ------------------------------------------------------------------
  // Bucle
  // ------------------------------------------------------------------
  frame(dt) {
    this.menuT += dt
    if (this.state === 'playing') {
      if (this.input.pause() && this.deathT <= 0) {
        this.input.consumeAll()
        this.pause()
      } else {
        this.update(dt)
      }
    }
    this.render(dt)
  }

  update(realDt) {
    this.camera.update(realDt)
    if (this.freezeT > 0) { this.freezeT -= realDt; return }
    let dt = realDt
    if (this.slowT > 0) { this.slowT -= realDt; dt *= 0.35 }
    this.time += dt
    this.runTime += dt
    const p = this.player

    if (this.deathT > 0) {
      this.deathT -= realDt
      if (this.deathT <= 0) { this.defeat(); return }
    } else {
      this.director.update(dt)
      if (this.state !== 'playing') return
    }

    p.update(dt)

    for (const e of this.enemies) e.update(dt)
    this._separate()
    for (const s of this.structures) s.update(dt)
    for (const b of this.bosses) b.update(dt)
    for (const b of this.pBullets) b.update(dt)
    for (const b of this.eBullets) b.update(dt)
    for (const pk of this.pickups) pk.update(dt)
    this._updateHazards(dt)

    // autodestrucción (kamikazes)
    for (const e of this.enemies) {
      if (e.alive && e.hp <= 0) { e.alive = false; this.killEnemy(e, true) }
    }

    if (p.alive) this._collide()

    this.enemies = this.enemies.filter((e) => e.alive)
    this.pBullets = this.pBullets.filter((b) => b.alive)
    this.eBullets = this.eBullets.filter((b) => b.alive)
    this.pickups = this.pickups.filter((pk) => pk.alive)
    this.structures = this.structures.filter((s) => s.alive)
    this.bosses = this.bosses.filter((b) => b.alive)

    // combo
    if (this.stats.comboT > 0) {
      this.stats.comboT -= dt
      if (this.stats.comboT <= 0) this.stats.combo = 0
    }

    this.particles.update(dt)
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i]
      t.t += dt
      t.y += t.vy * dt
      t.vy *= Math.exp(-dt * 3)
      if (t.t >= t.dur) this.texts.splice(i, 1)
    }
    for (let i = this.banners.length - 1; i >= 0; i--) {
      this.banners[i].t += realDt
      if (this.banners[i].t >= this.banners[i].dur) this.banners.splice(i, 1)
    }
    this._updateRadio(realDt)
    if (this.warnT > 0) this.warnT -= realDt
    if (this.hurtT > 0) this.hurtT -= realDt
    this.hpGhost += (p.hp - this.hpGhost) * Math.min(1, realDt * (p.hp < this.hpGhost ? 2.5 : 20))

    // cámara: sigue al jugador con un poco de anticipación hacia donde apunta
    const look = this.input.device === 'kb' ? 90 : 70
    this.camera.follow(p.x + Math.cos(p.aim) * look, p.y + Math.sin(p.aim) * look, realDt)

    if (this.pendingLevels > 0 && p.alive && this.state === 'playing' && this.deathT <= 0) this.openLevelUp()
  }

  _separate() {
    const arr = this.enemies
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i]
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const rr = a.r + b.r
        const d2 = dx * dx + dy * dy
        if (d2 < rr * rr && d2 > 0.01) {
          const d = Math.sqrt(d2)
          const push = (rr - d) * 0.5
          const ux = dx / d, uy = dy / d
          a.x -= ux * push; a.y -= uy * push
          b.x += ux * push; b.y += uy * push
        }
      }
    }
  }

  _updateHazards(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i]
      t.t += dt
      if (t.follow) {
        if (!t.follow.alive) { this.telegraphs.splice(i, 1); continue }
        t.x = t.follow.x
        t.y = t.follow.y
      }
      if (t.t >= t.dur) this.telegraphs.splice(i, 1)
    }
    const p = this.player
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const L = this.lasers[i]
      L.t += dt
      if (L.owner) {
        if (!L.owner.alive) { this.lasers.splice(i, 1); continue }
        L.x = L.owner.x
        L.y = L.owner.y
      }
      L.angle += (L.rot || 0) * dt
      if (L.t >= L.dur) { this.lasers.splice(i, 1); continue }
      if (p.alive && L.t > 0.1) {
        const x2 = L.x + Math.cos(L.angle) * L.len, y2 = L.y + Math.sin(L.angle) * L.len
        if (segCircle(L.x, L.y, x2, y2, p.x, p.y, p.r + L.width * 0.35)) this.damagePlayer(L.damage, p.x - Math.cos(L.angle + Math.PI / 2) * 10, p.y)
      }
    }
  }

  _targets() {
    const out = []
    for (const e of this.enemies) if (e.alive && e.active) out.push(e)
    for (const s of this.structures) if (s.alive) out.push(s)
    for (const b of this.bosses) if (b.alive && !b.untargetable) out.push(b)
    return out
  }

  _collide() {
    const p = this.player
    const targets = this._targets()

    // balas del jugador
    for (const b of this.pBullets) {
      if (!b.alive) continue
      for (const t of targets) {
        if (!t.alive) continue
        const rr = b.r + t.r
        if (dist2(b.x, b.y, t.x, t.y) >= rr * rr) continue
        if (b.hit && b.hit.has(t)) continue
        const sp = Math.hypot(b.vx, b.vy) || 1
        this.damageTarget(t, b.damage, b.crit, (b.vx / sp) * 140, (b.vy / sp) * 140)
        this.particles.burst(b.x, b.y, { count: 4, color: b.color, speedMax: 200, lifeMax: 0.25, spark: true })
        if (b.explosive) this.explosion(b.x, b.y, 38 + b.explosive * 16, { enemyDmg: b.damage * 0.22 * b.explosive, color: '#ffb347', small: true })
        if (b.pierce > 0) {
          b.pierce--
          ;(b.hit ||= new Set()).add(t)
        } else {
          b.alive = false
          break
        }
      }
      if (!b.alive) continue
      for (const e of this.eBullets) {
        if (e.shootable && e.alive && overlap(b, e)) {
          e.alive = false
          b.alive = false
          this.explosion(e.x, e.y, 30, { color: '#ff9a3c', small: true })
          this.addScore(5)
          break
        }
      }
    }

    // orbitales
    if (p.orbitals > 0) {
      for (const o of p.orbitalPositions()) {
        for (const e of this.eBullets) {
          if (e.alive && overlap(o, e)) {
            e.alive = false
            this.particles.burst(e.x, e.y, { count: 4, color: '#7ad7ff', speedMax: 140, lifeMax: 0.3 })
          }
        }
        for (const t of targets) {
          if (t.alive && overlap(o, t) && (t._orbT || 0) < this.time) {
            t._orbT = this.time + 0.3
            this.damageTarget(t, p.damage * 0.8, false, 0, 0)
          }
        }
      }
    }

    // impulso dañino
    if (p.dashTime > 0 && p.dashDamage > 0) {
      for (const t of targets) {
        if (t.alive && !p.dashHits.has(t) && overlap(p, t, 6)) {
          p.dashHits.add(t)
          this.damageTarget(t, p.dashDamage + p.damage, false, p.dx * 200, p.dy * 200)
        }
      }
    }

    // balas enemigas contra el jugador
    for (const e of this.eBullets) {
      if (e.alive && overlap(e, p, -3) && this.damagePlayer(e.damage, e.x, e.y)) e.alive = false
    }

    // contacto
    for (const t of targets) {
      if (!t.alive || t.kind === 'structure') continue
      if (overlap(t, p, -2)) this.damagePlayer(t.kind === 'boss' ? t.contactDmg : t.dmg, t.x, t.y)
    }
  }

  // ------------------------------------------------------------------
  // Daño y muertes
  // ------------------------------------------------------------------
  damageTarget(t, dmg, crit = false, kx = 0, ky = 0) {
    if (!t.alive) return
    if (t.invulnerable) {
      this.particles.burst(t.x, t.y, { count: 2, color: '#9cf', speedMax: 120, lifeMax: 0.2 })
      return
    }
    const mult = t.damageMult ? t.damageMult() : 1
    t.hit(dmg, kx, ky)
    if (this.settings.dmgNumbers) {
      const shown = Math.max(1, Math.round(dmg * mult))
      this.floatText(t.x + rand(-10, 10), t.y - t.r - 6, String(shown), crit ? '#ffe14d' : mult < 0.5 ? '#8a9bb0' : '#ffffff', crit ? 18 : 13)
    }
    this.audio.sfx(crit ? 'crit' : 'hit')
    if (t.hp <= 0 && t.alive) {
      t.alive = false
      if (t.kind === 'enemy') this.killEnemy(t)
      else if (t.kind === 'structure') this.destroyStructure(t)
      else if (t.kind === 'boss') this.killBoss(t)
    }
  }

  killEnemy(e, selfDestruct = false) {
    const T = e.T
    this.particles.burst(e.x, e.y, { count: 14, color: e.color, speedMax: 320, spark: true, lifeMax: 0.5 })
    this.particles.ring(e.x, e.y, { r1: e.r * 2.6, color: e.color, life: 0.25 })
    if (e.type === 'kamikaze') this.explosion(e.x, e.y, 95, { playerDmg: T.dmg, enemyDmg: 60, color: '#ff8a00' })
    if (T.split) for (let i = 0; i < 2; i++) this.spawnEnemy(T.split, e.x + rand(-12, 12), e.y + rand(-12, 12), { instant: true })
    if (e.carrier) this.dropPickup('core', e.x, e.y)
    if (selfDestruct) return

    this.audio.sfx('kill')
    const st = this.stats
    st.kills++
    st.combo++
    st.comboT = 2.6
    st.maxCombo = Math.max(st.maxCombo, st.combo)
    this.addScore(T.score)
    this.dropPickup('xp', e.x, e.y, T.xp)
    const p = this.player
    const healChance = p.hp / p.maxHp < 0.35 ? 0.06 : 0.025
    const r = Math.random()
    if (r < healChance) this.dropPickup('heal', e.x, e.y)
    else if (r < healChance + 0.012) this.dropPickup('emp', e.x, e.y)
    else if (r < healChance + 0.018) this.dropPickup('magnet', e.x, e.y)
    p.emp = Math.min(p.empMax, p.emp + 3.2 * p.empGain)
    if (p.lifesteal) p.hp = Math.min(p.maxHp, p.hp + p.lifesteal)
    this.director && this.director.onKill(e)
  }

  destroyStructure(s) {
    this.explosion(s.x, s.y, s.r * 2.2, { color: s.color })
    this.particles.burst(s.x, s.y, { count: 40, color: s.color, speedMax: 420, spark: true, lifeMax: 0.8 })
    this.shake(12, 0.4)
    this.input.rumble(0.5, 0.5, 200)
    this.addScore(s.type === 'pod' ? 100 : 250)
    for (let i = 0; i < 3; i++) this.dropPickup('xp', s.x, s.y, 5)
    if (s.owner && s.owner.onPodDestroyed) s.owner.onPodDestroyed(s)
    this.director && this.director.onStructure(s)
  }

  killBoss(b) {
    this.particles.burst(b.x, b.y, { count: 80, color: b.color, speedMax: 600, spark: true, lifeMax: 1.2, sizeMax: 5 })
    this.particles.burst(b.x, b.y, { count: 40, color: '#ffffff', speedMax: 300, lifeMax: 0.8 })
    for (let i = 0; i < 3; i++) this.particles.ring(b.x, b.y, { r1: 120 + i * 90, color: b.color, life: 0.5 + i * 0.2, width: 8 })
    this.shake(24, 1.0)
    this.slowT = 1.2
    this.freezeT = 0.12
    this.audio.sfx('bossDie')
    this.input.rumble(1, 1, 700)
    b.onDeath && b.onDeath()
    this.addScore(2500)
    for (let i = 0; i < 14; i++) this.dropPickup('xp', b.x + rand(-30, 30), b.y + rand(-30, 30), 8)
    this.dropPickup('heal', b.x, b.y)
    this.floatText(b.x, b.y - b.r - 20, `¡${b.name} DERROTADO!`, b.color, 22)

    const group = this.bossGroup
    if (!group || group.members.every((m) => !m.alive || m === b)) {
      for (const e of this.eBullets) { if (e.alive) this.particles.burst(e.x, e.y, { count: 2, color: e.color, speedMax: 100, lifeMax: 0.3 }); e.alive = false }
      for (const e of this.enemies) {
        if (e.alive) { e.alive = false; this.particles.burst(e.x, e.y, { count: 10, color: e.color, speedMax: 260 }) }
      }
      for (const s of this.structures) if (s.type === 'pod') s.alive = false
      this.lasers.length = 0
      this.telegraphs.length = 0
      for (const pk of this.pickups) if (pk.type === 'xp') pk.magnetized = true
      this.audio.music(this.mode === 'story' ? 'calm' : 'level', 0)
    }
  }

  damagePlayer(base, sx, sy) {
    const p = this.player
    if (!p.alive || p.inv > 0 || p.dashTime > 0 || this.state !== 'playing' || this.deathT > 0) return false
    const amt = base * this.diff.enemyDmg
    p.hp -= amt
    p.inv = 0.9
    p.flash = 0.2
    this.stats.damageTaken += amt
    this.stats.hits++
    this.stats.combo = 0
    this.stats.comboT = 0
    this.hurtT = 0.35
    this.shake(10, 0.25)
    this.freezeT = 0.045
    this.input.rumble(0.7, 0.4, 180)
    this.audio.sfx('hurt')
    this.particles.burst(p.x, p.y, { count: 14, color: '#ff4d6d', speedMax: 280, spark: true })
    if (sx !== undefined) {
      const a = Math.atan2(p.y - sy, p.x - sx)
      p.vx += Math.cos(a) * 320
      p.vy += Math.sin(a) * 320
    }
    if (p.hp <= 0) this.playerDie()
    return true
  }

  playerDie() {
    const p = this.player
    p.hp = 0
    p.alive = false
    this.deathT = 1.8
    this.slowT = 1.8
    this.explosion(p.x, p.y, 120, { color: '#4ff0d0' })
    this.particles.burst(p.x, p.y, { count: 60, color: '#4ff0d0', speedMax: 500, spark: true, lifeMax: 1.2 })
    this.shake(22, 0.8)
    this.input.rumble(1, 1, 600)
    this.audio.music(null)
  }

  explosion(x, y, radius, o = {}) {
    const col = o.color || '#ffb347'
    this.particles.ring(x, y, { r1: radius, color: col, life: o.small ? 0.22 : 0.4, width: o.small ? 3 : 6 })
    this.particles.burst(x, y, { count: o.small ? 8 : 26, color: col, speedMax: radius * 4, lifeMax: o.small ? 0.3 : 0.6 })
    if (!o.small) { this.shake(8, 0.25); this.audio.sfx('explode') } else this.audio.sfx('pop')
    const p = this.player
    if (o.playerDmg && p.alive && dist2(p.x, p.y, x, y) < (radius + p.r) ** 2) this.damagePlayer(o.playerDmg, x, y)
    if (o.enemyDmg) {
      for (const t of this._targets()) {
        if (t.alive && dist2(t.x, t.y, x, y) < (radius + t.r) ** 2) {
          const a = Math.atan2(t.y - y, t.x - x)
          this.damageTarget(t, o.enemyDmg, false, Math.cos(a) * 200, Math.sin(a) * 200)
        }
      }
    }
  }

  empBlast(x, y, R, dmg) {
    this.particles.ring(x, y, { r1: R, life: 0.5, color: '#7ad7ff', width: 10 })
    this.particles.ring(x, y, { r1: R * 0.7, life: 0.4, color: '#ffffff', width: 4 })
    this.particles.burst(x, y, { count: 50, color: '#7ad7ff', speedMax: R * 2.5, lifeMax: 0.5, spark: true })
    let cleared = 0
    for (const b of this.eBullets) {
      if (b.alive && dist2(b.x, b.y, x, y) < R * R) {
        b.alive = false
        cleared++
        this.particles.burst(b.x, b.y, { count: 2, color: '#7ad7ff', speedMax: 120, lifeMax: 0.3 })
      }
    }
    for (const t of this._targets()) {
      if (t.alive && dist2(t.x, t.y, x, y) < (R + t.r) ** 2) {
        const a = Math.atan2(t.y - y, t.x - x)
        this.damageTarget(t, dmg, false, Math.cos(a) * 500, Math.sin(a) * 500)
      }
    }
    if (cleared > 0) this.addScore(cleared * 2)
    this.player.inv = Math.max(this.player.inv, 0.5)
    this.shake(14, 0.4)
    this.freezeT = 0.06
    this.input.rumble(0.9, 0.9, 320)
    this.audio.sfx('emp')
  }

  // ------------------------------------------------------------------
  // Recompensas
  // ------------------------------------------------------------------
  addScore(base) {
    const mult = 1 + Math.min(2, this.stats.combo * 0.05)
    this.stats.score += Math.round(base * mult * this.diff.score)
  }

  comboMult() { return 1 + Math.min(2, this.stats.combo * 0.05) }

  gainXp(v) {
    const st = this.stats
    st.xp += v
    while (st.xp >= st.xpNeed) {
      st.xp -= st.xpNeed
      st.level++
      st.xpNeed = Math.floor(st.xpNeed * 1.2 + 6)
      this.pendingLevels++
    }
  }

  dropPickup(type, x, y, value = 1) {
    const pk = new Pickup(this, type, x, y, value)
    this.pickups.push(pk)
    return pk
  }

  collect(pk) {
    const p = this.player
    switch (pk.type) {
      case 'xp':
        this.gainXp(pk.value)
        this.audio.sfx('xp')
        break
      case 'heal': {
        const amt = 30
        p.hp = Math.min(p.maxHp, p.hp + amt)
        this.floatText(p.x, p.y - 30, `+${amt}`, '#5cff8a', 18)
        this.audio.sfx('heal')
        break
      }
      case 'emp':
        p.emp = Math.min(p.empMax, p.emp + 50)
        this.floatText(p.x, p.y - 30, '+EMP', '#7ad7ff', 16)
        this.audio.sfx('pickup')
        break
      case 'magnet':
        for (const o of this.pickups) if (o.type === 'xp') o.magnetized = true
        this.floatText(p.x, p.y - 30, '¡IMÁN!', '#ff7ad9', 16)
        this.audio.sfx('pickup')
        break
      case 'core':
        this.floatText(p.x, p.y - 30, `+${(this.chapter && this.chapter.coreLabel) || 'NÚCLEO'}`, '#ffd166', 18)
        this.audio.sfx('core')
        this.particles.ring(p.x, p.y, { r1: 70, color: '#ffd166' })
        this.addScore(150)
        break
    }
    this.director && this.director.onCollect(pk)
  }

  // ------------------------------------------------------------------
  // Creación de entidades
  // ------------------------------------------------------------------
  spawnEnemy(type, x, y, opts = {}) {
    const e = new Enemy(this, type, clamp(x, 30, this.world.w - 30), clamp(y, 30, this.world.h - 30), opts)
    this.enemies.push(e)
    return e
  }

  spawnEnemyAtEdge(type, opts = {}) {
    const c = this.camera, W = this.world.w, H = this.world.h, m = 80
    const p = this.player
    for (let tries = 0; tries < 14; tries++) {
      const side = Math.floor(Math.random() * 4)
      let x, y
      if (side === 0) { x = c.x - m - rand(0, 140); y = rand(c.y, c.y + c.vh) }
      else if (side === 1) { x = c.x + c.vw + m + rand(0, 140); y = rand(c.y, c.y + c.vh) }
      else if (side === 2) { x = rand(c.x, c.x + c.vw); y = c.y - m - rand(0, 140) }
      else { x = rand(c.x, c.x + c.vw); y = c.y + c.vh + m + rand(0, 140) }
      if (x < 40 || y < 40 || x > W - 40 || y > H - 40) continue
      if (this.obstacleAt(x, y, 24)) continue
      return this.spawnEnemy(type, x, y, opts)
    }
    for (let tries = 0; tries < 30; tries++) {
      const x = rand(60, W - 60), y = rand(60, H - 60)
      if (dist2(x, y, p.x, p.y) > 480 * 480 && !this.obstacleAt(x, y, 24)) return this.spawnEnemy(type, x, y, opts)
    }
    return this.spawnEnemy(type, 60, 60, opts)
  }

  addStructure(type, x, y, opts = {}) {
    const s = new Structure(this, type, x, y, opts)
    this.structures.push(s)
    return s
  }

  firePlayerBullet(o) {
    const b = new Projectile(this, { ...o, team: 'player' })
    this.pBullets.push(b)
    return b
  }

  fireEnemyBullet(x, y, angle, speed, o = {}) {
    if (this.eBullets.length > 900) return null
    const s = speed * this.diff.bulletSpeed
    const b = new Projectile(this, {
      x, y,
      vx: Math.cos(angle) * s,
      vy: Math.sin(angle) * s,
      team: 'enemy',
      r: o.r ?? 6,
      damage: o.damage ?? 10,
      color: o.color ?? '#ff5d73',
      kind: o.kind ?? 'orb',
      life: o.life ?? 6,
      homing: o.homing,
      accel: o.accel,
      shootable: o.shootable,
      split: o.split,
      wobble: o.wobble,
    })
    this.eBullets.push(b)
    return b
  }

  fireFan(x, y, angle, n, spread, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? angle - spread / 2 + (spread * i) / (n - 1) : angle
      this.fireEnemyBullet(x, y, a, speed, o)
    }
  }

  telegraph(o) {
    this.telegraphs.push({ x: o.follow ? o.follow.x : o.x, y: o.follow ? o.follow.y : o.y, t: 0, ...o })
  }

  laser(o) {
    this.lasers.push({ x: o.owner ? o.owner.x : o.x, y: o.owner ? o.owner.y : o.y, t: 0, ...o })
  }

  clearEnemies() {
    for (const e of this.enemies) {
      e.alive = false
      this.particles.burst(e.x, e.y, { count: 10, color: e.color, speedMax: 240 })
    }
    for (const b of this.eBullets) b.alive = false
    for (const s of this.structures) if (!s.objective) s.alive = false
    this.enemies.length = 0
    this.eBullets.length = 0
    this.telegraphs.length = 0
    for (const pk of this.pickups) if (pk.type === 'xp') pk.magnetized = true
  }

  // ------------------------------------------------------------------
  // Feedback
  // ------------------------------------------------------------------
  shake(mag, dur) { this.camera.shake(mag, dur) }

  floatText(x, y, text, color = '#fff', size = 14) {
    if (this.texts.length > 80) this.texts.shift()
    this.texts.push({ x, y, text, color, size, t: 0, dur: 0.85, vy: -70 })
  }

  banner(title, sub = '', color = '#fff', dur = 2.4) {
    this.banners = [{ title, sub, color, t: 0, dur }]
  }

  warning(name) {
    this.warnT = 2.8
    this.banner('⚠ ALERTA ⚠', name, '#ff3b5c', 2.8)
    this.audio.sfx('warning')
    this.audio.music('boss', this.chapter ? this.chapter.transpose || 0 : 0)
    this.input.rumble(0.4, 0.4, 500)
  }

  radio(speaker, text, delay = 0) {
    this.radioQ.push({ speaker, text, delay })
  }

  _updateRadio(dt) {
    if (this.radioCur) {
      this.radioCur.t += dt
      if (this.radioCur.t >= this.radioCur.dur) this.radioCur = null
      return
    }
    if (!this.radioQ.length) return
    const head = this.radioQ[0]
    head.delay -= dt
    if (head.delay <= 0) {
      this.radioQ.shift()
      this.radioCur = { ...head, t: 0, dur: clamp(head.text.length * 0.06, 3.5, 7) }
      this.audio.sfx('radio')
    }
  }

  // ------------------------------------------------------------------
  // Mundo
  // ------------------------------------------------------------------
  obstacleAt(x, y, r) {
    for (const o of this.obstacles) if (dist2(x, y, o.x, o.y) < (o.r + r) ** 2) return o
    return null
  }

  resolveObstacles(ent) {
    let hit = false
    const push = (o) => {
      const dx = ent.x - o.x, dy = ent.y - o.y
      const min = o.r + ent.r
      const d2 = dx * dx + dy * dy
      if (d2 < min * min) {
        const d = Math.sqrt(d2) || 0.01
        ent.x = o.x + (dx / d) * min
        ent.y = o.y + (dy / d) * min
        hit = true
      }
    }
    for (const o of this.obstacles) push(o)
    for (const s of this.structures) if (s.solid && s !== ent) push(s)
    return hit
  }

  clampToWorld(ent) {
    const W = this.world.w, H = this.world.h, r = ent.r
    const x = clamp(ent.x, r, W - r), y = clamp(ent.y, r, H - r)
    const hit = x !== ent.x || y !== ent.y
    ent.x = x
    ent.y = y
    return hit
  }

  nearestTarget(x, y, maxD, aim = null, cone = 0) {
    let best = null, bd = maxD * maxD
    for (const t of this._targets()) {
      const d = dist2(x, y, t.x, t.y)
      if (d >= bd) continue
      if (aim !== null && Math.abs(angleDiff(aim, Math.atan2(t.y - y, t.x - x))) > cone) continue
      bd = d
      best = t
    }
    return best
  }

  canFire() { return this.state === 'playing' && this.deathT <= 0 }

  // ------------------------------------------------------------------
  // Resultado
  // ------------------------------------------------------------------
  victory() {
    this.state = 'result'
    this.audio.music('calm', 0)
    this.audio.sfx('victory')
    const ch = this.chapter
    const st = this.stats
    const p = this.player
    const timeBonus = Math.max(0, Math.round((ch.par * 1.5 - this.runTime) * 10))
    const hpBonus = Math.round((p.hp / p.maxHp) * 1000)
    const total = st.score + Math.round((timeBonus + hpBonus) * this.diff.score)
    let grade = 100
    grade -= Math.min(55, (st.damageTaken / p.maxHp) * 22)
    grade -= Math.max(0, ((this.runTime - ch.par) / ch.par) * 40)
    const rank = grade >= 88 ? 'S' : grade >= 72 ? 'A' : grade >= 52 ? 'B' : 'C'
    const wasDone = this.save.data.progress.campaignDone
    const isBest = this.save.recordChapter(this.chapterIndex, this.diffId, rank, total, CHAPTERS.length)
    const last = this.chapterIndex === CHAPTERS.length - 1
    this.ui.showResult({
      type: 'victory',
      last,
      unlockedNightmare: last && !wasDone,
      rank,
      isBest,
      stats: [
        ['Tiempo', `${Math.floor(this.runTime / 60)}:${String(Math.floor(this.runTime % 60)).padStart(2, '0')}`],
        ['Eliminaciones', st.kills],
        ['Combo máximo', `x${st.maxCombo}`],
        ['Daño recibido', Math.round(st.damageTaken)],
        ['Bonus de tiempo', timeBonus],
        ['Bonus de vida', hpBonus],
        ['Puntuación', total, true],
      ],
    })
  }

  defeat() {
    this.state = 'result'
    this.audio.sfx('defeat')
    this.audio.music('menu')
    const st = this.stats
    if (this.mode === 'endless') {
      const rec = { name: (this.settings.name || 'Tibocs').slice(0, 16), score: st.score, wave: st.wave, diff: this.diffId, date: Date.now() }
      const pos = this.save.addEndless(rec)
      this.ui.showResult({
        type: 'endless',
        position: pos,
        stats: [
          ['Oleada alcanzada', st.wave],
          ['Eliminaciones', st.kills],
          ['Nivel', st.level],
          ['Combo máximo', `x${st.maxCombo}`],
          ['Tiempo', `${Math.floor(this.runTime / 60)}:${String(Math.floor(this.runTime % 60)).padStart(2, '0')}`],
          ['Puntuación', st.score, true],
        ],
      })
    } else {
      this.ui.showResult({
        type: 'defeat',
        canCheckpoint: !!this.checkpoint && this.director && this.director.pastCheckpoint,
        stats: [
          ['Eliminaciones', st.kills],
          ['Nivel', st.level],
          ['Puntuación', st.score, true],
        ],
      })
    }
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  render(dt) {
    const ctx = this.ctx
    const dpr = this.dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!this.player) {
      drawMenuBackground(ctx, this.width, this.height, this.menuT)
      return
    }
    ctx.fillStyle = '#04030a'
    ctx.fillRect(0, 0, this.width, this.height)

    const cam = this.camera
    cam.apply(ctx, dpr)
    ctx.drawImage(this.arena.floor, 0, 0)

    this._drawTelegraphs(ctx)

    for (const pk of this.pickups) if (cam.inView(pk.x, pk.y, 30)) pk.draw(ctx)
    for (const o of this.obstacles) if (cam.inView(o.x, o.y, o.r + 20)) drawObstacle(ctx, o, this.theme, this.time)
    for (const s of this.structures) if (cam.inView(s.x, s.y, s.r + 40)) s.draw(ctx)
    for (const e of this.enemies) if (cam.inView(e.x, e.y, e.r + 30) || e.type === 'sniper') e.draw(ctx)
    for (const b of this.bosses) b.draw(ctx)
    this.player.draw(ctx)

    this._drawLasers(ctx)

    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const b of this.pBullets) b.draw(ctx)
    ctx.restore()
    for (const b of this.eBullets) if (cam.inView(b.x, b.y, 40)) b.draw(ctx)

    this.particles.draw(ctx, cam)
    this._drawTexts(ctx)

    // apuntado con mando / táctil
    const p = this.player
    if (p.alive && this.input.device !== 'kb' && this.state === 'playing') {
      ctx.save()
      ctx.strokeStyle = 'rgba(95,247,255,0.55)'
      ctx.lineWidth = 2
      const ax = p.x + Math.cos(p.aim) * 120, ay = p.y + Math.sin(p.aim) * 120
      ctx.beginPath()
      ctx.arc(ax, ay, 9, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([4, 8])
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(p.aim) * 30, p.y + Math.sin(p.aim) * 30); ctx.lineTo(ax, ay); ctx.stroke()
      ctx.restore()
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawHUD(ctx, this)
  }

  _drawTelegraphs(ctx) {
    for (const t of this.telegraphs) {
      const k = Math.min(1, t.t / t.dur)
      const c = t.color
      ctx.save()
      if (t.type === 'line') {
        ctx.translate(t.x, t.y)
        ctx.rotate(t.angle)
        ctx.fillStyle = `rgba(${c},${0.08 + 0.1 * k})`
        ctx.fillRect(0, -t.width / 2, t.len, t.width)
        ctx.fillStyle = `rgba(${c},${0.25 + 0.3 * k})`
        ctx.fillRect(0, -t.width / 2, t.len * k, t.width)
        ctx.strokeStyle = `rgba(${c},${0.5 + 0.4 * Math.sin(t.t * 30)})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, -t.width / 2); ctx.lineTo(t.len, -t.width / 2)
        ctx.moveTo(0, t.width / 2); ctx.lineTo(t.len, t.width / 2)
        ctx.stroke()
      } else {
        ctx.fillStyle = `rgba(${c},0.12)`
        circle(ctx, t.x, t.y, t.r); ctx.fill()
        ctx.fillStyle = `rgba(${c},0.3)`
        circle(ctx, t.x, t.y, t.r * k); ctx.fill()
        ctx.strokeStyle = `rgba(${c},0.85)`
        ctx.lineWidth = 2.5
        ctx.setLineDash([10, 6])
        ctx.lineDashOffset = -t.t * 60
        circle(ctx, t.x, t.y, t.r); ctx.stroke()
      }
      ctx.restore()
    }
  }

  _drawLasers(ctx) {
    for (const L of this.lasers) {
      const warm = Math.min(1, L.t / 0.12)
      const fade = L.t > L.dur - 0.15 ? Math.max(0, (L.dur - L.t) / 0.15) : 1
      const w = L.width * warm * fade * (0.88 + 0.12 * Math.sin(this.time * 45))
      ctx.save()
      ctx.translate(L.x, L.y)
      ctx.rotate(L.angle)
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = `rgba(${L.color},0.3)`
      ctx.fillRect(0, -w, L.len, w * 2)
      ctx.fillStyle = `rgba(${L.color},0.85)`
      ctx.fillRect(0, -w / 2, L.len, w)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, -w / 5, L.len, (w * 2) / 5)
      circle(ctx, 0, 0, w * 1.2); ctx.fill()
      ctx.restore()
    }
  }

  _drawTexts(ctx) {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    for (const t of this.texts) {
      const k = t.t / t.dur
      const pop = k < 0.15 ? 1 + (0.15 - k) * 3 : 1
      ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1
      ctx.font = `800 ${Math.round(t.size * pop)}px "Bahnschrift","Segoe UI",sans-serif`
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'
      ctx.lineWidth = 3
      ctx.strokeText(t.text, t.x, t.y)
      ctx.fillStyle = t.color
      ctx.fillText(t.text, t.x, t.y)
    }
    ctx.restore()
  }
}

export { THEMES }
