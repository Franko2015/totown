// Ranking global de TIBOCS — función serverless de Vercel (Node).
// Almacenamiento: Upstash Redis por su API REST (sin dependencias).
// Variables de entorno (las crea la integración de Upstash en Vercel):
//   KV_REST_API_URL + KV_REST_API_TOKEN   o   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
//
// GET  /api/scores?board=endless-normal&limit=20&pid=xxx  -> { board, entries:[...], me:{rank,score}|null, total }
// POST /api/scores  { board, pid, name, score, wave, kills, time, v }  -> { rank, best, total, improved }

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

const DIFFS = ['easy', 'normal', 'hard', 'nightmare']
const DIFF_SCORE = { easy: 0.6, normal: 1, hard: 1.5, nightmare: 2.2 }
const BOARD_RE = /^(endless-(easy|normal|hard|nightmare)|daily-(\d{4}-\d{2}-\d{2}))$/
const PID_RE = /^[a-f0-9]{16,32}$/
const DAY = 86400

async function redis(cmds) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  })
  if (!r.ok) throw new Error(`redis ${r.status}`)
  const out = await r.json()
  for (const x of out) if (x && x.error) throw new Error(x.error)
  return out.map((x) => x.result)
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function cleanName(n) {
  const s = String(n || '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16)
  return s || 'Piloto'
}

function utcDate(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * DAY * 1000).toISOString().slice(0, 10)
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body)
  const chunks = []
  let size = 0
  for await (const c of req) { size += c.length; if (size > 4096) throw new Error('too_large'); chunks.push(c) }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

// Validación de plausibilidad (no es antitrampas completo, pero frena lo obvio)
function plausible(board, b) {
  const score = Number(b.score), time = Number(b.time), wave = Number(b.wave), kills = Number(b.kills)
  if (![score, time, wave, kills].every(Number.isFinite)) return 'bad_number'
  if (score < 0 || score > 50_000_000 || !Number.isInteger(score)) return 'bad_score'
  if (time < 5 || time > 6 * 3600) return 'bad_time'
  if (wave < 0 || wave > 2 + time / 6) return 'bad_wave'
  if (kills < 0 || kills > 15 * time + 50) return 'bad_kills'
  const m = board.match(BOARD_RE)
  const mult = m[2] ? DIFF_SCORE[m[2]] : 1.6
  if (score > (time + 60) * 1400 * mult) return 'too_high'
  if (m[3] && m[3] !== utcDate() && m[3] !== utcDate(-1)) return 'old_daily'
  return null
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return send(res, 204, {})
  if (!URL_ || !TOKEN) return send(res, 503, { error: 'not_configured' })

  try {
    if (req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams
      const board = q.get('board') || ''
      if (!BOARD_RE.test(board)) return send(res, 400, { error: 'bad_board' })
      const limit = Math.max(1, Math.min(50, Number(q.get('limit')) || 20))
      const pid = q.get('pid') || ''
      const key = `lb:${board}`
      const cmds = [['ZRANGE', key, 0, limit - 1, 'REV', 'WITHSCORES'], ['ZCARD', key]]
      if (PID_RE.test(pid)) cmds.push(['ZREVRANK', key, pid], ['ZSCORE', key, pid])
      const [flat, total, myRank, myScore] = await redis(cmds)
      const ids = []
      for (let i = 0; i < flat.length; i += 2) ids.push([flat[i], Number(flat[i + 1])])
      let metas = []
      if (ids.length) [metas] = await redis([['HMGET', `${key}:meta`, ...ids.map((x) => x[0])]])
      const entries = ids.map(([id, score], i) => {
        let m = {}
        try { m = JSON.parse(metas[i] || '{}') } catch (e) { m = {} }
        return { rank: i + 1, name: m.name || 'Piloto', score, wave: m.wave || 0, time: m.time || 0, me: id === pid }
      })
      const me = myRank !== null && myRank !== undefined ? { rank: Number(myRank) + 1, score: Number(myScore) } : null
      return send(res, 200, { board, entries, me, total: Number(total) || 0 })
    }

    if (req.method === 'POST') {
      let b
      try { b = await readBody(req) } catch (e) { return send(res, 400, { error: 'bad_json' }) }
      const board = String(b.board || '')
      const pid = String(b.pid || '')
      if (!BOARD_RE.test(board)) return send(res, 400, { error: 'bad_board' })
      if (!PID_RE.test(pid)) return send(res, 400, { error: 'bad_pid' })
      const bad = plausible(board, b)
      if (bad) return send(res, 422, { error: bad })

      // límite: 12 envíos por minuto por IP
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim()
      const [hits] = await redis([['INCR', `rl:${ip}`], ['EXPIRE', `rl:${ip}`, 60, 'NX']])
      if (hits > 12) return send(res, 429, { error: 'rate_limited' })

      const key = `lb:${board}`
      const score = Math.floor(Number(b.score))
      const [prev] = await redis([['ZSCORE', key, pid]])
      const improved = prev === null || prev === undefined || score > Number(prev)
      const meta = JSON.stringify({ name: cleanName(b.name), wave: Math.floor(b.wave) || 0, time: Math.floor(b.time) || 0, kills: Math.floor(b.kills) || 0, at: Date.now() })
      const cmds = []
      if (improved) cmds.push(['ZADD', key, score, pid], ['HSET', `${key}:meta`, pid, meta])
      else cmds.push(['HGET', `${key}:meta`, pid]) // relleno para mantener índices
      if (board.startsWith('daily-')) cmds.push(['EXPIRE', key, 45 * DAY], ['EXPIRE', `${key}:meta`, 45 * DAY])
      cmds.push(['ZREVRANK', key, pid], ['ZCARD', key], ['ZSCORE', key, pid])
      const out = await redis(cmds)
      const [rank, total, best] = out.slice(-3)
      return send(res, 200, { rank: Number(rank) + 1, total: Number(total), best: Number(best), improved })
    }

    return send(res, 405, { error: 'method' })
  } catch (e) {
    return send(res, 502, { error: 'storage', detail: String(e.message || e).slice(0, 120) })
  }
}

module.exports.DIFFS = DIFFS
