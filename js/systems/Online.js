// Cliente del ranking global (función serverless /api/scores en Vercel).
// Si no hay conexión, las marcas se guardan y se envían más tarde.

const API = '/api/scores'
const TIMEOUT = 7000

async function request(url, opts = {}) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const t = ctl ? setTimeout(() => ctl.abort(), TIMEOUT) : null
  try {
    const res = await fetch(url, { ...opts, signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } })
    let body = null
    try { body = await res.json() } catch (e) { body = null }
    if (!res.ok) {
      const err = new Error((body && body.error) || `HTTP ${res.status}`)
      err.status = res.status
      err.code = body && body.error
      throw err
    }
    return body
  } finally {
    if (t) clearTimeout(t)
  }
}

export const boardEndless = (diffId) => `endless-${diffId}`
export const boardDaily = (date) => `daily-${date}`

export default class Online {
  constructor(save) {
    this.save = save
    this.status = 'unknown' // unknown | ok | offline | disabled
    window.addEventListener('online', () => this.flush())
    setTimeout(() => this.flush(), 1500)
  }

  _fail(e) {
    if (e && (e.status === 503 || e.code === 'not_configured')) this.status = 'disabled'
    else if (e && (e.status === 404 || e.status === 405)) this.status = 'disabled'
    else if (e && e.status && e.status < 500) this.status = 'ok'
    else this.status = 'offline'
  }

  async top(board, limit = 20) {
    const pid = this.save.data.pid
    try {
      const r = await request(`${API}?board=${encodeURIComponent(board)}&limit=${limit}&pid=${encodeURIComponent(pid)}`)
      this.status = 'ok'
      return r
    } catch (e) {
      this._fail(e)
      throw e
    }
  }

  // entry: { board, score, wave, kills, time, extra }
  async submit(entry) {
    const body = { ...entry, pid: this.save.data.pid, name: (this.save.data.settings.name || 'Tibocs').slice(0, 16), v: 1 }
    try {
      const r = await request(API, { method: 'POST', body: JSON.stringify(body) })
      this.status = 'ok'
      return r
    } catch (e) {
      this._fail(e)
      // sin conexión: se reintenta más tarde (solo errores de red / servidor)
      if (this.status === 'offline') this._queue(body)
      throw e
    }
  }

  _queue(body) {
    const q = this.save.data.pending
    q.push(body)
    q.splice(0, Math.max(0, q.length - 20))
    this.save.save()
  }

  async flush() {
    const q = this.save.data.pending
    if (!q.length || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
    const items = q.splice(0)
    this.save.save()
    for (const body of items) {
      try {
        await request(API, { method: 'POST', body: JSON.stringify(body) })
        this.status = 'ok'
      } catch (e) {
        this._fail(e)
        if (this.status === 'offline') { this._queue(body) }
      }
    }
  }
}
