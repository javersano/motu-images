// Piano music for justinaversano.com: off until a visitor taps the piano,
// quiet, fades between pieces, picks up where it left off on the next page,
// and steps aside whenever one of Justin's films or sound pieces plays.
const BASE = new URL('./', import.meta.url).href
const WM = 'https://upload.wikimedia.org/wikipedia/commons/'
const VOLUME = 0.35
const FADE = 2.5 // seconds
const KEY = 'ja-music'

const SETS = {
  piano: [
    { src: WM + '2/2a/Gymnopedie_No._1_%28ISRC_USUAN1100787%29.mp3', title: 'Gymnopédie No. 1', composer: 'Erik Satie', by: 'Kevin MacLeod', license: 'CC BY 3.0' },
    { src: WM + 'transcoded/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg.mp3', title: 'Clair de lune', composer: 'Claude Debussy', by: 'Laurens Goedhart', license: 'public domain' },
    { src: WM + 'transcoded/c/c2/Chopin_-_Nocturne_Op._posth._72_no._1.ogg/Chopin_-_Nocturne_Op._posth._72_no._1.ogg.mp3', title: 'Nocturne in E minor, Op. 72 No. 1', composer: 'Frédéric Chopin', by: 'Musopen', license: 'public domain' },
    { src: WM + "transcoded/4/48/Ludwig_van_Beethoven_-_sonata_no._14_in_c_sharp_minor_%27moonlight%27%2C_op._27_no._2_-_i._adagio_sostenuto.ogg/Ludwig_van_Beethoven_-_sonata_no._14_in_c_sharp_minor_%27moonlight%27%2C_op._27_no._2_-_i._adagio_sostenuto.ogg.mp3", title: 'Moonlight Sonata, I. Adagio sostenuto', composer: 'Ludwig van Beethoven', by: 'Paul Pitman for Musopen', license: 'public domain' },
    { src: WM + 'transcoded/5/56/Chopin_-_Nocturne_Op._15_no._1_in_F_major.ogg/Chopin_-_Nocturne_Op._15_no._1_in_F_major.ogg.mp3', title: 'Nocturne in F major, Op. 15 No. 1', composer: 'Frédéric Chopin', by: 'Musopen', license: 'public domain' },
    { src: WM + 'transcoded/3/31/Schubert%27s_Impromptu_no._3_in_G-flat_major%2C_D.899_-_Chiara_Bertoglio.ogg/Schubert%27s_Impromptu_no._3_in_G-flat_major%2C_D.899_-_Chiara_Bertoglio.ogg.mp3', title: 'Impromptu in G-flat major, D. 899 No. 3', composer: 'Franz Schubert', by: 'Chiara Bertoglio', license: 'CC BY 3.0' },
    { src: WM + 'transcoded/1/1a/Frederic_Chopin_-_nocturne_no._1_in_b_major%2C_op._62.oga/Frederic_Chopin_-_nocturne_no._1_in_b_major%2C_op._62.oga.mp3', title: 'Nocturne in B major, Op. 62 No. 1', composer: 'Frédéric Chopin', by: 'Olga Gurevich for Musopen', license: 'public domain' },
  ],
  '8-bit': [
    { src: BASE + 'art/music/bach-prelude-c-8bit.mp3', title: 'Prelude in C major, BWV 846', composer: 'Johann Sebastian Bach', by: '8-bit version made for this site' },
    { src: BASE + 'art/music/chopin-mazurka-6-2-8bit.mp3', title: 'Mazurka in C-sharp minor, Op. 6 No. 2', composer: 'Frédéric Chopin', by: '8-bit version made for this site' },
    { src: BASE + 'art/music/joplin-maple-leaf-8bit.mp3', title: 'Maple Leaf Rag', composer: 'Scott Joplin', by: '8-bit version made for this site' },
  ],
}

const PIANO_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
  <rect x="3" y="5" width="18" height="14" rx="2" fill="#fff" stroke="#2b3133" stroke-width="1.6"/>
  <path d="M9 5v14M15 5v14" stroke="#2b3133" stroke-width="1.2"/>
  <rect x="7.2" y="5" width="3.4" height="8" fill="#2b3133"/><rect x="13.4" y="5" width="3.4" height="8" fill="#2b3133"/></svg>`

const CSS = `
:host { all: initial; display: block; }
* { box-sizing: border-box; }
.btn { position: relative; display: block; border: 0; padding: 0; margin: 0;
  background: none; cursor: pointer; font: inherit; }
.ring { width: 30px; height: 30px; border-radius: 50%; flex: none; display: grid; place-items: center;
  box-shadow: inset 0 0 0 2px var(--ring, #111); transition: background .2s; }
.btn:hover .ring { background: rgba(255, 255, 255, .35); }
.btn[aria-pressed="true"] .ring { background: rgba(255, 255, 255, .7); }
.btn.waiting .ring { box-shadow: none; outline: 2px dashed var(--ring, #111); outline-offset: -2px; }
.btn:focus-visible { outline: 2px solid #2b3133; outline-offset: 4px; }
.name { position: fixed; left: 0; top: 0; transform: translateX(-50%); z-index: 2;
  font-family: var(--nav-font, inherit); font-size: var(--nav-size, 15px); line-height: 1; color: var(--nav-color, #111);
  white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .15s; }
.btn:hover .name, .btn:focus-visible .name { opacity: 1; }
.card { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 2147483000; width: auto;
  background: #fff; color: #2b3133; border-radius: 12px; padding: 12px 14px;
  box-shadow: 0 12px 36px rgba(20, 40, 42, .24); font: 14px/1.4 proxima-nova, "Helvetica Neue", Arial, sans-serif;
  opacity: 0; transform: translateY(6px); pointer-events: none; transition: opacity .25s, transform .25s; }
.card.show { opacity: 1; transform: none; pointer-events: auto; }
.title { font: 400 20px/1.15 "Aversano Hand", Caveat, cursive; margin: 0 0 2px; }
.credit { margin: 0 0 10px; color: #5b6466; font-size: 12.5px; }
.row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.row button { font: inherit; font-size: 13px; color: #2b3133; background: #fff; cursor: pointer;
  border: 1px solid #2b3133; border-radius: 999px; padding: 4px 11px; }
.row button[aria-pressed="true"] { background: #2b3133; color: #fff; }
.row .next { margin-left: auto; border-color: transparent; text-decoration: underline; text-underline-offset: 3px; padding: 4px 2px; }
@media (prefers-reduced-motion: reduce) { .card, .ring { transition: none; } }
`

// Same ring as the social circles at the foot of the page (see widget.js).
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

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
}

class Music {
  constructor() {
    const saved = load()
    this.mode = SETS[saved.mode] ? saved.mode : 'piano'
    this.index = Number.isInteger(saved.index) ? saved.index % SETS[this.mode].length : 0
    this.on = false
    this.audio = new Audio()
    // the piano dips while paper Justin is talking
    addEventListener('ja-voice', (e) => { if (!this.audio.paused) this.fadeTo(e.detail ? VOLUME * 0.18 : VOLUME) })
    this.audio.preload = 'none'
    this.audio.volume = 0

    this.host = document.createElement('div')
    this.host.setAttribute('data-ja-music', '')
    const root = this.host.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${CSS}</style>
      <button class="btn" aria-pressed="false"><span class="ring">${PIANO_ICON}</span><span class="name">Play Music</span></button>
      <div class="card" role="status">
        <p class="title"></p><p class="credit"></p>
        <div class="row">
          <button data-mode="piano">Piano</button><button data-mode="8-bit">8-bit</button>
          <button class="next">Next piece</button>
        </div>
      </div>`
    this.$ = (s) => root.querySelector(s)
    mountRow(this.host, false)
    followRing(this.host)

    this.$('.btn').addEventListener('click', () => (this.on ? this.stop() : this.start()))
    this.$('.btn').addEventListener('mouseenter', () => this.on && this.showCard())
    this.$('.btn').addEventListener('mouseleave', () => this.pinned || this.hideCardSoon(1500))
    this.$('.card').addEventListener('mouseenter', () => this.showCard())
    this.$('.card').addEventListener('mouseleave', () => this.pinned || this.hideCardSoon(1500))
    // The song's card stays until the visitor clicks anywhere else; the music plays on.
    document.addEventListener('pointerdown', (e) => {
      if (!e.composedPath().includes(this.host)) { this.pinned = false; this.hideCardSoon(0) }
    }, true)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.pinned = false; this.hideCardSoon(0) }
    })
    root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => this.setMode(b.dataset.mode)))
    this.$('.next').addEventListener('click', () => this.next())
    this.audio.addEventListener('ended', () => this.next(false))
    this.audio.addEventListener('timeupdate', () => this.fadeOutNearEnd())
    this.failures = 0
    this.audio.addEventListener('error', () => {
      if (!this.on || ++this.failures >= SETS[this.mode].length) return
      setTimeout(() => this.next(), 800)
    })
    this.audio.addEventListener('playing', () => { this.failures = 0 })

    // Step aside for Justin's own films and sound pieces.
    document.addEventListener('play', (e) => {
      if (e.target !== this.audio && /^(VIDEO|AUDIO)$/.test(e.target.tagName) && this.on) this.stop()
    }, true)
    window.addEventListener('blur', () => {
      setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && this.on) this.stop() }, 0)
    })
    // Saved as it plays, not only on leaving: the next page can open before
    // a last-moment save reaches it.
    this.lastSave = 0
    this.audio.addEventListener('timeupdate', () => {
      if (performance.now() - this.lastSave > 2000) this.remember()
    })
    window.addEventListener('pagehide', () => this.remember())
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && this.remember())
    this.markModes()

    // Pick up where the visitor left off on the last page.
    if (saved.on) this.start(saved.time || 0, true)
  }

  get track() { return SETS[this.mode][this.index] }

  remember() {
    this.lastSave = performance.now()
    save({ on: this.on, mode: this.mode, index: this.index, time: this.audio.currentTime || 0 })
  }

  async start(at = 0, resuming = false, announce = !resuming) {
    const t = this.track
    if (this.audio.src !== t.src) { this.audio.src = t.src; this.audio.load() }
    try {
      if (at) this.audio.currentTime = at
    } catch {}
    try {
      await this.audio.play()
    } catch {
      // The browser wants a tap first: show the piano waiting.
      if (resuming) this.$('.btn').classList.add('waiting')
      return
    }
    this.$('.btn').classList.remove('waiting')
    this.on = true
    this.$('.btn').setAttribute('aria-pressed', 'true')
    this.$('.name').textContent = 'Stop Music'
    this.fadeTo(VOLUME)
    this.describe()
    this.remember()
    if (announce) { this.pinned = true; this.showCard() }
  }

  stop() {
    this.on = false
    this.pinned = false
    this.$('.btn').setAttribute('aria-pressed', 'false')
    this.$('.name').textContent = 'Play Music'
    this.fadeTo(0, () => this.audio.pause())
    this.hideCardSoon(0)
    this.remember()
  }

  next(announce = true) {
    this.index = (this.index + 1) % SETS[this.mode].length
    this.audio.volume = 0
    this.describe()
    this.remember()
    if (this.on) this.start(0, false, announce)
  }

  setMode(mode) {
    if (mode === this.mode) return
    this.mode = mode
    this.index = 0
    this.markModes()
    this.audio.volume = 0
    this.describe()
    this.remember()
    this.start()
  }

  markModes() {
    this.host.shadowRoot.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === this.mode)))
  }

  describe() {
    const t = this.track
    this.$('.title').textContent = `${t.composer}, ${t.title}`
    this.$('.credit').textContent = t.license ? `Played by ${t.by} (${t.license})` : t.by
  }

  fadeTo(target, done) {
    cancelAnimationFrame(this.fading)
    const from = this.audio.volume
    const start = performance.now()
    const step = (now) => {
      const k = Math.min(1, (now - start) / (FADE * 1000))
      this.audio.volume = from + (target - from) * k
      if (k < 1) this.fading = requestAnimationFrame(step)
      else if (done) done()
    }
    this.fading = requestAnimationFrame(step)
  }

  fadeOutNearEnd() {
    const left = this.audio.duration - this.audio.currentTime
    if (this.on && left < FADE + 0.2 && !this.endingFade) {
      this.endingFade = true
      this.fadeTo(0)
    }
    if (left > FADE + 1) this.endingFade = false
  }

  showCard() {
    clearTimeout(this.hideTimer)
    placeBeside(this.$('.ring'), this.$('.card'), 300)
    this.$('.card').classList.add('show')
  }
  hideCardSoon(ms) { clearTimeout(this.hideTimer); this.hideTimer = setTimeout(() => this.$('.card').classList.remove('show'), ms) }
}

if (!document.querySelector('[data-ja-music]')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => new Music())
  else new Music()
}
/* the travelling maps on the project pages */if(/^\/(everydayisagift|moments-of-the-unknown|twinflames|smokeandmirrors)\/?$/i.test(location.pathname))import("https://images.justinaversano.com/map/travel.js").catch(()=>{});
/* paper Justin in the corner: ask him about the work */addEventListener("load",()=>setTimeout(()=>import("https://images.justinaversano.com/ask/ask.js").catch(()=>{}),900));if(document.readyState==="complete")setTimeout(()=>import("https://images.justinaversano.com/ask/ask.js").catch(()=>{}),900);
