import { MISSIONS, missionById, checkCond } from '../data/chapters.js'

const KEY = 'tibocs.save.v2'
const LEGACY_IDS = ['suburbios', 'mercado', 'planta', 'distrito', 'torre']

const DEFAULTS = {
  settings: {
    music: 0.55,
    sfx: 0.8,
    vibration: true,
    shake: true,
    dmgNumbers: true,
    autoFire: true,
    aimAssist: true,
    name: 'Tibocs',
    padMaps: {},
  },
  pid: '',
  meta: { scrap: 0, earned: 0, levels: {}, items: {} },
  daily: { date: '', best: 0, plays: 0 },
  pending: [],
  progress: {
    unlocked: 1,
    campaignDone: false,
    seenPrologue: false,
    chapters: {},
    missions: {},
    flags: {},
    karma: 0,
    seenHub: {},
    endings: [],
    migrated: false,
  },
  records: [],
  lastDiff: 'normal',
}

export const RANK_VALUE = { S: 4, A: 3, B: 2, C: 1 }

const clone = (o) => JSON.parse(JSON.stringify(o))

function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over
  const out = Array.isArray(base) ? base : { ...base }
  for (const k of Object.keys(over)) {
    out[k] = base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k]) ? merge(base[k], over[k]) : over[k]
  }
  return out
}

export default class SaveSystem {
  constructor() {
    this.data = this.load()
    if (!this.data.pid || !/^[a-f0-9]{16,32}$/.test(this.data.pid)) {
      const b = new Uint8Array(12)
      ;(globalThis.crypto || { getRandomValues: (a) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(b)
      this.data.pid = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
      this.save()
    }
    this._migrate()
  }

  // Partidas guardadas con la historia antigua de 5 capítulos
  _migrate() {
    const p = this.data.progress
    if (p.migrated) return
    for (const [i, rec] of Object.entries(p.chapters || {})) {
      const id = LEGACY_IDS[Number(i)]
      if (id && rec && !p.missions[id]) p.missions[id] = { ...rec }
    }
    p.migrated = true
    this.save()
  }

  // ---------- campaña ----------
  get campaign() { return this.data.progress }

  isDone(id) {
    const r = this.data.progress.missions[id]
    return !!r && Object.keys(r).length > 0
  }

  hasItem(id) { return !!this.data.meta.items[id] }

  // { ok, reason, item } — si la misión se puede jugar
  missionStatus(m) {
    const c = this.data.progress
    if (m.secret && !this.isDone(m.id) && !(m.requires || []).every((r) => this.isDone(r))) return { ok: false, hidden: true }
    if (m.requires && !m.requires.every((r) => this.isDone(r))) {
      const miss = m.requires.find((r) => !this.isDone(r))
      return { ok: false, reason: `Completa «${(missionById(miss) || {}).title || miss}»` }
    }
    if (m.requiresAny && !m.requiresAny.some((r) => this.isDone(r))) {
      return { ok: false, reason: `Completa ${m.requiresAny.map((r) => `«${(missionById(r) || {}).title}»`).join(' o ')}` }
    }
    if (m.requiresFlag && !checkCond(m.requiresFlag, c)) return { ok: false, hidden: true }
    if (m.item && !this.hasItem(m.item)) return { ok: true, needItem: m.item }
    return { ok: true }
  }

  // Aplica las consecuencias de una decisión de la historia
  applyChoice(opt) {
    const c = this.data.progress
    if (opt.set) for (const [k, v] of Object.entries(opt.set)) c.flags[k] = v
    if (opt.karma) c.karma += opt.karma
    if (opt.scrap) this.addScrap(opt.scrap)
    this.save()
  }

  // Devuelve { isBest, first, rewards }
  recordMission(m, diffId, rank, score) {
    const c = this.data.progress
    const rec = (c.missions[m.id] ||= {})
    const first = Object.keys(rec).length === 0
    const prev = rec[diffId]
    const isBest = !prev || score > prev.score
    rec[diffId] = {
      rank: !prev || RANK_VALUE[rank] > RANK_VALUE[prev.rank] ? rank : prev.rank,
      score: Math.max(score, prev ? prev.score : 0),
    }
    const rewards = []
    const R = m.reward || {}
    if (first) {
      if (R.scrap) { this.addScrap(R.scrap); rewards.push(`+${R.scrap} ⚙ de recompensa`) }
      if (R.set) for (const [k, v] of Object.entries(R.set)) { if (k === 'route') c.flags.route ??= v; else c.flags[k] = v }
      if (R.item && !this.data.meta.items[R.item]) { this.data.meta.items[R.item] = true; rewards.push('Equipo nuevo instalado') }
      if (m.rewardKarma) c.karma += m.rewardKarma
    } else if (m.repeatReward) {
      this.addScrap(m.repeatReward)
      rewards.push(`+${m.repeatReward} ⚙ de recompensa`)
    }
    if (m.final && m.id === 'torre') c.campaignDone = true
    c.unlocked = Math.max(c.unlocked, MISSIONS.filter((x) => this.isDone(x.id)).length + 1)
    this.save()
    return { isBest, first, rewards }
  }

  recordEnding(id) {
    const e = this.data.progress.endings
    if (!e.includes(id)) e.push(id)
    this.save()
  }

  buyItem(id, cost) {
    const m = this.data.meta
    if (m.items[id] || m.scrap < cost) return false
    m.scrap -= cost
    m.items[id] = true
    this.save()
    return true
  }

  // ---------- progresión ----------
  addScrap(n) {
    const m = this.data.meta
    m.scrap += n
    m.earned += n
    this.save()
  }

  buyMeta(id, cost) {
    const m = this.data.meta
    if (m.scrap < cost) return false
    m.scrap -= cost
    m.levels[id] = (m.levels[id] || 0) + 1
    this.save()
    return true
  }

  // ---------- reto diario ----------
  recordDaily(date, score) {
    const d = this.data.daily
    if (d.date !== date) { d.date = date; d.best = 0; d.plays = 0 }
    d.plays++
    const isBest = score > d.best
    if (isBest) d.best = score
    this.save()
    return isBest
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
      return merge(clone(DEFAULTS), raw || {})
    } catch (e) {
      return clone(DEFAULTS)
    }
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)) } catch (e) { /* almacenamiento lleno o bloqueado */ }
  }

  resetProgress() {
    const settings = this.data.settings
    const pid = this.data.pid
    this.data = clone(DEFAULTS)
    this.data.settings = settings
    this.data.pid = pid
    this.save()
  }

  chapter(i) { const id = typeof i === "number" ? (MISSIONS[i] || {}).id : i; return this.data.progress.missions[id] || {} }

  recordChapter(i, diffId, rank, score, total) {
    const ch = (this.data.progress.chapters[i] ||= {})
    const prev = ch[diffId]
    const isNew = !prev || score > prev.score
    ch[diffId] = {
      rank: !prev || RANK_VALUE[rank] > RANK_VALUE[prev.rank] ? rank : prev.rank,
      score: Math.max(score, prev ? prev.score : 0),
    }
    const p = this.data.progress
    p.unlocked = Math.min(total, Math.max(p.unlocked, i + 2))
    if (i === total - 1) p.campaignDone = true
    this.save()
    return isNew
  }

  addEndless(rec) {
    const list = this.data.records
    list.push(rec)
    list.sort((a, b) => b.score - a.score)
    list.splice(10)
    this.save()
    return list.indexOf(rec)
  }
}
