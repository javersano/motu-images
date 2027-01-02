// Ask Justin: paper Justin stands in the corner of justinaversano.com and answers visitors, as an AI version of him.
// The thinking happens in an ElevenLabs agent ("Ask Justin") that only talks to this site and has a daily limit.
// What he can't answer is saved there, and Justin answers it later in his private form.
import ME from './me.js'
// He lives in Justin's own ElevenLabs account (justin@), where Justin's voice is. If that account runs out for the day, the first one, typed only, steps in.
const AGENT = 'agent_1401mawt554cf638s2jne5c8h8d9', SPARE = 'agent_1801mavxyctzf53s26dv39n7k5gc'
const VOICE = true
const AT = new URL('./', import.meta.url).href, SITE = 'https://www.justinaversano.com', KEY = 'ja-ask', MOST = 30
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth < 700
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {} } catch { return {} } }
const saved = load(), store = (o) => { Object.assign(saved, o); try { sessionStorage.setItem(KEY, JSON.stringify(saved)) } catch {} }
const LOG = Array.isArray(saved.log) ? saved.log : []

/* ---------- what he may look up, right here in the page ---------- */
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const STOP = new Set('the a an of in on at to and or is was were are you your my me i it for with what who where when how did do does about that this from by be have has had as'.split(' '))
function best(list, q, text, n) {
  const W = norm(q).split(' ').filter((w) => w.length > 1 && !STOP.has(w)); if (!W.length) return []
  const T = list.map(text), df = W.map((w) => T.reduce((k, t) => k + t.includes(w), 0))
  return list.map((r, i) => [W.reduce((s, w, j) => s + (T[i].includes(w) ? Math.log(1 + list.length / (1 + df[j])) * (new RegExp('\\b' + w + '\\b').test(T[i]) ? 1.6 : 1) : 0), 0), r]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1])
}
const files = {}, file = (n) => files[n] || (files[n] = fetch(AT + n).then((r) => { if (!r.ok) throw new Error(r.status); return r.json() }).catch((e) => { delete files[n]; throw e }))
const TOOLS = {
  async look_up_portraits({ series, words }) {
    const K = await file('people.json')
    const L = /twin/i.test(series) ? best(K.twins, words, (r) => norm('no ' + r.join(' ')), 6).map((r) => ({ number: r[0], twins: r[1], place: r[2], date: r[3], kind: r[4] }))
      : best(K.smoke, words, (r) => norm(r.join(' ')), 6).map((r) => ({ card: r[0], sitter: r[1], crystal: r[2], place: r[3], shoot: r[4] + ' of 78' }))
    return L.length ? L : 'Nothing found in this series for those words.'
  },
  async read_moments_diary({ words }) { const L = best(await file('diary.json'), words, (r) => norm(r.join(' ')), 3).map((r) => ({ date: r[0], title: r[1], place: r[2], diary: r[3].slice(0, 1100) })); return L.length ? L : 'No diary entry found for those words.' },
  async leave_for_justin() { return "Saved for the real Justin. Now tell the visitor, in your own voice, that you're not sure about that one and you've left it for him." },
}

/* ---------- the line to him ---------- */
let ws = null, ready = null, turn = null, mood = 'idle', idleT = 0, born = 0, spare = false, sound = VOICE && saved.sound !== false
function hang() { clearTimeout(idleT); const w = ws; ws = ready = null; if (w && w.readyState < 2) w.close() }
function dial() {
  if (ready) return ready
  born = Date.now(); const w = ws = new WebSocket('wss://api.elevenlabs.io/v1/convai/conversation?agent_id=' + (spare ? SPARE : AGENT))
  return ready = new Promise((ok, no) => {
    const late = setTimeout(() => { no(new Error('late')); w.close() }, 12000)
    w.onopen = () => w.send(JSON.stringify({ type: 'conversation_initiation_client_data', conversation_config_override: { conversation: { text_only: !sound } } }))
    w.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data) } catch { return }
      if (d.type === 'conversation_initiation_metadata') {
        clearTimeout(late); player.rate = +(/\d+$/.exec(d.conversation_initiation_metadata_event?.agent_output_audio_format || '')?.[0] || 16000)
        const past = LOG.slice(0, -1).slice(-10).map((m) => (m.me ? 'You: ' : 'Visitor: ') + m.t).join('\n').slice(-3500)
        w.send(JSON.stringify({ type: 'contextual_update', text: 'The visitor is on the page ' + location.pathname + '.' + (past ? ' Earlier in this same chat:\n' + past : '') })); ok(w); return
      }
      if (d.type === 'ping') { w.send(JSON.stringify({ type: 'pong', event_id: d.ping_event.event_id })); return }
      if (d.type === 'audio') { if (sound && ws === w) player.add(d.audio_event.audio_base_64); return }
      if (d.type === 'client_tool_call') { tool(w, d.client_tool_call); return }
      if (d.type === 'guardrail_triggered' && turn) { turn.blocked = true; return }
      if (!turn) return
      if (d.type === 'agent_chat_response_part') { const p = d.text_response_part; if (p.type === 'start') turn.part = ''; else if (p.type === 'delta') { turn.part += p.text; turn.show(join(turn.said, turn.part)) } }
      else if (d.type === 'agent_response') { turn.part = ''; turn.said = join(turn.said, d.agent_response_event.agent_response); turn.show(turn.said); turn.settle() }
      else if (d.type === 'agent_response_correction') { turn.said = d.agent_response_correction_event?.corrected_agent_response || turn.said; turn.show(turn.said) }
      else if (d.type === 'agent_response_complete') turn.settle(150)
    }
    w.onclose = (e) => { clearTimeout(late); if (ws === w) ws = ready = null; no(Object.assign(new Error('closed'), { code: e.code, why: e.reason })); if (turn) turn.lost(e) }
  })
}
const join = (a, b) => a && b ? a.trimEnd() + '\n\n' + b.trimStart() : a || b
async function tool(w, c) {
  let out, bad = false
  if (turn) turn.busy(1)
  try { out = await (TOOLS[c.tool_name] || (async () => 'No such tool.'))(c.parameters || {}) } catch { out = "Couldn't look that up just now."; bad = true }
  if (turn) turn.busy(-1)
  if (w.readyState === 1) w.send(JSON.stringify({ type: 'client_tool_result', tool_call_id: c.tool_call_id, result: typeof out === 'string' ? out : JSON.stringify(out), is_error: bad }))
}
// one question, one answer: it is over when he has spoken and nothing more is on its way
function answer(q, show) {
  return new Promise((done, fail) => {
    let quiet = 0, tools = 0, over = false
    const cap = setTimeout(() => end(turn && turn.said ? null : new Error('late')), 45000)
    const end = (err) => { if (over) return; over = true; clearTimeout(cap); clearTimeout(quiet); const t = turn; turn = null; err ? fail(err) : done(t.said || t.part) }
    turn = { said: '', part: '', show,
      settle(ms = 2600) { clearTimeout(quiet); if (!tools) quiet = setTimeout(() => { if (this.said) end() }, ms) },
      busy(n) { tools += n; clearTimeout(quiet); if (!tools) quiet = setTimeout(() => { if (this.said) end() }, 9000) },
      lost(e) { end(this.said ? null : this.blocked ? new Error('blocked') : Object.assign(new Error('closed'), { code: e.code, why: e.reason })) } }
    dial().then((w) => w.send(JSON.stringify({ type: 'user_message', text: q }))).catch(end)
  })
}

/* ---------- his voice ---------- */
const player = { rate: 16000, at: 0, ctx: null, live: new Set(),
  wake() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume() },
  add(b64) { if (!this.ctx) return; const s = atob(b64), n = s.length >> 1, f = new Float32Array(n); for (let i = 0; i < n; i++) { let v = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; if (v > 32767) v -= 65536; f[i] = v / 32768 }
    const b = this.ctx.createBuffer(1, n, this.rate), src = this.ctx.createBufferSource(); b.copyToChannel(f, 0); src.buffer = b; src.connect(this.ctx.destination); this.at = Math.max(this.at, this.ctx.currentTime + 0.06); src.start(this.at); this.at += b.duration; if (!this.live.size) this.tell(true); this.live.add(src); src.onended = () => { this.live.delete(src); if (!this.live.size) { this.tell(false); if (!turn) sleepSoon() } } },
  tell(on) { dispatchEvent(new CustomEvent('ja-voice', { detail: on })) }, // the piano on the page dips while he talks
  hush() { for (const s of this.live) { try { s.stop() } catch {} } if (this.live.size) this.tell(false); this.live.clear(); this.at = 0 }, get on() { return this.live.size > 0 } }
const sleepSoon = () => { clearTimeout(idleT); idleT = setTimeout(hang, sound ? 15000 : 90000) } // no line stays open while nobody talks
// a locked phone or another tab can freeze that timer, so hang up right then. ElevenLabs itself cuts any line at 5 minutes
addEventListener('visibilitychange', () => { if (document.hidden && !turn && !player.on) hang() }); addEventListener('pagehide', hang)
const fresh = () => { if (ws && !turn && Date.now() - born > 235000) hang() } // an old line is swapped between questions, never mid-answer

/* ---------- the corner ---------- */
const CSS = `:host{all:initial;position:fixed;right:0;bottom:0;z-index:2147480000;color-scheme:light;--ink:#111;--paper:#fffdf6;--sea:#85ced1;--deep:#1f6f78;--rule:#b9d3e6}
*{box-sizing:border-box}[hidden]{display:none!important}button,input{font:inherit;color:inherit;letter-spacing:inherit;border-radius:0;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;cursor:inherit}
.all{font:20px/1.36 var(--font);color:var(--ink);cursor:var(--cur,auto)}:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
#him{position:fixed;right:10px;bottom:0;width:128px;height:150px;border:0;background:none;padding:0;margin:0;transition:transform .45s cubic-bezier(.2,1.3,.4,1)}#him canvas{display:block;width:100%;height:100%;pointer-events:none}#him:hover{transform:translateY(-5px)}#him:focus-visible{outline-offset:-4px}
#hey{position:fixed;right:122px;bottom:98px;max-width:210px;border:0;margin:0;text-align:left;line-height:1.18;background:var(--paper);padding:9px 16px 10px;font-size:19px;filter:drop-shadow(0 4px 8px #0003);clip-path:polygon(0 6%,49% 0,100% 4%,99% 72%,101% 100%,88% 95%,1% 97%);animation:in .5s cubic-bezier(.2,1.3,.4,1) both}@keyframes in{from{transform:translateY(14px) rotate(3deg);opacity:0}}
#talk{position:fixed;right:122px;bottom:22px;width:min(420px,calc(100vw - 150px));height:min(590px,calc(100vh - 60px));display:flex;flex-direction:column;background:var(--paper);filter:drop-shadow(0 12px 26px #0004);clip-path:polygon(.6% .4%,50% 0,99.4% .5%,100% 50%,99.2% 99.6%,48% 100%,.4% 99.4%,0 47%);animation:in .35s ease-out both}
.bar{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:0 12px;padding:15px 20px 8px}.bar b{font-size:22px;line-height:1.1;font-weight:700}.bar small{display:block;font-size:15px;line-height:1.25;font-weight:400;opacity:.78;flex:0 0 100%;max-width:100%}.bar div{display:flex;gap:11px;font-size:17px}
.plain{border:0;background:none;padding:0 2px 6px;min-height:36px;text-decoration:underline;text-underline-offset:4px;white-space:nowrap}
#log{flex:1;overflow:auto;scrollbar-width:thin;scrollbar-color:#0003 transparent;overscroll-behavior:contain;padding:6px 20px 12px;display:flex;flex-direction:column;gap:13px}.me,.you{max-width:90%;overflow-wrap:anywhere;white-space:pre-wrap}.me{align-self:flex-start}.you{align-self:flex-end;background:var(--sea);padding:7px 14px 8px;clip-path:polygon(0 5%,100% 0,98.6% 100%,1.4% 95%)}.me a{color:var(--deep);text-underline-offset:3px;cursor:inherit}
#chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 20px 12px}#chips button{border:2px solid var(--ink);background:none;padding:4px 12px 5px;font-size:18px;min-height:40px;text-align:left;line-height:1.15}#chips button:hover{background:var(--ink);color:#fff}
#ask{display:flex;gap:10px;margin:0;padding:10px 16px calc(15px + env(safe-area-inset-bottom));border-top:2px solid var(--rule)}#ask input{flex:1;min-width:0;border:0;background:none;height:44px;padding:0 6px;font-size:20px}#ask input:focus-visible{outline-width:2px;outline-offset:0}#ask input::placeholder{color:#555;opacity:1}#send{border:2px solid var(--ink);background:var(--ink);color:#fff;padding:4px 18px;min-height:44px}#send:disabled{opacity:.45}
@media (max-width:1080px){#him{width:106px;height:124px;right:4px}#hey{right:98px;bottom:80px}#talk{right:104px;width:min(420px,calc(100vw - 124px))}}@media (max-width:699px){#him{width:84px;height:98px;right:2px;transform:translateY(38px)}#him.up,.on #him{transform:none}#him:hover{transform:translateY(38px)}#him.up:hover{transform:none}#hey{right:78px;bottom:52px;font-size:18px;max-width:170px;padding:8px 13px 9px}
.bar{padding:14px 16px 6px;column-gap:8px}.bar b{font-size:21px}.bar div{gap:10px;font-size:15.5px}#talk{left:0;right:0;bottom:var(--kb,0px);width:100%;height:min(74vh,600px,calc(var(--vh,100vh) - 96px));clip-path:polygon(0 .7%,30% 0,64% .6%,100% .1%,100% 100%,0 100%)}.on #him{bottom:calc(min(74vh,600px,calc(var(--vh,100vh) - 96px)) + var(--kb,0px) - 5px)}}
@media (prefers-reduced-motion:reduce){#him{transition:none}#hey,#talk{animation:none}}`
const PAGES = { collect: '/available-artwork', contact: '/contact', press: '/press', book: '/shop/tarot', nft: '/nft', 'twin flames': '/twinflames', 'smoke and mirrors': '/smokeandmirrors', atlas: '/atlas', 'every day is a gift': '/everydayisagift', cognition: '/cognition', 'moments of the unknown': '/moments-of-the-unknown' }
const LINK = /((?:Collect|Contact|Press|Book|NFT|Twin Flames|Smoke and Mirrors|Atlas|Every Day is a Gift|Cognition|Moments of the Unknown) page)/gi
const FIRST = { '/twinflames': 'What is Twin Flames about?', '/smokeandmirrors': 'Who is The Fool in your tarot?', '/atlas': 'How did you make Atlas?', '/everydayisagift': 'What is Every Day is a Gift about?', '/cognition': 'Why did you make Cognition?', '/moments-of-the-unknown': 'Tell me a story from the year' }

function begin() {
  const host = el('div'), root = host.attachShadow({ mode: 'open' }); host.setAttribute('data-ja-ask', '')
  root.innerHTML = `<style>${CSS}</style><div class="all"><section id="talk" hidden aria-label="Talk with the AI version of Justin"><div class="bar"><b>Justin, sort of</b><div><button class="plain" type="button" id="snd" hidden></button><button class="plain" type="button" id="bye">Close</button></div><small>An AI version of me, voice included. Chats are saved so the real me can answer what I can’t.</small></div><div id="log" aria-live="polite"></div><div id="chips"></div><form id="ask"><input id="q" maxlength="500" autocomplete="off" enterkeyhint="send" placeholder="Ask about the work" aria-label="Your question"><button id="send" type="submit">Ask</button></form></section>
  <button id="hey" type="button" hidden>Hey, ask me about the work</button><button id="him" type="button" aria-expanded="false" aria-controls="talk" aria-label="Talk with paper Justin"><canvas></canvas></button></div>`
  const $ = (id) => root.getElementById(id), all = root.querySelector('.all'), c = $('him').firstChild, g = c.getContext('2d')
  document.body.append(host)
  // phones: the 2027 / Day / Night switch sits at the top of the page beside Menu, so it never lands on him or on the words
  const sw = el('style'); sw.textContent = '@media (max-width:640px){.ja-gm{position:absolute!important;top:12px!important;right:12px!important;bottom:auto!important;left:auto!important}body:has(#mobileNav.menu-open) .ja-gm,body:has(#mobileNav.menu-open) .ja-gm button{color:#fff!important;border-color:#fff8!important}}'; document.head.append(sw)
  // his handwriting in the colour mode, plain letters in Day and Night, like the rest of the site
  const dress = () => { const a = document.querySelector('#headerWrapper nav a, #headerWrapper a, nav a') || document.body; host.style.setProperty('--font', getComputedStyle(a).fontFamily); host.style.setProperty('--cur', getComputedStyle(document.body).cursor) }
  dress(); const mo = new MutationObserver(() => setTimeout(dress, 50)); for (const n of [document.documentElement, document.body]) mo.observe(n, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] }); setTimeout(dress, 2500)

  /* talking */
  let busy = false, count = saved.count || 0
  const link = (text, box) => { box.replaceChildren(...String(text).split(LINK).map((p) => { const to = PAGES[p.toLowerCase().replace(/ page$/, '')]; if (!to || !/ page$/i.test(p)) return p; const a = el('a', '', p); a.href = SITE + to; return a })) }
  const line = (who, text) => { const b = el('div', who); if (who === 'me') link(text, b); else b.textContent = text; $('log').append(b); $('log').scrollTop = 1e6; return b }
  const note = (me, t) => { LOG.push({ me, t }); store({ log: LOG.slice(-14), count }) }
  async function ask(q) {
    q = q.trim(); if (!q || busy) return
    if (count >= MOST) { line('me', 'We’ve talked a lot today. For anything more, write to the real me on the Contact page.'); return }
    busy = true; count++; $('send').disabled = true; $('chips').hidden = true; clearTimeout(idleT); player.hush(); if (sound) player.wake()
    line('you', q); note(0, q); const b = line('me', '…'); mood = 'think'
    const show = (t) => { if (!t.trim()) return; mood = 'talk'; const L = $('log'), low = L.scrollHeight - L.scrollTop - L.clientHeight < 70; link(t.trim(), b); if (low) L.scrollTop = 1e6 }
    try {
      fresh(); let t; try { t = await answer(q, show) } catch (e) { if (e.message === 'closed' && !/limit|quota|allow|origin|exceed/i.test(e.why || '')) { hang(); t = await answer(q, show) } else if (!spare && e.message === 'closed') { hang(); spare = true; sound = false; $('snd').hidden = true; t = await answer(q, show) } else throw e }
      show(t); note(1, t.trim())
    } catch (e) {
      LOG.pop(); store({ log: LOG.slice(-14) }); hang()
      link(e.message === 'blocked' ? 'Let’s stay with the work. What would you like to know about it?' : /limit|quota|exceed/i.test(e.why || '') ? 'I’ve talked with a lot of people today and need to rest my voice. Try me again tomorrow, or write to the real me on the Contact page.' : 'I lost my train of thought. Ask me again?', b)
    }
    $('log').scrollTop = 1e6; mood = 'idle'; busy = false; $('send').disabled = false; if (!player.on) sleepSoon(); if (!small()) $('q').focus({ preventScroll: true })
  }
  function open(quiet) {
    $('talk').hidden = false; $('hey').hidden = true; all.classList.add('on'); $('him').setAttribute('aria-expanded', 'true'); store({ open: 1, met: 1 })
    if (!$('log').childElementCount) {
      line('me', 'Hey. I’m an AI version of Justin. Ask me about the work, the people in it, or how it was made.'); for (const m of LOG) line(m.me ? 'me' : 'you', m.t)
      if (!LOG.length) for (const t of new Set([FIRST[location.pathname.replace(/\/+$/, '').toLowerCase()], 'What is Moments of the Unknown?', 'Did you photograph anyone in Morocco?', 'What cameras do you use?'].filter(Boolean))) { const x = el('button', '', t); x.type = 'button'; x.onclick = () => ask(t); $('chips').append(x) }
    }
    $('log').scrollTop = 1e6; if (!quiet && !small()) $('q').focus({ preventScroll: true }); go()
  }
  function close() { $('talk').hidden = true; all.classList.remove('on'); $('him').setAttribute('aria-expanded', 'false'); store({ open: 0 }); player.hush(); if (!busy) hang(); $('him').focus({ preventScroll: true }) }
  $('him').onclick = () => $('talk').hidden ? open() : close(); $('hey').onclick = () => open(); $('bye').onclick = close
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('talk').hidden) { e.stopPropagation(); close() } })
  $('ask').onsubmit = (e) => { e.preventDefault(); const v = $('q').value; if (busy || !v.trim()) return; $('q').value = ''; ask(v) }
  if (VOICE) { const s = $('snd'), say = () => { s.textContent = sound ? 'Sound off' : 'Sound on' }; s.hidden = false; say(); s.onclick = () => { sound = !sound; store({ sound }); say(); player.hush(); if (sound) player.wake(); if (!busy) hang() } }
  // a phone keyboard must not cover the line you type on
  const vv = window.visualViewport; if (vv) { const fit = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); host.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px'); host.style.setProperty('--vh', vv.height + 'px') }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit() }

  /* him: he waves now and then, looks into his camera while he thinks, and sleeps when nobody is looking */
  let last = 0, going = false, seen = true
  function draw(ms) {
    const R = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * R), h = Math.round(c.clientHeight * R); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    const t = ms / 1000, k = h / 600 * 4.3; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, w * 0.52, h * 0.945)
    ME.draw(g, mood === 'think' ? { mode: '', t, film: true, cam: 'tlr', dir: -1, key: 'a' } : mood === 'talk' || player.on ? { mode: '', t: t * 1.5, wave: t % 3 < 1.6, dir: -1, key: 'a' } : { mode: '', t, wave: waving() && !calm, dir: -1, key: 'a' })
  }
  const waving = () => performance.now() % 14000 < 1800 || performance.now() < wave0
  let wave0 = 0
  function go() { if (going) return; going = true; requestAnimationFrame(function f(ms) { if (document.hidden || !seen) { going = false; return } const lively = mood !== 'idle' || player.on || waving(); if (ms - last > (calm ? 1e9 : lively ? 50 : 160)) { last = ms; draw(ms) } requestAnimationFrame(f) }) }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go() }); addEventListener('resize', () => draw(performance.now()))
  const hello = () => { draw(1500); go(); if (saved.open && LOG.length && innerWidth >= 1100) { open(true); return } if (saved.met) return; store({ met: 1 }); setTimeout(() => { if (!$('talk').hidden) return; wave0 = performance.now() + 5200; $('hey').hidden = false; $('him').classList.add('up'); setTimeout(() => { $('hey').hidden = true; $('him').classList.remove('up') }, 9000) }, 1600) }
  if (ME.ok) hello(); else ME.ready = hello
  // out of the way while a map or the chess board fills the screen
  setInterval(() => { const full = !!document.querySelector('.ja-mapv.full, :popover-open') || !!document.fullscreenElement; if (full === seen) { seen = !full; host.style.display = full ? 'none' : ''; if (seen) go() } }, 700)
  window.__jaAsk = { ask, open, get log() { return LOG } }
}
const off = /^\/(config|cart|checkout|commerce)/.test(location.pathname) || (() => { try { return top !== self && /^\/config/.test(top.location.pathname) } catch { return top !== self } })()
if (!off && !document.querySelector('[data-ja-ask]')) begin()
