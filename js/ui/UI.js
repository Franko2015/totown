import { CHAPTERS, PROLOGUE, SPEAKERS } from '../data/chapters.js'
import { DIFFICULTIES, getDifficulty } from '../data/difficulty.js'
import { UPGRADES } from '../data/upgrades.js'
import { BOSS_INFO } from '../entities/bosses/index.js'
import { THEMES } from '../systems/Arena.js'
import { PAD } from '../engine/Input.js'
import { drawPortrait } from './Portraits.js'
import { fmtNum } from '../engine/util.js'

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
      const el = e.target.closest('[data-act],[data-diff],[data-chapter],[data-up],[data-opt]')
      if (!el || el.disabled) return
      if (el.dataset.act) this._action(el.dataset.act, el)
      else if (el.dataset.diff) this._selectDiff(el.dataset.diff)
      else if (el.dataset.chapter !== undefined) this._startChapter(Number(el.dataset.chapter))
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
    this.dlgEl.addEventListener('click', () => { this._dlgClick = true })
  }

  refreshGlyphs() {
    const g = GLYPHS[this.input.device] || GLYPHS.kb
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
    const dir = inp.menuDir()
    if (dir) this.moveFocus(dir)
    if (inp.confirm()) {
      const el = document.activeElement
      if (el && this.curEl && this.curEl.contains(el) && el.tagName === 'BUTTON' && !el.disabled) el.click()
      else if (el && el.tagName === 'INPUT' && el.type === 'text') el.focus()
      inp.consumeAll()
      return
    }
    if (inp.back() || (this.current === 'scr-pause' && inp.padPressed(PAD.START))) {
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
        if (!this.save.data.progress.seenPrologue) { this.playPrologue(true); break }
        this.openStory()
        break
      case 'prologue': this.playPrologue(true); break
      case 'endless': this.openEndless(); break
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
      case 'startEndless': g.startEndless(this.diff); break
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
      case 'res-next': g.startStory(g.chapterIndex + 1, g.diffId); break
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
    if (this.current === 'scr-story') this._renderChapters()
    if (this.current === 'scr-endless') this._renderEndlessBest()
    const again = this.curEl && this.curEl.querySelector(`[data-diff="${id}"]`)
    if (again && active && active.dataset && active.dataset.diff) again.focus()
  }

  openStory() {
    this._renderDiffRows()
    this._renderChapters()
    this.show('scr-story')
  }

  _renderChapters() {
    const prog = this.save.data.progress
    const list = document.getElementById('chapterList')
    list.innerHTML = CHAPTERS.map((ch, i) => {
      const locked = i + 1 > prog.unlocked
      const rec = this.save.chapter(i)
      const ranks = DIFFICULTIES.filter((d) => rec[d.id]).map((d) => `<span class="rank-pill r-${rec[d.id].rank}">${esc(d.name.slice(0, 3))} ${rec[d.id].rank}</span>`).join('')
      const accent = THEMES[ch.theme].accent
      return `<button class="btn chapter" style="--ch:${accent}" data-chapter="${i}" ${locked ? 'disabled' : ''}>
        <span class="ch-num">Capítulo ${ch.num}</span>
        <span class="ch-title">${esc(ch.title)}</span>
        <span class="ch-desc">${locked ? 'Completa el capítulo anterior para desbloquearlo.' : esc(ch.desc)}</span>
        <span class="ch-boss">${locked ? '???' : 'Jefe: ' + esc(BOSS_INFO[ch.boss].name)}</span>
        <span class="ch-ranks">${ranks}</span>
      </button>`
    }).join('')
    const target = list.querySelector(`[data-chapter="${Math.min(prog.unlocked, CHAPTERS.length) - 1}"]`)
    if (target) target.setAttribute('data-autofocus', '')
  }

  _startChapter(i) {
    this.audio.sfx('select')
    this.game.startStory(i, this.diff)
  }

  openEndless() {
    this._renderDiffRows()
    this._renderEndlessBest()
    this.show('scr-endless')
  }

  _renderEndlessBest() {
    const best = this.save.data.records.filter((r) => r.diff === this.diff)[0]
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
    story.innerHTML = `<table class="rec-table"><tr><th>Capítulo</th><th>Mejor rango</th><th class="num">Puntos</th></tr>${CHAPTERS.map((ch, i) => {
      const rec = this.save.chapter(i)
      let best = null
      for (const d of DIFFICULTIES) if (rec[d.id] && (!best || rec[d.id].score > best.score)) best = { ...rec[d.id], d: d.name }
      return `<tr><td>${ch.num}. ${esc(ch.title)}</td><td>${best ? `<span class="rank-pill r-${best.rank}">${best.rank}</span> <small>${esc(best.d)}</small>` : '—'}</td><td class="num">${best ? fmtNum(best.score) : '—'}</td></tr>`
    }).join('')}</table>`
    const recs = this.save.data.records
    const endless = document.getElementById('recEndless')
    endless.innerHTML = recs.length
      ? `<table class="rec-table"><tr><th>#</th><th>Piloto</th><th>Dific.</th><th class="num">Oleada</th><th class="num">Puntos</th></tr>${recs.map((r, i) =>
        `<tr class="${i === 0 ? 'first' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(getDifficulty(r.diff).name)}</td><td class="num">${r.wave}</td><td class="num">${fmtNum(r.score)}</td></tr>`).join('')}</table>`
      : '<p class="empty">Todavía no hay marcas. ¡Juega Supervivencia!</p>'
    this.show('scr-records')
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
  openLevelUp({ title, sub, choices, player }, onPick) {
    document.getElementById('lvTitle').textContent = title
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
    let buttons = []
    if (r.type === 'victory') {
      kick.textContent = `Capítulo ${g.chapter.num} · ${getDifficulty(g.diffId).name}`
      title.textContent = r.last ? '¡TOTOWN ES LIBRE!' : 'CAPÍTULO COMPLETADO'
      title.className = 'result-title win'
      sub.textContent = r.last
        ? (r.unlockedNightmare ? 'Has terminado la historia. ¡Dificultad Pesadilla desbloqueada!' : 'Has vuelto a salvar Totown.')
        : `${g.chapter.title} liberado.${r.isBest ? ' ¡Nuevo récord!' : ''}`
      rank.textContent = r.rank
      rank.classList.add(`r-${r.rank}`)
      if (!r.last) buttons.push(['res-next', `Siguiente: ${CHAPTERS[g.chapterIndex + 1].title}`, true])
      buttons.push(['res-retry', 'Repetir capítulo'])
      buttons.push(['res-chapters', 'Elegir capítulo'])
      buttons.push(['res-menu', 'Menú principal'])
    } else if (r.type === 'defeat') {
      kick.textContent = `Capítulo ${g.chapter.num} · ${getDifficulty(g.diffId).name}`
      title.textContent = 'MISIÓN FALLIDA'
      title.className = 'result-title lose'
      sub.textContent = '«El Chispa aguanta, Tibocs. Vuelve a intentarlo.» — Nora'
      if (r.canCheckpoint) buttons.push(['res-checkpoint', 'Reintentar desde el jefe', true])
      buttons.push(['res-retry', 'Reiniciar capítulo', !r.canCheckpoint])
      buttons.push(['res-menu', 'Menú principal'])
    } else {
      kick.textContent = `Supervivencia · ${getDifficulty(g.diffId).name}`
      title.textContent = 'FIN DE LA PARTIDA'
      title.className = 'result-title lose'
      sub.textContent = r.position === 0 ? '¡Nuevo récord absoluto!' : r.position >= 0 ? `Entras en el top 10: puesto #${r.position + 1}` : 'No entras en el top 10 esta vez.'
      buttons.push(['res-retry', 'Jugar otra vez', true])
      buttons.push(['res-menu', 'Menú principal'])
    }
    stats.innerHTML = r.stats.map(([k, v, big]) => `<span class="k">${esc(k)}</span><span class="v ${big ? 'big' : ''}">${typeof v === 'number' ? fmtNum(v) : esc(v)}</span>`).join('')
    btns.innerHTML = buttons.map(([act, label, primary]) => `<button class="btn ${primary ? 'btn-primary' : ''}" data-act="${act}" ${primary ? 'data-autofocus' : ''}>${esc(label)}</button>`).join('')
    this.show('scr-result')
  }

  // ------------------------------------------------------------------
  // Diálogos
  // ------------------------------------------------------------------
  dialogue(lines, onDone, opts = {}) {
    this.dlg = { lines, i: 0, onDone, chars: 0, typeT: 0 }
    this.dlgEl.classList.add('active')
    this.dlgEl.classList.toggle('narr', !!opts.narr)
    this._dlgClick = false
    this.input.consumeAll()
    this._showLine()
  }

  _showLine() {
    const d = this.dlg
    const [sp, text] = d.lines[d.i]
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

  _updateDialogue(dt) {
    const d = this.dlg
    const inp = this.input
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
      this._endDialogue()
      return
    }
    if (adv) {
      inp.consumeAll()
      if (d.chars < text.length) {
        d.chars = text.length
        this.dlgText.textContent = text
      } else if (d.i < d.lines.length - 1) {
        d.i++
        this._showLine()
        this.audio.sfx('ui')
      } else {
        this._endDialogue()
      }
    }
  }

  _endDialogue() {
    const d = this.dlg
    this.dlg = null
    this.dlgEl.classList.remove('active')
    this.audio.sfx('select')
    d && d.onDone && d.onDone()
  }
}
