import { MISSIONS, ACTS, PROLOGUE, SPEAKERS, THEME_NAMES, missionById, checkCond } from '../data/chapters.js'
import { ITEMS, itemById, itemCost } from '../data/items.js'
import { DIFFICULTIES, getDifficulty } from '../data/difficulty.js'
import { UPGRADES } from '../data/upgrades.js'
import { BOSS_INFO } from '../entities/bosses/index.js'
import { THEMES } from '../systems/Arena.js'
import { ACTIONS, DEFAULT_MAP, buttonName } from '../engine/Input.js'
import { drawPortrait } from './Portraits.js'
import { fmtNum, fmtTime } from '../engine/util.js'
import { META_UPGRADES, metaCost, SCRAP_ICON } from '../data/meta.js'
import { dailyChallenge, todayUTC } from '../data/daily.js'
import { getUpgrade } from '../data/upgrades.js'
import { boardEndless, boardDaily } from '../systems/Online.js'

const GLYPHS = {
  kb: { confirm: 'Enter', back: 'Esc', nav: '↑↓←→', skip: 'Esc' },
  pad: { confirm: 'A', back: 'B', nav: 'Cruceta', skip: 'B' },
  touch: { confirm: 'Toca', back: '✕', nav: '', skip: 'Saltar' },
}

const OPTIONS = [
  { key: 'music', label: 'Volumen de música', type: 'range' },
  { key: 'sfx', label: 'Volumen de efectos', type: 'range' },
  { key: 'vibration', label: 'Vibración del mando', type: 'toggle' },
  { key: 'shake', label: 'Sacudida de pantalla', type: 'toggle' },
  { key: 'dmgNumbers', label: 'Números de daño', type: 'toggle' },
  { key: 'autoFire', label: 'Disparo automático con stick derecho', type: 'toggle' },
  { key: 'aimAssist', label: 'Asistencia de puntería (mando / táctil)', type: 'toggle' },
  { key: 'name', label: 'Nombre para los récords', type: 'text' },
]

const FLAG_LABELS = {
  chatarrin: '🤖 Chatarrín reprogramado', scrapped: '⚙ Recolector desguazado', gemelas: '⚡ Gemelas perdonadas', gemelasJailed: '⛓ Gemelas entregadas',
  rosaFriend: '🌮 Amiga de Doña Rosa', barrioFree: '🔥 Contratos quemados', evidence: '📁 Pruebas guardadas', cityPower: '💡 Luz para la ciudad',
  overcharged: 'ϟ Chispa sobrecargado', spectra: '◆ Spectra escuchada', spectraJailed: '⛓ Spectra arrestada',
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export default class UI {
  constructor(game, input, audio, save) {
    this.game = game
    this.input = input
    this.audio = audio
    this.save = save
    this.root = document.getElementById('ui')
    this.screens = [...this.root.querySelectorAll('.screen')]
    this.current = null
    this.optionsFrom = 'title'
    this.dlg = null
    this.lockT = 0
    this.onSettings = null
    this.diff = save.data.lastDiff || 'normal'
    this.online = null
    this.coopSlots = []
    this.rankTab = 'daily'
    this.installEvt = null
    this.remapPad = null

    this.dlgEl = document.getElementById('dialogue')
    this.dlgName = document.getElementById('dlgName')
    this.dlgText = document.getElementById('dlgText')
    this.dlgPortrait = document.getElementById('dlgPortrait')
    this.toastEl = document.getElementById('toast')

    this._bind()
    this._buildOptions()
    this.refreshGlyphs()
    input.onDevice(() => this.refreshGlyphs())
  }

  // ------------------------------------------------------------------
  _bind() {
    this.root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act],[data-diff],[data-chapter],[data-up],[data-opt],[data-meta],[data-remap],[data-rk],[data-mission],[data-item],[data-map]')
      if (!el || el.disabled) return
      if (el.dataset.act) this._action(el.dataset.act, el)
      else if (el.dataset.mission) this.openBrief(el.dataset.mission)
      else if (el.dataset.item) this._buyItem(el.dataset.item)
      else if (el.dataset.map) this._selectMap(el.dataset.map)
      else if (el.dataset.meta) this._buyMeta(el.dataset.meta)
      else if (el.dataset.remap) this._startRemap(el.dataset.remap)
      else if (el.dataset.rk) this._selectRankTab(el.dataset.rk)
      else if (el.dataset.diff) this._selectDiff(el.dataset.diff)

      else if (el.dataset.up) this._pickUpgrade(el.dataset.up)
      else if (el.dataset.opt) this._toggleOption(el.dataset.opt, el)
    })
    this.root.addEventListener('focusin', (e) => {
      this.root.querySelectorAll('.focused').forEach((n) => n.classList.remove('focused'))
      e.target.classList.add('focused')
    })
    this.root.addEventListener('mouseover', (e) => {
      const el = e.target.closest('button, input[type=range]')
      if (el && !el.disabled && document.activeElement !== el && this.root.contains(el)) el.focus({ preventScroll: true })
    })
    this.dlgEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-choice]')
      if (b && this.dlg && this.dlg.choice) { this._pickChoice(Number(b.dataset.choice)); return }
      this._dlgClick = true
    })
  }

  refreshGlyphs() {
    let g = GLYPHS[this.input.device] || GLYPHS.kb
    const s = this.input.primary
    if (this.input.device === 'pad' && s) {
      g = { ...g, confirm: buttonName(s.map.confirm[0], s.standard), back: buttonName(s.map.back[0], s.standard), skip: buttonName(s.map.back[0], s.standard) }
    }
    document.querySelectorAll('[data-g]').forEach((el) => { el.textContent = g[el.dataset.g] || '' })
  }

  toast(msg) {
    this.toastEl.textContent = msg
    this.toastEl.classList.add('show')
    clearTimeout(this._toastT)
    this._toastT = setTimeout(() => this.toastEl.classList.remove('show'), 2400)
  }

  // ------------------------------------------------------------------
  // Pantallas
  // ------------------------------------------------------------------
  show(id) {
    for (const s of this.screens) s.classList.toggle('active', s.id === id)
    this.current = id
    this.curEl = document.getElementById(id)
    requestAnimationFrame(() => this.focusFirst())
  }

  closeAll() {
    for (const s of this.screens) s.classList.remove('active')
    this.current = null
    this.curEl = null
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
  }

  showTitle() {
    const dc = dailyChallenge(todayUTC())
    const d = this.save.data.daily
    const best = d.date === dc.date && d.best > 0 ? ` · tu mejor: ${fmtNum(d.best)}` : ''
    document.getElementById('dailyTeaser').textContent = `Hoy: ${dc.modDefs.map((m) => m.name).join(' + ')}${best}`
    document.getElementById('scrapTeaser').textContent = `${SCRAP_ICON} ${fmtNum(this.save.data.meta.scrap)} de chatarra`
    document.getElementById('installBtn').hidden = !this.installEvt
    const mains = MISSIONS.filter((m) => !m.side && !m.secret)
    const doneMain = mains.filter((m) => this.save.isDone(m.id)).length
    document.getElementById('storyTeaser').textContent = doneMain
      ? `Progreso ${doneMain}/${mains.length} · ${this.save.campaign.endings.length}/3 finales`
      : '3 actos · 10 jefes · decisiones con consecuencias'
    this.show('scr-title')
  }

  focusFirst() {
    if (!this.curEl) return
    const pref = this.curEl.querySelector('[data-autofocus]:not([disabled])')
    const el = pref && pref.offsetParent !== null ? pref : this._focusables()[0]
    if (el) el.focus({ preventScroll: true })
  }

  _focusables() {
    if (!this.curEl) return []
    return [...this.curEl.querySelectorAll('button:not([disabled]), input')].filter((e) => e.offsetParent !== null)
  }

  moveFocus(dir) {
    const list = this._focusables()
    if (!list.length) return
    const cur = document.activeElement
    if (!list.includes(cur)) { list[0].focus(); return }
    if (cur.type === 'range' && (dir === 'left' || dir === 'right')) {
      const step = 0.05
      cur.value = Math.max(0, Math.min(1, Number(cur.value) + (dir === 'right' ? step : -step)))
      cur.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    const r = cur.getBoundingClientRect()
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    let best = null, bestScore = Infinity
    for (const el of list) {
      if (el === cur) continue
      const b = el.getBoundingClientRect()
      const x = b.left + b.width / 2, y = b.top + b.height / 2
      const dx = x - cx, dy = y - cy
      let main, cross
      if (dir === 'up') { if (dy > -4) continue; main = -dy; cross = Math.abs(dx) }
      else if (dir === 'down') { if (dy < 4) continue; main = dy; cross = Math.abs(dx) }
      else if (dir === 'left') { if (dx > -4) continue; main = -dx; cross = Math.abs(dy) }
      else { if (dx < 4) continue; main = dx; cross = Math.abs(dy) }
      const score = main + cross * 2.5
      if (score < bestScore) { bestScore = score; best = el }
    }
    if (!best && (dir === 'down' || dir === 'up')) best = dir === 'down' ? list[0] : list[list.length - 1]
    if (best && best !== cur) {
      best.focus({ preventScroll: false })
      best.scrollIntoView({ block: 'nearest' })
      this.audio.sfx('ui')
    }
  }

  update(dt) {
    document.body.classList.toggle('in-game', this.game.state === 'playing')
    if (this.lockT > 0) {
      this.lockT -= dt
      if (this.lockT <= 0) document.getElementById('lvCards').classList.remove('locked')
    }
    const inp = this.input
    if (this.dlg) { this._updateDialogue(dt); return }
    if (!this.current) return
    // esperando un botón para reasignar
    if (inp.capture) {
      if (inp.keyPressed('Escape') || (this._capT -= dt) <= 0) this._cancelRemap()
      return
    }
    if (this.current === 'scr-coop') {
      this._coopTick()
      if (this._coopJoin()) { inp.consumeAll(); return }
    }
    if (this.current === 'scr-remap' && this.remapPad !== (inp.primary && inp.primary.index)) this._renderRemap()
    const dir = inp.menuDir()
    if (dir) this.moveFocus(dir)
    if (inp.confirm()) {
      const el = document.activeElement
      if (el && this.curEl && this.curEl.contains(el) && el.tagName === 'BUTTON' && !el.disabled) el.click()
      else if (el && el.tagName === 'INPUT' && el.type === 'text') el.focus()
      inp.consumeAll()
      return
    }
    if (inp.back() || (this.current === 'scr-pause' && inp.padPause())) {
      this._back()
      inp.consumeAll()
    }
  }

  _back() {
    const b = this.curEl && this.curEl.dataset.back
    if (!b) return
    this.audio.sfx('back')
    this._action(b)
  }

  _action(act) {
    const g = this.game
    if (act !== 'back' && act !== 'resume') this.audio.sfx('select')
    switch (act) {
      case 'story':
        g.coopDevices = null
        if (!this.save.data.progress.seenPrologue) { this.playPrologue(true); break }
        this.openStory()
        break
      case 'prologue': this.playPrologue(true); break
      case 'endless': g.coopDevices = null; this.openEndless(); break
      case 'daily': this.openDaily(); break
      case 'startDaily': g.coopDevices = null; g.startDaily(); break
      case 'ranking': this.openRanking(); break
      case 'rk-refresh': this._loadRanking(); break
      case 'shop': this.shopFrom = this.current; this.openShop(); break
      case 'shop-back':
        if (this.shopFrom === 'scr-brief' && this.briefId) this.openBrief(this.briefId)
        else if (this.shopFrom === 'scr-story') this.openStory()
        else this.show('scr-title')
        break
      case 'coop': this.openCoop(); break
      case 'coop-back': this.coopSlots = []; g.coopDevices = null; this.show('scr-title'); break
      case 'coop-reset': this.coopSlots = []; this._renderCoop(); break
      case 'coop-endless': g.coopDevices = this.coopSlots.slice(); g.startEndless(this.diff, this.endlessMap()); break
      case 'coop-story':
        g.coopDevices = this.coopSlots.slice()
        if (!this.save.data.progress.seenPrologue) { this.playPrologue(true); break }
        this.openStory()
        break
      case 'remap': this.openRemap(); break
      case 'remap-back': this._cancelRemap(); this._syncOptions(); this.show('scr-options'); break
      case 'remap-reset': this._resetRemap(); break
      case 'install': this._install(); break
      case 'res-ranking':
        this.rankTab = g.mode === 'daily' ? 'daily' : g.diffId
        g.quitToMenu()
        this.openRanking()
        break
      case 'records': this.openRecords(); break
      case 'howto': this.show('scr-howto'); break
      case 'options':
        this.optionsFrom = this.current === 'scr-pause' ? 'pause' : 'title'
        this._syncOptions()
        this.show('scr-options')
        break
      case 'options-back':
        if (this.optionsFrom === 'pause') this.openPause()
        else this.show('scr-title')
        break
      case 'title': this.show('scr-title'); break
      case 'back': this._back(); break
      case 'startEndless': g.startEndless(this.diff, this.endlessMap()); break
      case 'brief-start': if (this.briefId) { this.audio.sfx('select'); g.startStory(this.briefId, this.diff) } break
      case 'brief-back': this.openStory(); break
      case 'res-hub': g.quitToMenu(); this.openStory(); break
      case 'resume': this.audio.sfx('back'); g.resume(); break
      case 'restart':
        this.confirm('¿Reiniciar?', 'Perderás el progreso de esta partida.', () => g.restart(), () => this.openPause())
        break
      case 'quit':
        this.confirm('¿Salir al menú?', 'Perderás el progreso de esta partida.', () => g.quitToMenu(), () => this.openPause())
        break
      case 'confirm-yes': { const f = this._confirmYes; this._confirmYes = this._confirmNo = null; f && f(); break }
      case 'confirm-no': { const f = this._confirmNo; this._confirmYes = this._confirmNo = null; f && f(); break }
      case 'resetProgress': {
        const btn = document.getElementById('resetBtn')
        if (btn.dataset.armed) {
          this.save.resetProgress()
          btn.textContent = 'Progreso borrado'
          delete btn.dataset.armed
          this.toast('Progreso y récords borrados')
        } else {
          btn.dataset.armed = '1'
          btn.textContent = '¿Seguro? Pulsa otra vez'
        }
        break
      }
      // botones de resultado

      case 'res-retry': g.restart(); break
      case 'res-checkpoint': g.retryCheckpoint(); break
      case 'res-menu': g.quitToMenu(); break
      case 'res-chapters': g.quitToMenu(); this.openStory(); break
    }
  }

  confirm(text, sub, yes, no) {
    document.getElementById('confirmText').textContent = text
    document.getElementById('confirmSub').textContent = sub || ''
    this._confirmYes = yes
    this._confirmNo = no
    this.show('scr-confirm')
  }

  // ------------------------------------------------------------------
  // Dificultad / Historia / Supervivencia
  // ------------------------------------------------------------------
  _renderDiffRows() {
    const done = this.save.data.progress.campaignDone
    if (getDifficulty(this.diff).locked && !done) this.diff = 'normal'
    document.querySelectorAll('[data-diff-row]').forEach((row) => {
      row.innerHTML = DIFFICULTIES.map((d) => {
        const locked = d.locked && !done
        return `<button class="btn diff-btn ${d.id === this.diff ? 'selected' : ''}" data-diff="${d.id}" ${locked ? 'disabled' : ''}>
          ${esc(d.name)}${locked ? '<span class="lock">🔒 Termina la historia</span>' : ''}</button>`
      }).join('')
    })
    const d = getDifficulty(this.diff)
    document.querySelectorAll('[data-diff-desc]').forEach((el) => { el.textContent = d.desc })
  }

  _selectDiff(id) {
    this.diff = id
    this.save.data.lastDiff = id
    this.save.save()
    this.audio.sfx('select')
    const active = document.activeElement
    this._renderDiffRows()
    if (this.current === 'scr-story') this._renderCampaign()
    if (this.current === 'scr-endless') this._renderEndlessBest()
    const again = this.curEl && this.curEl.querySelector(`[data-diff="${id}"]`)
    if (again && active && active.dataset && active.dataset.diff) again.focus()
  }

  // ------------------------------------------------------------------
  // Campaña: base de la Resistencia e informe de misión
  // ------------------------------------------------------------------
  openStory() {
    // conversaciones pendientes en la base (después de completar misiones)
    const camp = this.save.campaign
    const pending = MISSIONS.find((m) => m.hubAfter && this.save.isDone(m.id) && !camp.seenHub[m.id])
    if (pending) {
      camp.seenHub[pending.id] = true
      this.save.save()
      this.closeAll()
      this.dialogue(pending.hubAfter, () => this.openStory())
      return
    }
    this._renderDiffRows()
    this._renderCampaign()
    const coop = this.game.coopDevices && this.game.coopDevices.length > 1
    document.querySelector('#scr-story .screen-title').textContent = coop ? 'Base de la Resistencia · Cooperativo' : 'Base de la Resistencia'
    document.getElementById('scr-story').dataset.back = coop ? 'coop' : 'title'
    this.show('scr-story')
  }

  _renderCampaign() {
    const camp = this.save.campaign
    const visible = MISSIONS.filter((m) => !this.save.missionStatus(m).hidden)
    const mains = MISSIONS.filter((m) => !m.side && !m.secret)
    const doneMain = mains.filter((m) => this.save.isDone(m.id)).length
    const flags = Object.keys(FLAG_LABELS).filter((k) => camp.flags[k]).map((k) => `<span class="chip">${FLAG_LABELS[k]}</span>`).join('')
    const route = camp.flags.route ? `<span class="chip">🧭 Ruta: ${camp.flags.route === 'puerto' ? 'Puerto' : 'Metro'}</span>` : ''
    const karma = camp.karma
    const kTxt = karma >= 2 ? 'Totown confía en ti' : karma >= 0 ? 'Los vecinos dudan' : 'Los vecinos te temen'
    document.getElementById('campHead').innerHTML = `
      <div class="camp-stats"><span>Historia <b>${doneMain}/${mains.length}</b></span><span>${SCRAP_ICON} <b>${fmtNum(this.save.data.meta.scrap)}</b></span>
      <span>Reputación: <b class="${karma >= 2 ? 'good' : karma < 0 ? 'bad' : ''}">${kTxt}</b></span>
      ${camp.endings.length ? `<span>Finales: <b>${camp.endings.length}/3</b></span>` : ''}</div>
      ${flags || route ? `<div class="camp-flags">${route}${flags}</div>` : ''}`
    let focus = null
    const html = ACTS.map((act) => {
      const ms = visible.filter((m) => m.act === act.num)
      if (!ms.length) return ''
      const cards = ms.map((m) => {
        const st = this.save.missionStatus(m)
        const done = this.save.isDone(m.id)
        const rec = this.save.chapter(m.id)
        const ranks = DIFFICULTIES.filter((d) => rec[d.id]).map((d) => `<span class="rank-pill r-${rec[d.id].rank}">${esc(d.name.slice(0, 3))} ${rec[d.id].rank}</span>`).join('')
        const accent = THEMES[m.theme] ? THEMES[m.theme].accent : '#4fc3f7'
        const item = st.needItem ? itemById(st.needItem) : null
        let status = ''
        if (!st.ok) status = `<span class="ch-lock">🔒 ${esc(st.reason)}</span>`
        else if (item) status = `<span class="ch-lock">🔧 Necesitas: ${item.icon} ${esc(item.name)}</span>`
        else if (!done) status = '<span class="ch-new">¡NUEVA!</span>'
        if (st.ok && !done && !m.side && !focus) focus = m.id
        const badges = [m.side ? '<span class="badge side">SECUNDARIA</span>' : '', m.secret ? '<span class="badge secret">SECRETA</span>' : '', m.routeChoice ? '<span class="badge route">RUTA</span>' : ''].join('')
        return `<button class="btn chapter ${done ? 'done' : ''} ${m.side ? 'side' : ''}" style="--ch:${accent}" data-mission="${m.id}" ${st.ok ? '' : 'disabled'}>
          <span class="ch-num">${m.side ? 'Secundaria' : 'Misión'} ${esc(m.num)} ${badges}</span>
          <span class="ch-title">${esc(m.title)}${done ? ' ✓' : ''}</span>
          <span class="ch-desc">${esc(m.desc)}</span>
          <span class="ch-boss">${m.boss ? 'Jefe: ' + esc(BOSS_INFO[m.boss].name) : 'Sin jefe'}</span>
          ${status}
          <span class="ch-ranks">${ranks}</span>
        </button>`
      }).join('')
      return `<h3 class="act-title">${esc(act.title)} <small>${esc(act.desc)}</small></h3><div class="chapter-list">${cards}</div>`
    }).join('')
    const list = document.getElementById('chapterList')
    list.innerHTML = html
    const target = list.querySelector(`[data-mission="${focus || this.briefId || 'suburbios'}"]`)
    if (target) target.setAttribute('data-autofocus', '')
  }

  openBrief(id) {
    const m = missionById(id)
    if (!m) return
    this.briefId = id
    this.audio.sfx('select')
    const camp = this.save.campaign
    const st = this.save.missionStatus(m)
    const act = ACTS.find((a) => a.num === m.act)
    document.getElementById('briefKicker').textContent = `${act ? act.title : ''} · ${m.side ? 'Misión secundaria' : 'Misión'} ${m.num}`
    document.getElementById('briefTitle').textContent = m.title
    document.getElementById('briefDesc').textContent = m.desc
    const objs = m.objectives.filter((o) => checkCond(o.if, camp)).map((o) => `<li>▸ ${esc(o.text)}${o.timeLimit ? ` <b>(contrarreloj)</b>` : ''}</li>`)
    if (m.boss) objs.push(`<li>▸ <b>Jefe:</b> ${esc(BOSS_INFO[m.boss].name)} — ${esc(BOSS_INFO[m.boss].title)}</li>`)
    document.getElementById('briefObj').innerHTML = objs.join('')
    const HZ = { debris: 'Escombros que caen', steam: 'Nubes de vapor ardiente', train: 'Trenes que cruzan las vías', shelling: 'Bombardeo desde los barcos', sweep: 'Láseres de cortafuegos' }
    const info = [`<li><b>Escenario:</b> ${esc(THEME_NAMES[m.theme] || m.theme)}</li>`]
    if (m.hazard) info.push(`<li><b>Peligro:</b> ${esc(HZ[m.hazard.type] || m.hazard.type)}</li>`)
    const R = m.reward || {}
    const done = this.save.isDone(m.id)
    const rw = []
    if (R.scrap) rw.push(`${SCRAP_ICON} ${R.scrap}`)
    if (R.item) rw.push(`${itemById(R.item).icon} ${itemById(R.item).name}`)
    if (R.set && R.set.rosaFriend) rw.push('15% de descuento en el Taller')
    if (rw.length) info.push(`<li><b>Recompensa${done ? ' (ya conseguida)' : ''}:</b> ${esc(rw.join(' · '))}${done && m.repeatReward ? ` · repetir: ${SCRAP_ICON} ${m.repeatReward}` : ''}</li>`)
    const rec = this.save.chapter(m.id)
    const best = DIFFICULTIES.filter((d) => rec[d.id]).map((d) => `${d.name}: ${rec[d.id].rank}`).join(' · ')
    if (best) info.push(`<li><b>Tus rangos:</b> ${esc(best)}</li>`)
    if (m.routeChoice && !camp.flags.route) info.push('<li><b>Decisión de ruta:</b> la primera que completes marcará cómo llegas a la Torre.</li>')
    document.getElementById('briefInfo').innerHTML = info.join('')
    const warn = document.getElementById('briefWarn')
    const startBtn = document.getElementById('briefStart')
    const shopBtn = document.getElementById('briefShop')
    const item = st.needItem ? itemById(st.needItem) : null
    warn.hidden = !item && st.ok
    warn.textContent = item ? `Maya: «Sin ${item.name} no llegas ni a la puerta. Lo tienes en el Taller por ${itemCost(item, camp.flags)} de chatarra.»` : st.reason || ''
    startBtn.disabled = !st.ok || !!item
    shopBtn.hidden = !item
    this._briefShop = !!item
    this.show('scr-brief')
    if (item) requestAnimationFrame(() => shopBtn.focus())
  }

  openEndless() {
    this._renderDiffRows()
    this._renderMaps()
    this._renderEndlessBest()
    this.show('scr-endless')
  }

  _unlockedMaps() {
    const maps = ['arena']
    for (const m of MISSIONS) if (this.save.isDone(m.id) && !maps.includes(m.theme)) maps.push(m.theme)
    return maps
  }

  endlessMap() {
    const maps = this._unlockedMaps()
    const cur = this.save.data.lastMap
    return maps.includes(cur) ? cur : 'arena'
  }

  _renderMaps() {
    const maps = this._unlockedMaps()
    const all = Object.keys(THEME_NAMES)
    const cur = this.endlessMap()
    document.getElementById('mapRow').innerHTML = all.map((t) => {
      const ok = maps.includes(t)
      return `<button class="btn diff-btn map-btn ${t === cur ? 'selected' : ''}" style="--ch:${THEMES[t].accent}" data-map="${t}" ${ok ? '' : 'disabled'}>${ok ? esc(THEME_NAMES[t]) : '🔒'}</button>`
    }).join('')
    document.getElementById('mapDesc').textContent = `${THEME_NAMES[cur]} · ${maps.length}/${all.length} mapas (se desbloquean en la Historia)`
  }

  _selectMap(t) {
    this.save.data.lastMap = t
    this.save.save()
    this.audio.sfx('select')
    this._renderMaps()
    const el = document.querySelector(`[data-map="${t}"]`)
    if (el) el.focus()
  }

  _renderEndlessBest() {
    const best = this.save.data.records.filter((r) => r.diff === this.diff && !r.coop)[0]
    document.getElementById('endlessBest').innerHTML = best
      ? `<p class="screen-sub">Tu mejor marca en <b>${esc(getDifficulty(this.diff).name)}</b>: <b style="color:var(--gold)">${fmtNum(best.score)}</b> puntos · oleada ${best.wave}</p>`
      : `<p class="screen-sub">Aún no tienes marca en <b>${esc(getDifficulty(this.diff).name)}</b>.</p>`
  }

  playPrologue(thenStory) {
    this.closeAll()
    this.audio.music('calm', 0)
    this.dialogue(PROLOGUE, () => {
      this.save.data.progress.seenPrologue = true
      this.save.save()
      this.audio.music('menu')
      if (thenStory) this.openStory()
      else this.showTitle()
    }, { narr: true })
  }

  // ------------------------------------------------------------------
  // Récords
  // ------------------------------------------------------------------
  openRecords() {
    const story = document.getElementById('recStory')
    story.innerHTML = `<table class="rec-table"><tr><th>Misión</th><th>Mejor rango</th><th class="num">Puntos</th></tr>${MISSIONS.filter((m) => !this.save.missionStatus(m).hidden).map((ch) => {
      const rec = this.save.chapter(ch.id)
      let best = null
      for (const d of DIFFICULTIES) if (rec[d.id] && (!best || rec[d.id].score > best.score)) best = { ...rec[d.id], d: d.name }
      return `<tr><td>${ch.num}. ${esc(ch.title)}</td><td>${best ? `<span class="rank-pill r-${best.rank}">${best.rank}</span> <small>${esc(best.d)}</small>` : '—'}</td><td class="num">${best ? fmtNum(best.score) : '—'}</td></tr>`
    }).join('')}</table>`
    const recs = this.save.data.records
    const endless = document.getElementById('recEndless')
    endless.innerHTML = recs.length
      ? `<table class="rec-table"><tr><th>#</th><th>Piloto</th><th>Dific.</th><th class="num">Oleada</th><th class="num">Puntos</th></tr>${recs.map((r, i) =>
        `<tr class="${i === 0 ? 'first' : ''}"><td>${i + 1}</td><td>${esc(r.name)}${r.coop ? ' <small>(coop)</small>' : ''}</td><td>${esc(getDifficulty(r.diff).name)}</td><td class="num">${r.wave}</td><td class="num">${fmtNum(r.score)}</td></tr>`).join('')}</table>`
      : '<p class="empty">Todavía no hay marcas. ¡Juega Supervivencia!</p>'
    this.show('scr-records')
  }

  // ------------------------------------------------------------------
  // Ranking mundial y reto diario
  // ------------------------------------------------------------------
  _boardHtml(data, limit = 20) {
    if (!data || !data.entries.length) return '<p class="empty">Todavía no hay marcas. ¡Sé el primero!</p>'
    const rows = data.entries.slice(0, limit).map((e) => `<tr class="${e.me ? 'me' : ''} ${e.rank === 1 ? 'first' : ''}">
      <td>${e.rank <= 3 ? ['🥇', '🥈', '🥉'][e.rank - 1] : e.rank}</td><td>${esc(e.name)}${e.me ? ' <small>(tú)</small>' : ''}</td>
      <td class="num">${e.wave || '—'}</td><td class="num">${e.time ? fmtTime(e.time) : '—'}</td><td class="num">${fmtNum(e.score)}</td></tr>`).join('')
    const me = data.me && !data.entries.slice(0, limit).some((e) => e.me)
      ? `<tr class="me sep"><td>${data.me.rank}</td><td>${esc(this.save.data.settings.name || 'Tú')} <small>(tú)</small></td><td></td><td></td><td class="num">${fmtNum(data.me.score)}</td></tr>` : ''
    return `<table class="rec-table"><tr><th>#</th><th>Piloto</th><th class="num">Oleada</th><th class="num">Tiempo</th><th class="num">Puntos</th></tr>${rows}${me}</table>
      <p class="small">${fmtNum(data.total)} pilotos en esta tabla.</p>`
  }

  _boardError() {
    const s = this.online ? this.online.status : 'disabled'
    if (s === 'disabled') return '<p class="empty">El ranking mundial aún no está activado en este servidor.</p>'
    if (s === 'offline') return '<p class="empty">Sin conexión. Tus marcas se enviarán cuando vuelvas a estar en línea.</p>'
    return '<p class="empty">No se pudo cargar el ranking. Inténtalo de nuevo.</p>'
  }

  async _fillBoard(el, board, limit) {
    const token = (this._boardToken = (this._boardToken || 0) + 1)
    el.innerHTML = '<p class="empty">Cargando…</p>'
    if (!this.online) { el.innerHTML = this._boardError(); return }
    try {
      const data = await this.online.top(board, limit)
      if (token === this._boardToken) el.innerHTML = this._boardHtml(data, limit)
    } catch (e) {
      if (token === this._boardToken) el.innerHTML = this._boardError()
    }
  }

  openDaily() {
    const dc = dailyChallenge(todayUTC())
    const d = this.save.data.daily
    document.getElementById('dailyDate').textContent = `Reto del ${dc.date} (UTC). Todo el mundo juega con estas mismas reglas hasta medianoche UTC. Sin mejoras del Taller: solo cuenta tu habilidad.`
    const starts = dc.starts.map((id) => getUpgrade(id)).filter(Boolean)
    document.getElementById('dailyRules').innerHTML =
      dc.modDefs.map((m) => `<div class="rule"><span class="r-icon">${m.icon}</span><span><b>${esc(m.name)}</b><br><small>${esc(m.desc)}</small></span></div>`).join('') +
      `<div class="rule"><span class="r-icon">✚</span><span><b>Empiezas con</b><br><small>${starts.map((u) => `${u.icon} ${esc(u.name)}`).join(' · ')}</small></span></div>` +
      `<div class="rule"><span class="r-icon">⌖</span><span><b>Escenario</b><br><small>${esc(THEME_NAMES[dc.theme] || 'Arena')} · dificultad Piloto</small></span></div>`
    const mine = d.date === dc.date ? d : { best: 0, plays: 0 }
    document.getElementById('dailyBest').innerHTML = mine.plays
      ? `<p class="screen-sub">Tu mejor marca de hoy: <b style="color:var(--gold)">${fmtNum(mine.best)}</b> · ${mine.plays} intento${mine.plays === 1 ? '' : 's'}</p>`
      : '<p class="screen-sub">Aún no has jugado el reto de hoy. Intentos ilimitados: cuenta tu mejor marca.</p>'
    this.show('scr-daily')
    this._fillBoard(document.getElementById('dailyBoard'), boardDaily(dc.date), 10)
  }

  openRanking() {
    this._renderRankTabs()
    this.show('scr-ranking')
    this._loadRanking()
  }

  _renderRankTabs() {
    const tabs = [['daily', 'Reto de hoy'], ...DIFFICULTIES.map((d) => [d.id, d.name])]
    document.getElementById('rankTabs').innerHTML = tabs.map(([id, name]) =>
      `<button class="btn diff-btn ${id === this.rankTab ? 'selected' : ''}" data-rk="${id}" ${id === this.rankTab ? 'data-autofocus' : ''}>${esc(name)}</button>`).join('')
    document.getElementById('rankDesc').textContent = this.rankTab === 'daily'
      ? `Reto diario del ${todayUTC()} (UTC).`
      : `Supervivencia en dificultad ${getDifficulty(this.rankTab).name} (1 jugador).`
  }

  _selectRankTab(id) {
    this.rankTab = id
    this.audio.sfx('select')
    this._renderRankTabs()
    const again = document.querySelector(`[data-rk="${id}"]`)
    if (again) again.focus()
    this._loadRanking()
  }

  _loadRanking() {
    const board = this.rankTab === 'daily' ? boardDaily(todayUTC()) : boardEndless(this.rankTab)
    this._fillBoard(document.getElementById('rankBoard'), board, 25)
  }

  // ------------------------------------------------------------------
  // Taller (progresión)
  // ------------------------------------------------------------------
  openShop() {
    this._renderShop()
    this.show('scr-shop')
  }

  _renderShop(focusId) {
    const m = this.save.data.meta
    const flags = this.save.campaign.flags
    document.getElementById('shopScrap').innerHTML = `${SCRAP_ICON} <b>${fmtNum(m.scrap)}</b> de chatarra <small>· ${fmtNum(m.earned)} ganada en total${flags.rosaFriend ? ' · 🌮 15% de descuento de vecino en el equipo' : ''}</small>`
    document.getElementById('itemList').innerHTML = ITEMS.map((it, i) => {
      const own = !!m.items[it.id]
      const cost = itemCost(it, flags)
      return `<button class="btn shop-item ${own ? 'maxed' : cost > m.scrap ? 'poor' : ''}" data-item="${it.id}" ${own ? 'disabled' : ''} ${(focusId ? it.id === focusId : i === 0) ? 'data-autofocus' : ''}>
        <span class="s-icon item">${it.icon}</span>
        <span class="s-body"><span class="s-name">${esc(it.name)}</span><span class="s-desc">${esc(it.desc)}</span>${it.needed ? `<span class="s-need">Necesario para: ${esc(it.needed)}</span>` : ''}</span>
        <span class="s-cost">${own ? 'INSTALADO' : `${SCRAP_ICON} ${fmtNum(cost)}`}</span>
      </button>`
    }).join('')
    document.getElementById('shopList').innerHTML = META_UPGRADES.map((u, i) => {
      const lv = m.levels[u.id] || 0
      const maxed = lv >= u.max
      const cost = metaCost(u, lv)
      const pips = Array.from({ length: u.max }, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')
      void i
      return `<button class="btn shop-item ${maxed ? 'maxed' : cost > m.scrap ? 'poor' : ''}" data-meta="${u.id}" ${maxed ? 'disabled' : ''} ${focusId && u.id === focusId ? 'data-autofocus' : ''}>
        <span class="s-icon">${u.icon}</span>
        <span class="s-body"><span class="s-name">${esc(u.name)}</span><span class="s-desc">${esc(u.desc)}</span><span class="pips">${pips}</span></span>
        <span class="s-cost">${maxed ? 'MÁX.' : `${SCRAP_ICON} ${fmtNum(cost)}`}</span>
      </button>`
    }).join('')
  }

  _buyItem(id) {
    const it = itemById(id)
    const m = this.save.data.meta
    if (!it || m.items[id]) return
    const cost = itemCost(it, this.save.campaign.flags)
    if (!this.save.buyItem(id, cost)) {
      this.audio.sfx('denied')
      this.toast(`Te faltan ${fmtNum(cost - m.scrap)} de chatarra`)
      return
    }
    this.audio.sfx('levelup')
    this.toast(`${it.icon} ${it.name} instalado`)
    this._renderShop(id)
    if (this._briefShop && this.briefId) { this._briefShop = false; this.openBrief(this.briefId); return }
    this.focusFirst()
  }

  _buyMeta(id) {
    const u = META_UPGRADES.find((x) => x.id === id)
    const lv = this.save.data.meta.levels[id] || 0
    if (!u || lv >= u.max) return
    const cost = metaCost(u, lv)
    if (!this.save.buyMeta(id, cost)) {
      this.audio.sfx('denied')
      this.toast(`Te faltan ${fmtNum(cost - this.save.data.meta.scrap)} de chatarra`)
      return
    }
    this.audio.sfx('levelup')
    this.toast(`${u.icon} ${u.name} · nivel ${lv + 1}`)
    this._renderShop(id)
    const el = document.querySelector(`[data-meta="${id}"]`)
    if (el && !el.disabled) el.focus()
    else this.focusFirst()
  }

  // ------------------------------------------------------------------
  // Cooperativo local
  // ------------------------------------------------------------------
  openCoop() {
    this.coopSlots = (this.game.coopDevices || []).filter((d) => d === 'kb' || this.input.padState(d))
    this._renderDiffRows()
    this._renderCoop()
    this.show('scr-coop')
  }

  _devName(d) {
    if (d === 'kb') return '⌨ Teclado y ratón'
    const s = this.input.padState(d)
    if (!s) return `🎮 Mando ${d + 1} (desconectado)`
    const name = (s.id || '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 34)
    return `🎮 ${name || 'Mando ' + (d + 1)}`
  }

  _renderCoop() {
    const slots = this.coopSlots
    document.getElementById('coopSlots').innerHTML = [0, 1].map((i) => {
      const d = slots[i]
      const col = i === 0 ? 'var(--accent)' : '#ffa45c'
      return `<div class="coop-slot ${d !== undefined ? 'ready' : ''}" style="--pc:${col}">
        <span class="cs-label">JUGADOR ${i + 1}</span>
        <span class="cs-dev">${d !== undefined ? esc(this._devName(d)) : (i === slots.length ? 'Pulsa A en un mando o Enter en el teclado…' : 'Esperando…')}</span>
      </div>`
    }).join('')
    const ready = slots.length === 2
    document.getElementById('coopEndlessBtn').disabled = !ready
    document.getElementById('coopStoryBtn').disabled = !ready
    this._coopSig = this._coopSignature()
  }

  _coopSignature() { return this.coopSlots.map((d) => (d === 'kb' ? 'kb' : this.input.padState(d) ? d : 'x' + d)).join(',') }

  _coopTick() {
    // quita mandos desconectados
    if (this._coopSignature() !== this._coopSig) {
      this.coopSlots = this.coopSlots.filter((d) => d === 'kb' || this.input.padState(d))
      this._renderCoop()
    }
  }

  _coopJoin() {
    const inp = this.input
    if (this.coopSlots.length >= 2) return false
    let joined = null
    for (const s of inp.padList()) {
      if (!this.coopSlots.includes(s.index) && inp.actPressed(s, 'confirm')) { joined = s.index; break }
    }
    if (joined === null && !this.coopSlots.includes('kb') && inp.keyPressed('Enter', 'NumpadEnter')) joined = 'kb'
    if (joined === null) return false
    this.coopSlots.push(joined)
    this.audio.sfx('levelup')
    inp.rumblePad(inp.padState(joined), 0.4, 0.4, 160)
    this._renderCoop()
    if (this.coopSlots.length === 2) document.getElementById('coopEndlessBtn').focus()
    return true
  }

  // ------------------------------------------------------------------
  // Reasignar botones del mando
  // ------------------------------------------------------------------
  openRemap() {
    this.remapPad = null
    this._renderRemap()
    this.show('scr-remap')
  }

  _renderRemap() {
    const s = this.input.primary
    this.remapPad = s ? s.index : null
    const info = document.getElementById('remapPad')
    const list = document.getElementById('remapList')
    if (!s) {
      info.textContent = 'Conecta un mando y pulsa cualquier botón para configurarlo.'
      list.innerHTML = ''
      return
    }
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.remap : null
    info.innerHTML = `Configurando: <b>${esc(this._devName(s.index).replace('🎮 ', ''))}</b>${s.standard ? '' : ' <small>(mapeo no estándar)</small>'}. Elige una acción y pulsa el botón que quieras. Se guarda para este modelo de mando.`
    list.innerHTML = ACTIONS.map((a) => {
      const btns = (s.map[a.id] || []).map((i) => buttonName(i, s.standard)).join(' / ') || '—'
      return `<div class="opt-row"><label>${esc(a.label)}</label><button class="btn" data-remap="${a.id}">${esc(btns)}</button></div>`
    }).join('')
    if (active) {
      const el = list.querySelector(`[data-remap="${active}"]`)
      if (el) el.focus()
    }
  }

  _startRemap(action) {
    const s = this.input.primary
    if (!s) { this.audio.sfx('denied'); return }
    const a = ACTIONS.find((x) => x.id === action)
    const wait = document.getElementById('remapWait')
    wait.hidden = false
    wait.textContent = `Pulsa en el mando el botón para «${a.label}»… (Esc para cancelar)`
    this._capT = 8
    this.input.capture = (st, i) => {
      const maps = this.save.data.settings.padMaps
      const cur = { ...DEFAULT_MAP, ...(maps[st.id] || {}) }
      cur[action] = [i]
      maps[st.id] = cur
      this.save.save()
      this.onSettings && this.onSettings()
      st.map = this.input.mapFor(st.id)
      wait.hidden = true
      this.audio.sfx('select')
      this.toast(`${a.label}: ${buttonName(i, st.standard)}`)
      this._renderRemap()
      const el = document.querySelector(`[data-remap="${action}"]`)
      if (el) el.focus()
      this.refreshGlyphs()
    }
  }

  _cancelRemap() {
    if (!this.input.capture) return
    this.input.capture = null
    document.getElementById('remapWait').hidden = true
    this.audio.sfx('back')
    this.input.consumeAll()
  }

  _resetRemap() {
    const s = this.input.primary
    if (!s) return
    delete this.save.data.settings.padMaps[s.id]
    this.save.save()
    this.onSettings && this.onSettings()
    s.map = this.input.mapFor(s.id)
    this.toast('Botones restablecidos')
    this._renderRemap()
    this.refreshGlyphs()
  }

  // ------------------------------------------------------------------
  // Instalación (PWA)
  // ------------------------------------------------------------------
  setInstallable(evt) {
    this.installEvt = evt
    const b = document.getElementById('installBtn')
    if (b) b.hidden = !evt
  }

  async _install() {
    const evt = this.installEvt
    if (!evt) return
    this.setInstallable(null)
    try {
      evt.prompt()
      const r = await evt.userChoice
      if (r && r.outcome === 'accepted') this.toast('¡Instalado! Ya puedes jugar sin conexión.')
    } catch (e) { /* ignorado */ }
    if (this.current === 'scr-title') this.focusFirst()
  }

  // ------------------------------------------------------------------
  // Opciones
  // ------------------------------------------------------------------
  _buildOptions() {
    const list = document.getElementById('optionsList')
    list.innerHTML = OPTIONS.map((o) => {
      if (o.type === 'range') return `<div class="opt-row"><label for="opt-${o.key}">${o.label}</label><div style="display:flex;gap:10px;align-items:center"><input type="range" id="opt-${o.key}" min="0" max="1" step="0.05" data-key="${o.key}"><span class="opt-val" id="optv-${o.key}"></span></div></div>`
      if (o.type === 'toggle') return `<div class="opt-row"><label>${o.label}</label><button class="btn" data-opt="${o.key}"></button></div>`
      return `<div class="opt-row"><label for="opt-${o.key}">${o.label}</label><input type="text" id="opt-${o.key}" maxlength="16" data-key="${o.key}" spellcheck="false"></div>`
    }).join('')
    list.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.key
        this.save.data.settings[k] = inp.type === 'range' ? Number(inp.value) : inp.value.trim() || 'Tibocs'
        if (inp.type === 'range') document.getElementById(`optv-${k}`).textContent = Math.round(inp.value * 100) + '%'
        this.save.save()
        this.onSettings && this.onSettings()
      })
    })
    this._syncOptions()
  }

  _syncOptions() {
    const s = this.save.data.settings
    for (const o of OPTIONS) {
      if (o.type === 'range') {
        document.getElementById(`opt-${o.key}`).value = s[o.key]
        document.getElementById(`optv-${o.key}`).textContent = Math.round(s[o.key] * 100) + '%'
      } else if (o.type === 'toggle') {
        const b = this.root.querySelector(`[data-opt="${o.key}"]`)
        b.textContent = s[o.key] ? 'Sí' : 'No'
        b.classList.toggle('on', !!s[o.key])
      } else {
        document.getElementById(`opt-${o.key}`).value = s[o.key]
      }
    }
    const rb = document.getElementById('resetBtn')
    rb.textContent = 'Borrar progreso'
    delete rb.dataset.armed
  }

  _toggleOption(key) {
    const s = this.save.data.settings
    s[key] = !s[key]
    this.save.save()
    this._syncOptions()
    this.audio.sfx('select')
    this.onSettings && this.onSettings()
    if (key === 'vibration' && s[key]) this.input.rumble(0.5, 0.5, 200)
  }

  // ------------------------------------------------------------------
  // Pausa
  // ------------------------------------------------------------------
  openPause() {
    const g = this.game
    const info = g.director ? g.director.hud() : null
    document.getElementById('pauseObjective').textContent = info ? `${info.label}\n${info.text}${info.count ? ' · ' + info.count : ''}` : ''
    document.getElementById('pauseBuild').innerHTML = this._buildChips(g.player)
    this.show('scr-pause')
  }

  _buildChips(p) {
    if (!p) return ''
    return UPGRADES.filter((u) => p.upgrades[u.id]).map((u) => `<span class="chip">${u.icon} ${esc(u.name)}<b>${p.upgrades[u.id]}</b></span>`).join('')
  }

  // ------------------------------------------------------------------
  // Subida de nivel
  // ------------------------------------------------------------------
  openLevelUp({ title, sub, choices, player, color }, onPick) {
    document.getElementById('lvTitle').textContent = title
    document.getElementById('lvTitle').style.color = color || ''
    document.getElementById('lvSub').textContent = sub
    const cards = document.getElementById('lvCards')
    cards.innerHTML = choices.map((u) => {
      const lv = player.upgrades[u.id] || 0
      const lvText = u.max === Infinity ? 'ESPECIAL' : `NV ${lv} → ${lv + 1} / ${u.max}`
      return `<button class="btn card ${lv === 0 && u.max !== Infinity ? 'new' : ''}" data-up="${u.id}">
        <span class="c-icon">${u.icon}</span>
        <span><span class="c-name">${esc(u.name)}</span><br><span class="c-level">${lvText}</span></span>
        <span class="c-desc">${esc(u.desc)}</span>
      </button>`
    }).join('')
    document.getElementById('lvBuild').innerHTML = this._buildChips(player)
    cards.classList.add('locked')
    this.lockT = 0.45
    this._onPick = onPick
    this.show('scr-levelup')
  }

  _pickUpgrade(id) {
    if (this.lockT > 0 || !this._onPick) return
    const f = this._onPick
    this._onPick = null
    this.audio.sfx('select')
    f(id)
  }

  // ------------------------------------------------------------------
  // Resultado
  // ------------------------------------------------------------------
  showResult(r) {
    const g = this.game
    const kick = document.getElementById('resKicker')
    const title = document.getElementById('resTitle')
    const sub = document.getElementById('resSub')
    const rank = document.getElementById('resRank')
    const stats = document.getElementById('resStats')
    const btns = document.getElementById('resButtons')
    rank.className = 'rank'
    rank.textContent = ''
    document.getElementById('resScrap').innerHTML = r.scrap
      ? `+${fmtNum(r.scrap)} ${SCRAP_ICON} de chatarra <small>(tienes ${fmtNum(this.save.data.meta.scrap)} · gástala en el Taller)</small>` : ''
    const onl = document.getElementById('resOnline')
    onl.textContent = ''
    onl.className = 'res-online'
    let buttons = []
    if (r.rewards && r.rewards.length) document.getElementById('resScrap').innerHTML += `<br>${r.rewards.map(esc).join(' · ')}`
    if (r.type === 'victory') {
      kick.textContent = `${g.chapter.side ? 'Secundaria' : 'Misión'} ${g.chapter.num} · ${getDifficulty(g.diffId).name}`
      title.textContent = r.ending ? r.ending.title.toUpperCase() : 'MISIÓN COMPLETADA'
      title.className = 'result-title win'
      sub.textContent = r.ending
        ? (r.unlockedNightmare ? '¡Dificultad Pesadilla desbloqueada!' : `${g.chapter.title} completada.`)
        : `${g.chapter.title} completada.${r.isBest ? ' ¡Nuevo récord!' : ''}`
      rank.textContent = r.rank
      rank.classList.add(`r-${r.rank}`)
      buttons.push(['res-hub', 'Volver a la base', true])
      buttons.push(['res-retry', 'Repetir misión'])
      buttons.push(['res-menu', 'Menú principal'])
    } else if (r.type === 'defeat') {
      kick.textContent = `${g.chapter.side ? 'Secundaria' : 'Misión'} ${g.chapter.num} · ${getDifficulty(g.diffId).name}`
      title.textContent = 'MISIÓN FALLIDA'
      title.className = 'result-title lose'
      sub.textContent = r.reason ? `${r.reason} «Lo intentaremos otra vez, Tibocs.» — Nora` : '«El Chispa aguanta, Tibocs. Vuelve a intentarlo.» — Nora'
      if (r.canCheckpoint) buttons.push(['res-checkpoint', 'Reintentar desde el jefe', true])
      buttons.push(['res-retry', 'Reiniciar misión', !r.canCheckpoint])
      buttons.push(['res-hub', 'Volver a la base'])
      buttons.push(['res-menu', 'Menú principal'])
    } else if (r.type === 'daily') {
      kick.textContent = `Reto diario · ${g.daily.date}`
      title.textContent = 'FIN DEL RETO'
      title.className = 'result-title lose'
      sub.textContent = r.isBest ? '¡Tu mejor marca de hoy!' : `Tu mejor marca de hoy: ${fmtNum(r.best)}`
      buttons.push(['res-retry', 'Intentarlo otra vez', true])
      buttons.push(['res-ranking', 'Ver ranking mundial'])
      buttons.push(['res-menu', 'Menú principal'])
    } else {
      kick.textContent = `${r.coop ? 'Cooperativo' : 'Supervivencia'} · ${getDifficulty(g.diffId).name}`
      title.textContent = 'FIN DE LA PARTIDA'
      title.className = 'result-title lose'
      sub.textContent = r.position === 0 ? '¡Nuevo récord absoluto!' : r.position >= 0 ? `Entras en el top 10 local: puesto #${r.position + 1}` : 'No entras en el top 10 esta vez.'
      buttons.push(['res-retry', 'Jugar otra vez', true])
      if (r.online) buttons.push(['res-ranking', 'Ver ranking mundial'])
      buttons.push(['res-menu', 'Menú principal'])
    }
    stats.innerHTML = r.stats.map(([k, v, big]) => `<span class="k">${esc(k)}</span><span class="v ${big ? 'big' : ''}">${typeof v === 'number' ? fmtNum(v) : esc(v)}</span>`).join('')
    btns.innerHTML = buttons.map(([act, label, primary]) => `<button class="btn ${primary ? 'btn-primary' : ''}" data-act="${act}" ${primary ? 'data-autofocus' : ''}>${esc(label)}</button>`).join('')
    this.show('scr-result')
  }

  setOnlineStatus(text, good = false) {
    const el = document.getElementById('resOnline')
    if (!el) return
    el.textContent = text
    el.className = `res-online ${good ? 'good' : ''}`
  }

  // ------------------------------------------------------------------
  // Diálogos
  // ------------------------------------------------------------------
  // Las líneas pueden ser [hablante, texto, condición] o { choice, options } (decisión)
  dialogue(lines, onDone, opts = {}) {
    this.dlg = { lines: lines.slice(), i: -1, onDone, chars: 0, typeT: 0, choice: null, sel: 0 }
    this.dlgEl.classList.add('active')
    this.dlgEl.classList.toggle('narr', !!opts.narr)
    this._dlgClick = false
    this.input.consumeAll()
    if (!this._advanceLine()) this._endDialogue()
  }

  _lineOk(l) { return !Array.isArray(l) || checkCond(l[2], this.save.campaign) }

  // pasa a la siguiente línea válida; false si ya no quedan
  _advanceLine() {
    const d = this.dlg
    do { d.i++ } while (d.i < d.lines.length && !this._lineOk(d.lines[d.i]))
    if (d.i >= d.lines.length) return false
    this._showLine()
    return true
  }

  _showLine() {
    const d = this.dlg
    const line = d.lines[d.i]
    const box = document.getElementById('dlgChoices')
    box.innerHTML = ''
    if (!Array.isArray(line)) {
      // decisión
      d.choice = line
      d.sel = 0
      this.dlgEl.classList.remove('narr')
      this.dlgEl.classList.add('choosing')
      this.dlgName.textContent = 'DECISIÓN'
      this.dlgName.style.color = '#ffd166'
      this.dlgText.textContent = line.choice
      d.chars = line.choice.length
      const c = this.dlgPortrait.getContext('2d')
      c.clearRect(0, 0, 128, 128)
      drawPortrait(c, 'tibocs', 2, 2, 124)
      box.innerHTML = line.options.map((o, i) => `<button class="btn dlg-choice ${i === 0 ? 'sel' : ''}" data-choice="${i}"><b>${esc(o.label)}</b><small>${esc(o.desc || '')}</small></button>`).join('')
      this.audio.sfx('objective')
      return
    }
    d.choice = null
    this.dlgEl.classList.remove('choosing')
    const [sp] = line
    const S = SPEAKERS[sp] || SPEAKERS.narr
    this.dlgEl.classList.toggle('narr', sp === 'narr')
    this.dlgName.textContent = S.name
    this.dlgName.style.color = S.color
    this.dlgText.textContent = ''
    d.chars = 0
    if (sp !== 'narr') {
      const c = this.dlgPortrait.getContext('2d')
      c.clearRect(0, 0, 128, 128)
      drawPortrait(c, sp, 2, 2, 124)
    }
  }

  _pickChoice(i) {
    const d = this.dlg
    if (!d || !d.choice) return
    const opt = d.choice.options[i]
    if (!opt) return
    this.save.applyChoice(opt)
    const fx = []
    if (opt.karma > 0) fx.push('Los vecinos lo recordarán')
    if (opt.karma < 0) fx.push('Los vecinos no lo olvidarán')
    if (opt.scrap) fx.push(`+${opt.scrap} ${SCRAP_ICON}`)
    this.toast(`✔ ${opt.label}${fx.length ? ' · ' + fx.join(' · ') : ''}`)
    this.audio.sfx('levelup')
    if (opt.reply) d.lines.splice(d.i + 1, 0, ...opt.reply)
    d.choice = null
    document.getElementById('dlgChoices').innerHTML = ''
    this.dlgEl.classList.remove('choosing')
    this.input.consumeAll()
    if (!this._advanceLine()) this._endDialogue()
  }

  _updateDialogue(dt) {
    const d = this.dlg
    const inp = this.input
    if (d.choice) {
      // navegar entre opciones
      const dir = inp.menuDir()
      const n = d.choice.options.length
      if (dir === 'up' || dir === 'left') d.sel = (d.sel + n - 1) % n
      if (dir === 'down' || dir === 'right') d.sel = (d.sel + 1) % n
      if (dir) {
        this.audio.sfx('ui')
        document.querySelectorAll('#dlgChoices .dlg-choice').forEach((b, k) => b.classList.toggle('sel', k === d.sel))
      }
      if (inp.confirm()) { inp.consumeAll(); this._pickChoice(d.sel) }
      this._dlgClick = false
      return
    }
    const text = d.lines[d.i][1]
    if (d.chars < text.length) {
      const before = Math.floor(d.chars)
      d.chars = Math.min(text.length, d.chars + dt * 50)
      const now = Math.floor(d.chars)
      if (now !== before) {
        this.dlgText.textContent = text.slice(0, now)
        d.typeT -= dt
        if (d.typeT <= 0) { this.audio.sfx('type'); d.typeT = 0.05 }
      }
    }
    const adv = inp.confirm() || this._dlgClick || inp.mouse.rightPressed
    this._dlgClick = false
    if (inp.back()) {
      inp.consumeAll()
      // saltar: se detiene en la siguiente decisión (no se pueden saltar)
      const next = d.lines.findIndex((l, k) => k > d.i && !Array.isArray(l))
      if (next >= 0) { d.i = next; this._showLine() } else this._endDialogue()
      return
    }
    if (adv) {
      inp.consumeAll()
      if (d.chars < text.length) {
        d.chars = text.length
        this.dlgText.textContent = text
      } else if (this._advanceLine()) {
        this.audio.sfx('ui')
      } else {
        this._endDialogue()
      }
    }
  }

  _endDialogue() {
    const d = this.dlg
    this.dlg = null
    this.dlgEl.classList.remove('active', 'choosing')
    document.getElementById('dlgChoices').innerHTML = ''
    this.audio.sfx('select')
    d && d.onDone && d.onDone()
  }
}
