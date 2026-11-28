import { CHAPTERS, checkCond } from '../data/chapters.js'
import { getDifficulty } from '../data/difficulty.js'
import { spawnBoss, BOSS_INFO, BOSS_ORDER } from '../entities/bosses/index.js'
import { THEMES } from './Arena.js'
import { weighted, fmtTime } from '../engine/util.js'

// Genera enemigos de forma continua según una mezcla de tipos.
class Spawner {
  constructor(game, cfg) {
    this.game = game
    this.cfg = cfg
    this.acc = 0.7
    this.mix = Object.entries(cfg.mix)
  }

  update(dt, ramp, optsFn) {
    const g = this.game
    const rate = this.cfg.rate * g.diff.spawn * (1 + (this.cfg.ramp ?? 0.6) * ramp)
    const max = Math.round(this.cfg.max * (0.75 + 0.25 * g.diff.spawn))
    this.acc += rate * dt
    while (this.acc >= 1) {
      if (g.enemies.length >= max) { this.acc = 1; break }
      this.acc -= 1
      g.spawnEnemyAtEdge(weighted(this.mix), optsFn ? optsFn() : {})
    }
  }
}

// ----------------------------------------------------------------------------
// Modo historia: una secuencia de pasos (diálogos, objetivos, jefe, final).
// ----------------------------------------------------------------------------
export class StoryDirector {
  constructor(game, mission, opts = {}) {
    this.game = game
    this.ch = mission
    this.camp = opts.camp || {}
    this.accent = THEMES[mission.theme] ? THEMES[mission.theme].accent : '#4fc3f7'
    this.steps = this._build()
    this.i = -1
    this.step = null
    this.objective = null
    this.spawner = null
    this.bossName = mission.boss ? BOSS_INFO[mission.boss].name : ''
    this.checkpointStep = this.steps.findIndex((s) => s.type === 'bossWarning')
    this.hazardT = 4
    this.ending = null
    if (opts.fromCheckpoint && this.checkpointStep >= 0) this.i = this.checkpointStep - 1
  }

  _build() {
    const ch = this.ch
    const s = []
    s.push({ type: 'title' })
    if (ch.intro) s.push({ type: 'dialogue', lines: ch.intro })
    if (ch.bonus) s.push({ type: 'bonus', count: ch.bonus })
    for (const o of ch.objectives) if (checkCond(o.if, this.camp)) s.push({ type: 'objective', o })
    s.push({ type: 'clear' })
    if (ch.boss) {
      s.push({ type: 'bossWarning' })
      if (ch.bossIntro) s.push({ type: 'dialogue', lines: ch.bossIntro })
      s.push({ type: 'boss' })
    }
    s.push({ type: 'wait', dur: ch.boss ? 2.4 : 1.2 })
    if (ch.outro) s.push({ type: 'dialogue', lines: ch.outro })
    if (ch.endings) s.push({ type: 'ending' })
    s.push({ type: 'victory' })
    return s
  }

  get pastCheckpoint() { return this.checkpointStep >= 0 && this.i >= this.checkpointStep }
  get active() { const t = this.step && this.step.type; return t === 'objective' || t === 'boss' || t === 'clear' || t === 'bossWarning' }

  next() {
    this.i++
    this.step = this.steps[this.i]
    if (this.step) this._enter(this.step)
  }

  _enter(st) {
    const g = this.game
    switch (st.type) {
      case 'title':
        g.banner(this.ch.side ? `MISIÓN SECUNDARIA ${this.ch.num}` : `MISIÓN ${this.ch.num}`, this.ch.title, this.accent, 3)
        st.t = 1.8
        break
      case 'dialogue':
        g.openDialogue(st.lines, () => this.next(), { narr: !!st.narr })
        break
      case 'bonus':
        g.grantLevelUps(st.count, 'Equipamiento de la Resistencia', 'Maya te manda piezas para el Chispa')
        break
      case 'objective':
        this._startObjective(st.o)
        break
      case 'clear':
        this._endObjective()
        g.clearEnemies()
        st.t = 1.2
        break
      case 'bossWarning':
        g.saveCheckpoint()
        g.warning(this.bossName)
        st.t = 2.8
        break
      case 'boss':
        if (this.ch.bossScale) g.bossScale = this.ch.bossScale
        spawnBoss(g, this.ch.boss)
        g.banner(this.bossName, BOSS_INFO[this.ch.boss].title, '#ff4d6d', 2.6)
        g.audio.sfx('roar')
        g.shake(18, 0.8)
        break
      case 'wait':
        st.t = st.dur
        break
      case 'ending': {
        const camp = g.save.campaign
        const e = this.ch.endings.find((x) => checkCond(x.cond, camp)) || this.ch.endings[this.ch.endings.length - 1]
        this.ending = e
        g.audio.music('calm', 0)
        g.openDialogue(e.lines, () => this.next(), { narr: true })
        break
      }
      case 'victory':
        g.victory()
        break
    }
  }

  _endObjective() {
    const g = this.game
    this.objective = null
    g.zones.length = 0
    g.friendlies.length = 0
  }

  _startObjective(o) {
    const g = this.game
    const W = g.world.w, H = g.world.h
    this._endObjective()
    this.objective = { kind: o.kind, text: o.text, progress: 0, target: o.target || 0, done: false, o }
    const ob = this.objective
    this.spawner = new Spawner(g, o.spawn)
    this.carrierChance = o.carrierChance || 0.18
    if (o.kind === 'destroy' || o.kind === 'rescue') {
      for (const [fx, fy] of o.positions) g.addStructure(o.structure, fx * W, fy * H, { objective: true })
      ob.target = o.positions.length
    } else if (o.kind === 'defend') {
      ob.friendly = g.addFriendly(o.friendly || 'shelter', o.pos[0] * W, o.pos[1] * H, { label: o.label })
    } else if (o.kind === 'escort') {
      const path = o.path.map(([fx, fy]) => [fx * W, fy * H])
      ob.friendly = g.addFriendly(o.friendly || 'truck', path[0][0], path[0][1], { label: o.label, path })
      ob.target = 100
      // los jugadores empiezan junto al vehículo
      for (const [i, p] of g.players.entries()) { p.x = path[0][0] + 70 + i * 40; p.y = path[0][1] - 40; p.vx = p.vy = 0 }
      g.camera.center(path[0][0], path[0][1])
    } else if (o.kind === 'capture') {
      for (const [fx, fy] of o.zones) g.addZone({ x: fx * W, y: fy * H, r: 95, need: o.time || 6 })
      ob.target = o.zones.length
      if (o.timeLimit) ob.timeLeft = o.timeLimit * (g.coop ? 1 : 1)
    }
    if (o.radio) o.radio.forEach(([sp, text, cond], i) => { if (checkCond(cond, g.save.campaign)) g.radio(sp, text, i === 0 ? 2.5 : 6) })
    g.banner('NUEVO OBJETIVO', o.text, this.accent, 2.6)
    g.audio.sfx('objective')
  }

  _spawnOpts() {
    const ob = this.objective
    if (!ob) return {}
    const g = this.game
    if ((ob.kind === 'defend' || ob.kind === 'escort') && ob.friendly && ob.friendly.alive && Math.random() < (ob.o.saboteur || 0.3)) return { saboteur: true }
    if (ob.kind !== 'collect') return {}
    const carriers = g.enemies.filter((e) => e.carrier).length
    const onField = g.pickups.filter((p) => p.type === 'core').length
    const needed = ob.target - ob.progress - onField - carriers
    if (needed > 0 && (carriers === 0 || Math.random() < this.carrierChance)) return { carrier: true }
    return {}
  }

  _hazards(dt) {
    const hz = this.ch.hazard
    if (!hz || !this.active) return
    this.hazardT -= dt
    if (this.hazardT <= 0) {
      this.hazardT = hz.every * (0.8 + Math.random() * 0.4) / (this.step.type === 'boss' ? 0.8 : 1)
      this.game.hazard(hz.type)
    }
  }

  update(dt) {
    const st = this.step
    const g = this.game
    if (!st) return
    this._hazards(dt)
    switch (st.type) {
      case 'title':
      case 'clear':
      case 'bossWarning':
      case 'wait':
        st.t -= dt
        if (st.t <= 0) this.next()
        break
      case 'bonus':
        if (g.pendingLevels === 0) this.next()
        break
      case 'objective': {
        const ob = this.objective
        if (ob.kind === 'survive' || ob.kind === 'defend') ob.progress = Math.min(ob.target, ob.progress + dt)
        if (ob.kind === 'escort' && ob.friendly) ob.progress = ob.friendly.arrived ? 100 : Math.floor(ob.friendly.progress * 100)
        if (ob.kind === 'capture') ob.progress = g.zones.filter((z) => z.done).length
        if (!ob.done && ob.timeLeft !== undefined) {
          ob.timeLeft -= dt
          if (ob.timeLeft <= 0) { g.fail('¡Se acabó el tiempo!'); return }
        }
        const ramp = ob.target ? ob.progress / ob.target : 0
        if (!ob.done) this.spawner.update(dt, ramp, () => this._spawnOpts())
        if (!ob.done && ob.progress >= ob.target) {
          ob.done = true
          this.doneT = 1.6
          g.banner('OBJETIVO COMPLETADO', '', '#7CFF9A', 2)
          g.audio.sfx('objectiveDone')
          g.addScore(500)
          for (const s of g.structures) if (s.objective && s.type === 'cage') s.alive = false
        }
        if (ob.done) {
          this.doneT -= dt
          if (this.doneT <= 0) this.next()
        }
        break
      }
      case 'boss':
        if (g.bossGroup && g.bossGroup.members.every((b) => !b.alive)) this.next()
        break
    }
  }

  onKill() {
    const ob = this.objective
    if (ob && ob.kind === 'kill' && !ob.done) ob.progress++
  }

  onCollect(p) {
    const ob = this.objective
    if (p.type === 'core' && ob && ob.kind === 'collect' && !ob.done) ob.progress++
  }

  onStructure(s) {
    const ob = this.objective
    if (s.objective && ob && (ob.kind === 'destroy' || ob.kind === 'rescue') && !ob.done) ob.progress++
  }

  onFriendlyLost(f) {
    const ob = this.objective
    if (!ob || ob.done || ob.friendly !== f) return
    this.game.fail(ob.kind === 'escort' ? `¡Han destruido ${f.label ? 'el ' + f.label.toLowerCase() : 'el convoy'}!` : `¡Han destruido ${f.label ? 'la ' + f.label.toLowerCase() : 'el refugio'}!`)
  }

  hud() {
    const label = `${this.ch.side ? 'SECUNDARIA' : 'MISIÓN'} ${this.ch.num} · ${this.ch.title.toUpperCase()}`
    const g = this.game
    const st = this.step
    if (st && st.type === 'boss' && g.bossGroup) return { label, text: `Derrota a ${g.bossGroup.name}` }
    if (st && st.type === 'bossWarning') return { label, text: '¡Algo enorme se acerca!' }
    const ob = this.objective
    if (!ob) return { label, text: st && st.type === 'title' ? 'Preparando el Chispa...' : '' }
    const pct = ob.target ? ob.progress / ob.target : 0
    if (ob.kind === 'survive' || ob.kind === 'defend') return { label, text: ob.text, count: fmtTime(Math.ceil(ob.target - ob.progress)), pct }
    if (ob.kind === 'escort') return { label, text: ob.text, count: `${ob.progress}%`, pct }
    const base = { label, text: ob.text, count: `${Math.min(ob.progress, ob.target)}/${ob.target}`, pct }
    if (ob.timeLeft !== undefined && !ob.done) { base.count += `  ·  ⏱ ${fmtTime(Math.ceil(ob.timeLeft))}`; base.urgent = ob.timeLeft < 15 }
    return base
  }
}

void CHAPTERS

// ----------------------------------------------------------------------------
// Modo supervivencia: oleadas infinitas, jefe cada 5 oleadas.
// ----------------------------------------------------------------------------
export class EndlessDirector {
  constructor(game, opts = {}) {
    this.game = game
    this.bossEvery = opts.bossEvery || 5
    this.labelName = opts.label || null
    this.wave = 0
    this.phase = 'break'
    this.t = 3
    this.toSpawn = 0
    this.total = 0
    this.killed = 0
    this.acc = 0
    this.bossName = ''
  }

  next() {}

  _mix(w) {
    const m = { grunt: 5 }
    if (w >= 2) m.runner = 3
    if (w >= 3) m.shooter = 2
    if (w >= 4) m.kamikaze = 2
    if (w >= 6) m.tank = 1.5
    if (w >= 7) m.splitter = 1.5
    if (w >= 9) m.sniper = 1.2
    return Object.entries(m)
  }

  startWave() {
    const g = this.game
    this.wave++
    g.stats.wave = this.wave
    g.hpScale = 1 + (this.wave - 1) * 0.08
    if (this.wave % this.bossEvery === 0) {
      const cycle = this.wave / this.bossEvery - 1
      const id = BOSS_ORDER[cycle % BOSS_ORDER.length]
      g.bossScale = 0.5 + cycle * 0.2 + Math.floor(cycle / BOSS_ORDER.length) * 0.5
      this.bossId = id
      this.bossName = BOSS_INFO[id].name
      this.phase = 'bossWarn'
      this.t = 2.8
      g.warning(this.bossName)
      return
    }
    this.phase = 'wave'
    this.total = this.toSpawn = Math.floor(8 + this.wave * 2.6)
    this.killed = 0
    this.rate = 0.9 + this.wave * 0.12
    this.max = Math.min(45, 10 + this.wave * 1.5)
    this.mix = this._mix(this.wave)
    g.banner(`OLEADA ${this.wave}`, `${this.total} enemigos`, '#4fc3f7', 2)
    g.audio.sfx('objective')
  }

  endWave() {
    const g = this.game
    this.phase = 'break'
    this.t = 3.5
    const bonus = this.wave * 100
    g.addScore(bonus)
    for (const p of g.players) if (p.alive) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15)
    const revived = g.reviveAll()
    g.banner('OLEADA SUPERADA', `+${bonus} puntos · +15% vida${revived ? ' · ¡compañero de vuelta!' : ''}`, '#7CFF9A', 2.2)
    g.audio.sfx('objectiveDone')
    if (this.wave % this.bossEvery === 0) g.audio.music('level', 0)
  }

  update(dt) {
    const g = this.game
    if (this.phase === 'break') {
      this.t -= dt
      if (this.t <= 0) this.startWave()
    } else if (this.phase === 'wave') {
      this.acc += this.rate * g.diff.spawn * dt
      while (this.acc >= 1 && this.toSpawn > 0) {
        if (g.enemies.length >= this.max) { this.acc = 1; break }
        this.acc -= 1
        this.toSpawn--
        g.spawnEnemyAtEdge(weighted(this.mix))
      }
      if (this.toSpawn === 0 && g.enemies.length === 0) this.endWave()
    } else if (this.phase === 'bossWarn') {
      this.t -= dt
      if (this.t <= 0) {
        this.phase = 'boss'
        spawnBoss(g, this.bossId)
        g.banner(this.bossName, BOSS_INFO[this.bossId].title, '#ff4d6d', 2.6)
        g.audio.sfx('roar')
        g.shake(18, 0.8)
      }
    } else if (this.phase === 'boss') {
      if (g.bossGroup && g.bossGroup.members.every((b) => !b.alive)) this.endWave()
    }
  }

  onKill() { if (this.phase === 'wave') this.killed++ }
  onCollect() {}
  onStructure() {}

  hud() {
    const g = this.game
    const label = this.labelName || `${g.coop ? 'COOPERATIVO' : 'SUPERVIVENCIA'} · ${getDifficulty(g.diffId).name.toUpperCase()}`
    if (this.phase === 'break') return { label, text: `Oleada ${this.wave + 1} en ${Math.ceil(this.t)}...` }
    if (this.phase === 'bossWarn') return { label, text: '¡Se acerca un jefe!' }
    if (this.phase === 'boss') return { label, text: `Oleada ${this.wave}: derrota a ${this.bossName}` }
    const left = this.toSpawn + g.enemies.length
    return { label, text: `Oleada ${this.wave}`, count: `${left} restantes`, pct: 1 - left / this.total }
  }
}
