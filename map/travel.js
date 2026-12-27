// The travelling maps on justinaversano.com. Each project page gets one wide frame where paper Justin travels from picture to
// picture by himself, in the order he made them. A tap grows the same frame to full screen without starting over.
// The maps are pages of their own at images.justinaversano.com/map/<name>/, loaded only when the frame is about to be seen.
const AT = 'https://images.justinaversano.com', here = location.pathname.replace(/\/+$/, '').toLowerCase()
const PAGES = {
  '/everydayisagift': { map: 'everydayisagift', say: 'See where every Polaroid was taken', alt: 'Map of New York with birthday Polaroids where they were taken', before: () => document.querySelector('.sqs-gallery-block-grid')?.closest('.sqs-block') },
  '/moments-of-the-unknown': { map: 'momentsoftheunknown', say: 'Travel the 366 days with me', alt: 'World map with a Super 8 still where each day was filmed', after: /^April 8th, 2023/ },
  '/twinflames': { map: 'twinflames', say: 'Travel to all 100 sets of twins with me', alt: 'Map with the portraits of twins where they were photographed', after: /^May 28th, 2017/ },
  '/smokeandmirrors': { map: 'smokeandmirrors', say: 'Travel to all 78 cards with me', alt: 'Black and white map with tarot Polaroids where they were photographed', after: /^August 7th, 2018/ },
}
const page = PAGES[here]
const editing = () => { try { return top !== self && /^\/config/.test(top.location.pathname) } catch { return false } }
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
const CSS = `.ja-map{position:relative;box-sizing:border-box;width:calc(100% - 34px);margin:4px 17px 30px;aspect-ratio:16/10;min-height:430px;max-height:max(430px,min(80vh,780px));overflow:hidden;background:#1f434c}
.ja-map.bw{background:#0c0c0c}
.ja-mapv{display:block!important;position:absolute;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:inherit;overflow:hidden;overscroll-behavior:contain}
.ja-mapv.full{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147482000;background:#1f434c}.bw .ja-mapv.full{background:#0c0c0c}
.ja-mapv iframe{display:block;width:100%;height:100%;border:0}.ja-mapv:not(.full) iframe{pointer-events:none}
.ja-mapv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .6s}.ja-mapv.on img{opacity:0;pointer-events:none}.ja-mapv.full img{display:none}
.ja-map button{position:absolute;inset:0;display:block;width:100%;height:100%;margin:0;padding:14px 60px 46px 18px;border:0;border-radius:0;background:linear-gradient(#0009,#0000 96px);color:#fff;font:inherit;font-size:clamp(19px,2.3vw,29px);line-height:1.15;letter-spacing:0;text-transform:none;text-align:left;cursor:inherit;-webkit-appearance:none;appearance:none}
.ja-map button span{position:absolute;left:18px;top:14px;right:60px}
.ja-map button svg{position:absolute;right:16px;top:14px;width:26px;height:26px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s}
.ja-map button:hover svg{transform:scale(1.16)}.ja-map button:focus-visible{outline:3px solid #fff;outline-offset:-6px}
@media (max-width:700px){.ja-map{width:100%;margin:0 0 22px;aspect-ratio:4/5;min-height:0;max-height:none}}
@media (prefers-reduced-motion:reduce){.ja-mapv img,.ja-map button svg{transition:none}}`

function put(spot, how) {
  document.querySelectorAll('button.eg-map').forEach((b) => b.remove())
  document.head.append(el('style', '', CSS))
  const url = AT + '/map/' + page.map + '/', wrap = el('div', 'ja-map' + (page.map === 'smokeandmirrors' ? ' bw' : page.map === 'everydayisagift' ? ' eg-map' : '')), box = el('div', 'ja-mapv'), pic = el('img'), tap = el('button')
  pic.src = url + 'cover.webp'; pic.alt = page.alt; pic.loading = 'lazy'; pic.decoding = 'async'
  tap.type = 'button'; tap.append(el('span', '', page.say)); tap.setAttribute('aria-label', page.say + '. Open the map full screen')
  tap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>')
  box.append(pic); wrap.append(box, tap); spot[how](wrap)
  let frame, ready = false, full = false, back = false, seen = false
  const tell = (m) => { if (ready) frame.contentWindow.postMessage(m, AT) }
  const load = () => {
    if (frame) return
    frame = el('iframe'); frame.title = page.alt; frame.tabIndex = -1; frame.src = url + (full ? '' : '?in'); box.append(frame)
  }
  const pics = () => { // Every Day is a Gift hands over the sharp Polaroids from its own grid
    const L = Array(365).fill(null), day = (m, d) => (Date.UTC(2013, m - 1, d) - Date.UTC(2013, 8, 22)) / 864e5
    for (const a of document.querySelectorAll('.sqs-gallery-block-grid a[href*=".jpg"]')) { const u = a.href.split('?')[0], x = /_(\d\d?)_(\d\d?)\.jpg$/.exec(u); if (x) L[(day(+x[1], +x[2]) + 365) % 365] = u }
    return L
  }
  const open = () => {
    if (full) return
    full = true; load(); box.classList.add('full')
    if (box.showPopover) { box.popover = 'manual'; box.showPopover() } // the top layer: above everything, and the frame never reloads
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', page.alt)
    frame.tabIndex = 0; tell({ jamap: 'full', held: false }); frame.focus()
    try { history.pushState({ jamap: 1 }, ''); back = true } catch { back = false }
  }
  const shut = (fromBack) => {
    if (!full) return
    full = false; box.classList.remove('full')
    if (box.popover) { try { box.hidePopover() } catch {} box.removeAttribute('popover') }
    for (const a of ['role', 'aria-modal', 'aria-label']) box.removeAttribute(a)
    frame.tabIndex = -1; tell({ jamap: 'in', held: !seen })
    if (!fromBack && back) history.back()
    back = false; tap.focus({ preventScroll: true })
  }
  tap.addEventListener('click', open)
  addEventListener('popstate', () => shut(true))
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && full) { e.preventDefault(); shut() } })
  addEventListener('message', (e) => {
    if (e.origin !== AT || !frame || e.source !== frame.contentWindow || !e.data) return
    const m = e.data.jamap
    if (m === 'ready') { ready = true; if (page.map === 'everydayisagift') tell({ egpics: pics() }); tell({ jamap: full ? 'full' : 'in', held: !full && !seen }) }
    if (m === 'shown') box.classList.add('on')
    if (m === 'exit') shut()
  })
  new IntersectionObserver((L) => { if (L.some((x) => x.isIntersecting)) load() }, { rootMargin: '700px 0px' }).observe(wrap)
  new IntersectionObserver((L) => { seen = L[L.length - 1].intersectionRatio > 0.2; if (!full) tell({ held: !seen }) }, { threshold: [0, 0.2, 0.3] }).observe(wrap)
  if (location.hash === '#map') open()
}
function find() {
  if (page.before) return [page.before(), 'before']
  return [[...document.querySelectorAll('.sqs-block')].find((b) => page.after.test((b.innerText || '').trim())), 'after']
}
if (page && !editing() && !document.querySelector('.ja-map')) {
  const go = (left) => { const [spot, how] = find(); if (spot) put(spot, how); else if (left) setTimeout(() => go(left - 1), 400) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => go(12)); else go(12)
}
