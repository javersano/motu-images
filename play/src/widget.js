// "Play Justin": a pop-up chess game on justinaversano.com.
// The AI plays Justin's own openings (from his chess.com games), then Maia-3
// at the lowest rating it knows. Everything runs in the visitor's browser.
// GPL-3.0-or-later (uses chessground and code adapted from Maia).
import { Chessground } from 'chessground'
import { Chess } from 'chess.js'
import BOOK from '../data/book.json'
import { encode, decode } from './maia.js'
import cgBase from 'chessground/assets/chessground.base.css'
import cgPieces from 'chessground/assets/chessground.cburnett.css'

const BASE = new URL('./', import.meta.url).href
const ELO = 600 // Maia-3's lowest rating, the nearest to Justin's
const MIN_PROB = 0.02 // moves Maia gives less than this are never played
const BOOK_PLIES = 20
const GAMES = 761

const ART = BASE + 'art/'
// The live set is 'chic': classic figures, slim polished marble, a classical
// horse-head knight. Others for reference: ?set=future (with a teal ring),
// ?set=stone (limestone and basalt), ?set=classic (plain marble), ?set=lens
// (iris king, lens-ring queen, film-canister rook).
const SET = { classic: 'pieces', lens: 'lens', future: 'future', stone: 'stone', chic: 'chic' }[new URL(import.meta.url).searchParams.get('set')] || 'chic'
const ROLES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king']
const MARBLE_PIECES = ROLES.flatMap((r) => ['white', 'black'].map((c) =>
  `.cg-wrap piece.${r}.${c} { background-image: url("${ART}${SET}/${c[0]}${r}.webp"); }`)).join('\n')

const CSS = () => `
:host { all: initial; display: block; }
* { box-sizing: border-box; }
.launch { position: relative; display: block; border: 0; padding: 0; margin: 0;
  background: none; cursor: pointer; font: inherit; }
.ring { width: 30px; height: 30px; border-radius: 50%; flex: none; display: grid; place-items: center;
  box-shadow: inset 0 0 0 2px var(--ring, #111); transition: background .2s; }
.launch:hover .ring, .launch[aria-expanded="true"] .ring { background: rgba(255, 255, 255, .35); }
.ring img { width: 20px; height: 20px; display: block; transform: scaleX(-1); }
.name { position: fixed; left: 0; top: 0; transform: translateX(-50%); z-index: 2;
  font-family: var(--nav-font, inherit); font-size: var(--nav-size, 15px); line-height: 1; color: var(--nav-color, #111);
  white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .15s; }
.launch:hover .name, .launch:focus-visible .name { opacity: 1; }
.launch:focus-visible, button:focus-visible { outline: 2px solid #2b3133; outline-offset: 3px; }
.panel { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 2147483000;
  width: auto; max-height: calc(100vh - 24px); overflow: auto;
  background: #fff; color: #2b3133; border-radius: 14px; padding: 16px 16px 14px;
  box-shadow: 0 18px 50px rgba(20, 40, 42, .28);
  font: 14px/1.45 proxima-nova, "Helvetica Neue", Arial, sans-serif; }
.panel[hidden] { display: none; }
h2 { font: 400 32px/1 "Aversano Hand", Caveat, cursive; margin: 0 28px 4px 0; }
.sub { margin: 0 0 12px; color: #5b6466; font-size: 13px; }
.close { position: absolute; top: 8px; right: 10px; width: 32px; height: 32px; border: 0;
  background: none; font-size: 24px; line-height: 1; color: #5b6466; cursor: pointer; }
.board { width: 100%; aspect-ratio: 1 / 1; position: relative; border-radius: 6px; overflow: hidden; }
.board .cg-wrap { width: 100%; height: 100%; }
cg-board { background: #f4f9f9 url("${ART}board.webp") 0 0 / 100% 100% no-repeat; }
cg-board square.last-move { background-color: rgba(255, 205, 90, .42); }
cg-board square.selected { background-color: rgba(43, 49, 51, .22); }
cg-board square.move-dest { background: radial-gradient(rgba(43, 49, 51, .32) 20%, transparent 22%); }
cg-board square.oc.move-dest { background: radial-gradient(transparent 0%, transparent 78%, rgba(43, 49, 51, .32) 80%); }
cg-board square.check { background: radial-gradient(ellipse at center, rgba(220, 60, 50, .8) 0%, rgba(220, 60, 50, 0) 75%); }
.status { font: 400 24px/1.15 "Aversano Hand", Caveat, cursive; min-height: 30px; margin: 12px 0 10px; }
.bar { height: 3px; background: #e6f2f2; border-radius: 2px; overflow: hidden; margin: -4px 0 10px; }
.bar[hidden] { display: none; }
.bar i { display: block; height: 100%; width: 0; background: #85ced1; transition: width .2s; }
.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.row .label { color: #5b6466; margin-right: 2px; }
.btn { font: inherit; font-size: 14px; color: #2b3133; background: #fff; cursor: pointer;
  border: 1px solid #2b3133; border-radius: 999px; padding: 6px 14px; }
.btn:hover { background: #2b3133; color: #fff; }
.btn.quiet { border-color: transparent; text-decoration: underline; text-underline-offset: 3px; padding: 6px 4px; margin-left: auto; }
.btn.quiet:hover { background: none; color: #2b3133; }
.fs { position: absolute; top: 8px; right: 46px; width: 32px; height: 32px; border: 0; padding: 7px;
  background: none; color: #5b6466; cursor: pointer; }
.fs svg { width: 18px; height: 18px; display: block; }
.fs .in, .panel.full .fs .out { display: none; }
.panel.full .fs .in { display: block; }
.close:hover, .fs:hover { color: #2b3133; }
/* Full screen: the board as large as the screen allows, the words beside it */
.panel.full { inset: 0; width: auto; height: 100%; max-height: none; border-radius: 0; box-shadow: none;
  padding: 32px; display: grid; column-gap: 44px; align-content: center; justify-content: center;
  --side: min(calc(100vh - 64px), calc(100vw - 64px - 44px - 290px));
  grid-template-columns: var(--side) 290px; grid-template-rows: 1fr auto auto 1fr;
  grid-template-areas: "board ." "board head" "board foot" "board ."; }
.panel.full .board { grid-area: board; width: var(--side); height: var(--side); }
.panel.full .head { grid-area: head; }
.panel.full .foot { grid-area: foot; }
.panel.full h2 { font-size: 44px; }
.panel.full .sub { font-size: 15px; }
.panel.full .close, .panel.full .fs { top: 14px; }
.panel.full .close { right: 16px; }
.panel.full .fs { right: 52px; }
@media (max-aspect-ratio: 5/4) {
  .panel.full { padding: 56px 16px 16px; column-gap: 0;
    --side: min(calc(100vw - 32px), calc(100vh - 290px));
    grid-template-columns: var(--side); grid-template-rows: auto auto auto;
    grid-template-areas: "head" "board" "foot"; }
}
@media (prefers-reduced-motion: reduce) { .ring, .bar i { transition: none; } }
`

// The corner buttons wear the same ring as the social circles at the foot of
// the page, in whatever colour the site's Day or Night mode gives them.
function followRing(host, onChange) {
  const apply = () => {
    // ring in the colour of the menu text: black on teal, light in Night mode
    const nav = document.querySelector('#headerWrapper nav a, #headerWrapper a')
    const navStyle = nav && getComputedStyle(nav)
    host.style.setProperty('--ring', navStyle ? navStyle.color : '#111')
    // the hover words wear the menu's own font, size and colour
    if (navStyle) {
      host.style.setProperty('--nav-color', navStyle.color)
      host.style.setProperty('--nav-font', navStyle.fontFamily)
      host.style.setProperty('--nav-size', Math.round(parseFloat(navStyle.fontSize) * 0.75) + 'px')
    }
    // label colour: white on the teal or a dark page, dark on a light one
    const bg = [document.body, document.documentElement].map((el) => getComputedStyle(el).backgroundColor)
      .find((c) => c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) || 'rgb(133, 206, 209)'
    const [r, g, b] = (bg.match(/\d+(\.\d+)?/g) || [133, 206, 209]).map(Number)
    const light = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.82
    host.style.setProperty('--tip', light ? '#2b3133' : '#fff')
    host.style.setProperty('--tip-shadow', light ? 'rgba(255, 255, 255, .4)' : 'rgba(0, 0, 0, .25)')
    const dark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.35
    if (onChange) onChange(dark)
  }
  apply()
  const watch = new MutationObserver(() => { apply(); setTimeout(apply, 450) })  // again once colour transitions settle
  for (const el of [document.documentElement, document.body]) watch.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
}

// Chess and music live in the left panel, in place of its small social icons
// (the circles at the foot of each page stay). Chess goes first, music below.
function mountRow(host, first) {
  let side = document.getElementById('ja-side')
  if (!side) {
    side = document.createElement('div')
    side.id = 'ja-side'
    side.style.cssText = 'display:flex;flex-direction:row;align-items:center;justify-content:center;gap:16px;width:max-content;max-width:100%;margin:0 auto;'
    const socials = document.querySelector('#headerWrapper .social-links, #header .social-links')
    if (socials) { socials.style.display = 'none'; socials.after(side) }
    else { side.style.cssText += 'position:fixed;left:20px;bottom:20px;z-index:2147483000;margin:0;'; document.body.appendChild(side) }
  }
  if (first) side.prepend(host)
  else side.append(host)
  // the hover word sits centred under the pair of icons, in the panel's bottom
  // margin, clear of the menu; in a window too short for that, just to their right
  const centre = () => {
    const name = host.shadowRoot && host.shadowRoot.querySelector('.name')
    if (!name) return
    const s = side.getBoundingClientRect(), h = name.offsetHeight || 16
    const fits = s.bottom + 5 + h <= innerHeight - 2
    name.style.transform = fits ? 'translateX(-50%)' : 'none'
    name.style.left = Math.round(fits ? s.left + s.width / 2 : s.right + 8) + 'px'
    name.style.top = Math.round(fits ? s.bottom + 5 : s.top + (s.height - h) / 2) + 'px'
  }
  host.addEventListener('pointerenter', centre)
  host.addEventListener('focusin', centre)
}

// Open a pop-up beside the left panel, level with its button; a bottom sheet on phones.
function placeBeside(anchor, popup, width) {
  const panel = document.getElementById('headerWrapper')
  const fixedPanel = panel && getComputedStyle(panel).position === 'fixed'
  if (innerWidth > 768 && fixedPanel) {
    const r = anchor.getBoundingClientRect()
    const left = panel.getBoundingClientRect().right + 16
    Object.assign(popup.style, { left: left + 'px', right: 'auto', width: Math.min(width, innerWidth - left - 16) + 'px' })
    const h = popup.offsetHeight
    popup.style.bottom = Math.max(12, Math.min(innerHeight - r.bottom, innerHeight - h - 12)) + 'px'
  } else {
    Object.assign(popup.style, { left: '12px', right: '12px', width: 'auto', bottom: '12px' })
  }
}

function pick(weighted) {
  const total = weighted.reduce((s, [, w]) => s + w, 0)
  let r = Math.random() * total
  for (const [item, w] of weighted) if ((r -= w) <= 0) return item
  return weighted[weighted.length - 1][0]
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ── Maia in a worker ────────────────────────────────────────────────────────
class Engine {
  constructor(onProgress) {
    this.onProgress = onProgress
    this.ready = null
    this.pending = new Map()
    this.nextId = 1
  }
  start() {
    if (this.ready) return this.ready
    // Workers must come from the page's own site, so start a tiny one that
    // loads the real worker from images.justinaversano.com.
    const src = `importScripts(${JSON.stringify(BASE + 'maia-worker.js')})`
    this.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })))
    this.ready = new Promise((resolve, reject) => {
      this.worker.onmessage = ({ data }) => {
        if (data.type === 'progress') this.onProgress(data.progress)
        else if (data.type === 'ready') { this.onProgress(1); resolve() }
        else if (data.type === 'result') { this.pending.get(data.id)?.resolve(new Float32Array(data.logits)); this.pending.delete(data.id) }
        else if (data.type === 'error') {
          if (data.id && this.pending.has(data.id)) { this.pending.get(data.id).reject(new Error(data.message)); this.pending.delete(data.id) }
          else reject(new Error(data.message))
        }
      }
    })
    this.worker.postMessage({ type: 'init', base: BASE })
    return this.ready
  }
  async policy(fen) {
    await this.start()
    const { tokens, legal, black } = encode(fen)
    const id = this.nextId++
    const logits = await new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.worker.postMessage({ type: 'infer', id, tokens: tokens.buffer, eloSelf: ELO, eloOppo: ELO }, [tokens.buffer])
    })
    return decode(logits, legal, black)
  }
}

// ── The game ────────────────────────────────────────────────────────────────
class PlayJustin {
  constructor() {
    this.host = document.createElement('div')
    this.host.setAttribute('data-play-justin', '')
    const root = this.host.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${cgBase}${cgPieces}${MARBLE_PIECES}${CSS()}</style>
      <button class="launch" aria-expanded="false">
        <span class="ring"><img alt="" src="${ART}${SET}/bknight.webp"></span><span class="name">Play Chess</span>
      </button>
      <section class="panel" role="dialog" aria-label="Play chess against Justin" hidden>
        <button class="close" aria-label="Close">×</button>
        <button class="fs" aria-label="Full screen" title="Full screen">
          <svg class="out" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 6.5V2h4.5M11.5 2H16v4.5M16 11.5V16h-4.5M6.5 16H2v-4.5"/></svg>
          <svg class="in" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6.5 2v4.5H2M16 6.5h-4.5V2M11.5 16v-4.5H16M2 11.5h4.5V16"/></svg>
        </button>
        <div class="head">
          <h2>Play Chess</h2>
          <p class="sub">It opens the way I do, learned from my ${GAMES} games on chess.com, then plays like someone at my level.</p>
        </div>
        <div class="board"></div>
        <div class="foot">
          <p class="status" aria-live="polite"></p>
          <div class="bar" hidden><i></i></div>
          <div class="row">
            <span class="label">New game as</span>
            <button class="btn" data-side="white">White</button>
            <button class="btn" data-side="black">Black</button>
            <button class="btn quiet" data-copy>Copy moves</button>
          </div>
        </div>
      </section>`
    this.$ = (s) => root.querySelector(s)
    mountRow(this.host, true)
    // a white knight on a dark page, a black one on teal or white
    followRing(this.host, (dark) => { this.$('.ring img').src = `${ART}${SET}/${dark ? 'w' : 'b'}knight.webp` })
    addEventListener('resize', () => {
      if (this.$('.panel').hidden) return
      if (this.full) this.cg && requestAnimationFrame(() => this.cg.redrawAll())
      else placeBeside(this.$('.ring'), this.$('.panel'), 380)
    })
    // leaving the browser's full screen (Esc, or its own button) leaves ours too
    for (const ev of ['fullscreenchange', 'webkitfullscreenchange'])
      document.addEventListener(ev, () => { if (this.full && !(document.fullscreenElement || document.webkitFullscreenElement)) this.fullScreen(false) })

    this.engine = new Engine((p) => this.progress(p))
    this.chess = new Chess()
    this.human = 'white'
    this.busy = false
    this.game = 0

    this.$('.launch').addEventListener('click', () => this.toggle())
    this.$('.close').addEventListener('click', () => this.toggle(false))
    this.$('.fs').addEventListener('click', () => this.fullScreen(!this.full))
    root.querySelectorAll('[data-side]').forEach((b) => b.addEventListener('click', () => this.newGame(b.dataset.side)))
    this.$('[data-copy]').addEventListener('click', () => this.copy())
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.full ? this.fullScreen(false) : this.toggle(false) })
  }

  // The whole screen where the browser allows it (computers, iPad); otherwise
  // the whole window (iPhone).
  fullScreen(on) {
    const panel = this.$('.panel')
    this.full = on
    panel.classList.toggle('full', on)
    this.$('.fs').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen')
    this.$('.fs').title = on ? 'Exit full screen' : 'Full screen'
    document.documentElement.style.overflow = on ? 'hidden' : ''
    const inFs = document.fullscreenElement || document.webkitFullscreenElement
    if (on) {
      for (const k of ['left', 'right', 'top', 'bottom', 'width']) panel.style[k] = ''
      const req = panel.requestFullscreen || panel.webkitRequestFullscreen
      if (req && !inFs) { try { const p = req.call(panel); if (p && p.catch) p.catch(() => {}) } catch {} }
    } else {
      if (inFs) (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      if (!panel.hidden) placeBeside(this.$('.ring'), panel, 380)
    }
    const redraw = () => this.cg && this.cg.redrawAll()
    requestAnimationFrame(redraw); setTimeout(redraw, 250)
  }

  toggle(open = this.$('.panel').hidden) {
    if (!open && this.full) this.fullScreen(false)
    this.$('.panel').hidden = !open
    this.$('.launch').setAttribute('aria-expanded', String(open))
    if (!open) { this.$('.launch').focus(); return }
    if (!this.cg) {
      this.cg = Chessground(this.$('.board'), {
        coordinates: false,
        animation: { duration: 220 },
        highlight: { lastMove: true, check: true },
        premovable: { enabled: false },
        movable: { free: false, showDests: true, events: { after: (o, d) => this.humanMove(o, d) } },
      })
      this.newGame('white')
      this.engine.start().catch(() => this.say('Sorry, the game didn’t load. Try again later.'))
    }
    placeBeside(this.$('.ring'), this.$('.panel'), 380)
    requestAnimationFrame(() => this.cg.redrawAll())
    this.$('.close').focus()
  }

  dests() {
    const d = new Map()
    for (const m of this.chess.moves({ verbose: true })) d.set(m.from, [...(d.get(m.from) || []), m.to])
    return d
  }

  sync(lastMove) {
    const turn = this.chess.turn() === 'w' ? 'white' : 'black'
    this.cg.set({
      fen: this.chess.fen(),
      turnColor: turn,
      lastMove,
      check: this.chess.inCheck() ? turn : false,
      movable: { color: turn === this.human && !this.chess.isGameOver() ? this.human : undefined, dests: this.dests() },
    })
  }

  newGame(side) {
    this.game++
    this.human = side
    this.chess = new Chess()
    this.cg.set({ orientation: side })
    this.sync(undefined)
    if (side === 'black') this.aiMove()
    else this.say('Your move.')
  }

  humanMove(from, to) {
    try { this.chess.move({ from, to, promotion: 'q' }) } catch { this.sync(); return }
    this.sync([from, to])
    if (!this.finished()) this.aiMove()
  }

  async aiMove() {
    const game = this.game
    this.say('Thinking…')
    const started = performance.now()
    let move = this.fromBook()
    if (!move) {
      if (!this.engineReady) this.say('Warming up…')
      try {
        const probs = await this.engine.policy(this.chess.fen())
        if (game !== this.game) return
        const choices = Object.entries(probs).filter(([, p]) => p >= MIN_PROB)
        const uci = pick(choices.length ? choices : Object.entries(probs))
        move = { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
      } catch {
        if (game === this.game) this.say('Sorry, the game didn’t load. Try again later.')
        return
      }
    }
    // A person takes a moment; so does this.
    await sleep(Math.max(0, 600 + Math.random() * 1200 - (performance.now() - started)))
    if (game !== this.game) return
    const done = this.chess.move(move)
    this.sync([done.from, done.to])
    if (!this.finished()) this.say('Your move.')
  }

  // Justin's own move in this position, as often as he played it.
  fromBook() {
    const history = this.chess.history()
    if (history.length >= BOOK_PLIES) return null
    const entry = BOOK[history.join(' ')]
    if (!entry) return null
    const legal = new Set(this.chess.moves())
    const options = entry.filter(([san]) => legal.has(san))
    return options.length ? pick(options) : null
  }

  finished() {
    const c = this.chess
    if (!c.isGameOver()) return false
    const humanToMove = (c.turn() === 'w') === (this.human === 'white')
    if (c.isCheckmate()) this.say(humanToMove ? 'Checkmate. Better luck next time.' : 'Checkmate. You beat me. Good game.')
    else if (c.isStalemate()) this.say('Stalemate. I do that a lot.')
    else this.say('A draw.')
    // Justin's own voice: "Good game" when the visitor wins or draws,
    // "Better luck next time" when he wins.
    this.speak(c.isCheckmate() && humanToMove ? 'better-luck-next-time' : 'good-game')
    return true
  }

  speak(line) {
    try {
      const voice = new Audio(`${ART}voice/${line}.mp3`)
      voice.volume = 0.9
      voice.play().catch(() => {})
    } catch {}
  }

  progress(p) {
    if (p >= 1) this.engineReady = true
    const bar = this.$('.bar')
    bar.hidden = p >= 1
    this.$('.bar i').style.width = Math.round(p * 100) + '%'
  }

  say(text) { this.$('.status').textContent = text }

  async copy() {
    const c = this.chess
    c.setHeader('White', this.human === 'white' ? 'You' : 'Justin (AI)')
    c.setHeader('Black', this.human === 'black' ? 'You' : 'Justin (AI)')
    c.setHeader('Site', 'justinaversano.com')
    try { await navigator.clipboard.writeText(c.pgn()); this.say('Moves copied.') } catch { this.say('Couldn’t copy the moves.') }
  }
}

if (!document.querySelector('[data-play-justin]')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => new PlayJustin())
  else new PlayJustin()
}
