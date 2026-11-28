const KEY = 'tibocs.save.v2'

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
  },
  progress: {
    unlocked: 1,
    campaignDone: false,
    seenPrologue: false,
    chapters: {},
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
    this.data = clone(DEFAULTS)
    this.data.settings = settings
    this.save()
  }

  chapter(i) { return this.data.progress.chapters[i] || {} }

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
