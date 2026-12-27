// Paper Justin: an animated cut-paper collage of him, made from one Polaroid (September 23rd, 0720, Stonehenge).
// His sweater, scarf, face and Rolleiflex are cut from it. So are the rides: the wheels are its lenses, the camel is Stonehenge, the trousers its night.
// ME.draw(g, {mode, t, dir, film, tilt, sign, snap, flash, wave, key}) draws him with his feet (or wheels, or water line) at 0,0, about 114 units tall, facing right.
const ME = (() => {
  const M = {"body":[0,0,229,325,238.8,459.8],"up":[231,0,108,147,-57.2,528.8],"head":[341,0,108,142,473.6,27.6],"fore":[451,0,234,139,-82.2,917.8],"rollei":[687,0,72,131,612.8,902.8],"t_sweater":[761,0,128,128,0.0,0.0],"t_coral":[891,0,128,128,0.0,0.0],"t_stone":[0,327,128,128,0.0,0.0],"t_moss":[130,327,128,128,0.0,0.0],"t_sky":[260,327,128,128,0.0,0.0],"t_night":[390,327,128,128,0.0,0.0],"t_paper":[520,327,128,128,0.0,0.0],"t_strap":[650,327,128,128,0.0,0.0],"t_teal":[780,327,128,128,0.0,0.0],"t_deep":[0,457,128,128,0.0,0.0],"t_kraft":[130,457,128,128,0.0,0.0],"t_leather":[260,457,128,128,0.0,0.0],"t_silver":[390,457,128,128,0.0,0.0],"t_mustard":[520,457,128,128,0.0,0.0],"instant":[650,457,87,111,425.3,179.3],"scarf":[739,457,130,86,346.5,330.5],"lens":[871,457,77,76,686.9,1162.0],"fist":[0,587,85,67,840.8,1142.8]}, SC = 0.26, img = new Image(), sil = {}, pat = {}; let ok = false, g, TT = 0
  img.onload = () => { // the shadow of each piece, and each paper as a seamless pattern
    for (const n in M) { const [x, y, w, h] = M[n], c = document.createElement("canvas"), q = c.getContext("2d")
      if (n[1] === "_") { c.width = w * 2; c.height = h * 2; for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { q.setTransform(a, 0, 0, b, a < 0 ? w * 2 : 0, b < 0 ? h * 2 : 0); q.drawImage(img, x, y, w, h, 0, 0, w, h) } pat[n.slice(2)] = c }
      else { c.width = w; c.height = h; q.drawImage(img, x, y, w, h, 0, 0, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = "#0a0f14"; q.fillRect(0, 0, w, h); sil[n] = c } }
    ok = true; ME.ok = true; if (ME.ready) ME.ready() }
  img.src = new URL("./cut.webp", import.meta.url).href
  const cache = new WeakMap(), fillOf = (n) => { if (n[0] === "#") return n; let m = cache.get(g); if (!m) cache.set(g, m = {}); if (!m[n]) { m[n] = g.createPattern(pat[n], "repeat"); m[n].setTransform(new DOMMatrix([0.42, 0, 0, 0.42, 0, 0])) } return m[n] }
  const at = (x, y, s, r, f) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); f(); g.restore() }
  const SH = [1.3, 2.3] // every layer throws a small shadow down on the one behind it, always the same way
  function under(f) { const m = g.getTransform(), k = Math.hypot(m.a, m.b); g.save(); g.setTransform(m.a, m.b, m.c, m.d, m.e + SH[0] * k, m.f + SH[1] * k); g.globalAlpha *= 0.34; f(); g.restore() }
  // a photograph piece: ax, ay is the point of the photo that sits at 0,0; s is its size, r its turn
  function piece(n, ax, ay, s, r = 0, fx = 1) { const [x, y, w, h, ox, oy] = M[n], k = s / 22.5, u = 1 / (n === "lens" ? 0.42 : n === "instant" ? 0.3 : SC); g.save(); g.rotate(r); g.scale(k * fx, k); under(() => g.drawImage(sil[n], ox - ax, oy - ay, w * u, h * u)); g.drawImage(img, x, y, w, h, ox - ax, oy - ay, w * u, h * u); g.restore() }
  const path = (pts, open) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); if (!open) p.closePath(); return p }
  // a shape cut from paper, with its white edge
  function cut(pts, tex, e = 2.6) { const p = pts instanceof Path2D ? pts : path(pts); g.lineJoin = "bevel"; if (e) { g.lineWidth = e * 2; under(() => { g.strokeStyle = g.fillStyle = "#0a0f14"; g.stroke(p); g.fill(p) }); g.strokeStyle = "#f8f4ec"; g.stroke(p) } g.fillStyle = fillOf(tex); g.fill(p); return p }
  const bit = (pts, tex, a = 1) => { g.save(); g.globalAlpha *= a; g.fillStyle = fillOf(tex); g.fill(path(pts)); g.restore() } // a flat scrap with no edge
  const strip = (a, b, w, tex, e = 1.5) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / d * w / 2, y = (b[0] - a[0]) / d * w / 2; cut([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]], tex, e) }
  const round = (x, y, rx, ry = rx, n = 16, r = 0) => Array.from({ length: n }, (_, i) => { const q = i / n * 6.2832 + r, k = 1 + (i % 3 - 1) * 0.018; return [x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k] })
  const lens = (x, y, r, a = 0) => at(x, y, 1, a, () => piece("lens", 778, 1252, 22.5 * r / 76))
  const wheel = (x, y, r, a) => { cut(round(x, y, r), "night", 2); lens(x, y, r * 0.7, a) }
  const shade = (w, y = 1) => { g.save(); g.globalAlpha *= 0.3; g.fillStyle = "#04090c"; g.beginPath(); g.ellipse(0, y, w, 4.6, 0, 0, 7); g.fill(); g.restore() }
  const puff = (x, y, t, n = 3, tex = "paper") => { for (let i = 0; i < n; i++) { const k = (t * 1.3 + i / n) % 1; g.save(); g.globalAlpha *= (1 - k); cut(round(x - k * 30, y - k * 12, 3 + k * 8, 3 + k * 7, 7, i + k * 2), tex, 1.4); g.restore() } }

  /* ---------- him ---------- */
  const SHL = [-13.5, 12], SHR = [13.5, 14], NECK = [1, 3] // shoulders and neck, measured from the top of the sweater
  function bend(a, b, l1, l2, side) { const dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) || 1, d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, D)), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = dx / D, v = dy / D; return { e: [a[0] + u * k - v * h * side, a[1] + v * k + u * h * side], h: [a[0] + u * d, a[1] + v * d] } }
  const L1 = 17, L2 = 21 // sleeve, forearm with the hand
  const aU = Math.atan2(1030 - 640, 60 - 270), aF = Math.atan2(1270 - 1060, 660 - 40)
  function arm(sh, hand, side, back) { const { e, h } = bend(sh, hand, L1, L2, side), u = Math.atan2(e[1] - sh[1], e[0] - sh[0]), f = Math.atan2(h[1] - e[1], h[0] - e[0]), fl = back ? -1 : 1
    const draw = () => { at(e[0], e[1], 1, f, () => { if (fl > 0) piece("fore", 40, 1060, 0.74, -aF); else { g.scale(1, -1); piece("fore", 40, 1060, 0.74, -aF) } }); at(sh[0], sh[1], 1, u, () => { if (fl > 0) piece("up", 270, 640, 0.88, -aU); else { g.scale(1, -1); piece("up", 270, 640, 0.88, -aU) } }) }
    draw(); return h }
  const face = (t, o) => at(NECK[0], NECK[1], 1, o.nod || 0, () => { piece("head", 690, 470, 1.34); if (o.goggles) { strip([-14, -13], [9, -14.5], 3, "strap", 1); lens(-1.6, -14.2, 5.2, 0.2); lens(7.6, -13.9, 4.7, 1.2) } })
  function trunk(t, o = {}) { // sweater, scarf and camera; the top of the sweater is at y 0
    at(0, 0, 1, 0, () => piece("body", 660, 500, 0.98)); if (o.cam !== false) { strip([-7, 7], [2, 25], 2.2, "strap", 0.9); strip([10, 9], [8, 25], 2.2, "strap", 0.9); at(5, 23, 1, Math.sin(t * 5) * 0.05, () => piece("rollei", 745, 940, 0.74)) }
    if (o.wind) { const f = (k) => Math.sin(t * 11 - k * 1.5) * (1.2 + k * 1.5); cut([[-6, 0], [-19, -4 + f(1)], [-33, -3 + f(2)], [-47, -7 + f(3)], [-45, 2 + f(3)], [-32, 5 + f(2)], [-18, 5 + f(1)], [-5, 8]], "night", 1.8) } at(0.6, 4, 1, 0, () => piece("scarf", 660, 560, 1.12)) }
  const bust = (t, o = {}) => { trunk(t, o); face(t, { nod: Math.sin(t * 3) * 0.035 + (o.nod || 0), goggles: o.goggles }) }
  function leg(hip, foot, back, toe = 0, side = -1) { const { e, h } = bend(hip, foot, 20.5, 20.5, side), q = (a, b, w1, w2) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / d, y = (b[0] - a[0]) / d; return [[a[0] + x * w1, a[1] + y * w1], [b[0] + x * w2, b[1] + y * w2], [b[0] - x * w2, b[1] - y * w2], [a[0] - x * w1, a[1] - y * w1]] }
    cut(q(e, h, 5, 4), "night", 1.3); cut(q(hip, e, 6.6, 5.4), "night", 1.3); at(h[0], h[1], 1, toe, () => { cut([[-5.5, -6], [3, -6.5], [5, -3], [11.5, -0.5], [12, 3], [-6, 3]], "leather", 1.3); bit([[-6, 1.4], [12, 1.4], [12, 3], [-6, 3]], "paper") }) }

  let turned = 1
  const words = (t, x, y, s, max) => { g.save(); g.translate(x, y); if (turned < 0) g.scale(-1, 1); g.fillStyle = "#1b1416"; g.font = `700 ${s}px Hand, "Aversano Hand", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"
    const ask = t.endsWith("?"), u = ask ? t.slice(0, -1) : t, w = g.measureText(u).width, W = w + (ask ? s * 0.6 : 0), q = Math.min(1, max / W); g.scale(q, q); g.fillText(u, (w - W) / 2, 0)
    if (ask) { const X = W / 2 - s * 0.24; g.strokeStyle = "#1b1416"; g.lineCap = g.lineJoin = "round"; g.lineWidth = s * 0.105; g.beginPath(); g.moveTo(X - 0.17 * s, -0.25 * s); g.bezierCurveTo(X - 0.12 * s, -0.5 * s, X + 0.24 * s, -0.46 * s, X + 0.16 * s, -0.18 * s); g.quadraticCurveTo(X + 0.02 * s, -0.02 * s, X, 0.14 * s); g.stroke(); g.beginPath(); g.arc(X, s * 0.32, s * 0.066, 0, 7); g.fill() } g.restore() }
  function board(x, y, rot, s, text) { // the sign: cardboard on a stick, lettered in his own hand
    const l = text.split("|"); at(x, y, s, rot, () => { strip([0, 76], [0, 0], 4.4, "stone", 1.4); cut([[-66, -33], [-20, -34.5], [66, -32], [65, 6], [67, 29], [10, 31], [-65, 30], [-67, 0]], "kraft", 2.4); words(l[0], 0, -14, 27, 104); words(l[1], 0, 11, 31, 118) }) }
  const burst = (x, y, r, a, n = 9) => { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(a * 0.6); const s = (k) => Array.from({ length: n * 2 }, (_, i) => { const q = i / n / 2 * 6.2832, d = i % 2 ? r * 0.45 * k : r * k; return [Math.cos(q) * d, Math.sin(q) * d] }); cut(s(1), "mustard", 2); bit(s(0.62), "paper"); g.restore() }
  function super8(t, on) { // a Super 8 camera, cut from the night and a lens
    strip([-3, 6], [-6, 17], 6, "leather", 1.6); cut([[-14, -9], [8, -10], [9, 7], [-13, 7]], "silver", 2); bit([[-14, -9], [8, -10], [8.4, -3], [-14, -2.4]], "night"); cut([[8, -7], [20, -8], [21, 5], [9, 4.5]], "night", 1.8); at(20.5, -1.5, 1, 0, () => { g.scale(0.45, 1); lens(0, 0, 7) }); lens(-5, 2.4, 3.4, t * 9)
    if (on) { const r = (t * 3) % 1; g.save(); g.globalAlpha *= 1 - r; for (const a of [-0.5, 0, 0.5]) strip([27 + r * 9, a * (24 + r * 10)], [35 + r * 12, a * (33 + r * 15)], 2.6, "paper", 0); g.restore() } }

  function tlr(t, on) { // his Rolleiflex, held at the waist with the finder open; 0,0 is the middle of the camera
    cut([[-7, -13], [-9.5, -21], [9, -22], [7, -13]], "night", 1.4); bit([[-5.6, -14], [-7.6, -19.6], [7, -20.4], [5.6, -14]], "sky", 0.6); at(0, 0, 1, 0, () => piece("rollei", 751, 1154, 1.12))
    if (on > 0) { g.save(); g.globalAlpha *= Math.min(1, on * 1.5); for (let i = 0; i < 5; i++) { const q = i * 1.2566 + 0.3, r = 12 + (1 - on) * 7; strip([Math.cos(q) * r, 3 + Math.sin(q) * r], [Math.cos(q) * (r + 7 * on + 2), 3 + Math.sin(q) * (r + 7 * on + 2)], 2.2, "paper", 0) } g.restore() } }
  function fourfive(t, on) { // a 4x5 view camera on its tripod: rail, bellows, two standards, the dark cloth over the back
    const X = 40, Y = -76, sag = Math.sin(t * 2.4) * 0.5
    g.save(); g.globalAlpha *= 0.3; g.fillStyle = "#04090c"; g.beginPath(); g.ellipse(X, 1, 27, 4, 0, 0, 7); g.fill(); g.restore()
    strip([X - 1, Y + 20], [X + 3, -1], 3.4, "stone", 1.2); strip([X - 2, Y + 20], [X - 23, 2], 3.8, "stone", 1.3); strip([X + 2, Y + 20], [X + 25, 2], 3.8, "stone", 1.3); strip([X - 12, Y + 48], [X + 14, Y + 48], 1.6, "strap", 0.7)
    cut([[X - 5, Y + 15], [X + 5, Y + 15], [X + 6.5, Y + 23], [X - 6.5, Y + 23]], "night", 1.4); strip([X - 17, Y + 14], [X + 20, Y + 14], 3.6, "silver", 1.2)
    const up = [], dn = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = X - 11 + u * 24, h = 13 - u * 3.4, z = i % 2 ? 1.5 : 0; up.push([x, Y - h + z + Math.sin(u * 3.14) * sag]); dn.unshift([x, Y + h - z + Math.sin(u * 3.14) * sag]) }
    cut([...up, ...dn], "leather", 1.6); for (let i = 1; i < 10; i += 2) { const u = i / 10, x = X - 11 + u * 24, h = 11.2 - u * 3.4; bit([[x - 0.9, Y - h], [x + 0.9, Y - h], [x + 0.9, Y + h], [x - 0.9, Y + h]], "night", 0.7) }
    cut([[X + 12, Y - 13], [X + 16.5, Y - 13], [X + 16.5, Y + 15], [X + 12, Y + 15]], "stone", 1.6); cut([[X + 16.5, Y - 5.5], [X + 24, Y - 6.5], [X + 24, Y + 5.5], [X + 16.5, Y + 4.5]], "night", 1.5); at(X + 24, Y - 0.5, 1, 0, () => { g.scale(0.5, 1); lens(0, 0, 6.4) })
    cut([[X - 16, Y - 16], [X - 11, Y - 16], [X - 11, Y + 15], [X - 16, Y + 15]], "stone", 1.6)
    const w = (k) => Math.sin(t * 3 + k) * 1.1; cut([[X - 6, Y - 18], [X - 15, Y - 20], [X - 22, Y - 14], [X - 25 + w(0), Y + 2], [X - 28 + w(1), Y + 21], [X - 21 + w(2), Y + 24], [X - 16 + w(3), Y + 19], [X - 11 + w(4), Y + 23], [X - 9, Y + 4], [X - 5, Y - 6]], "night", 2)
    if (on > 0) burst(X + 33, Y - 1, 19, Math.min(1, on)) }

  function stand(t, o) {
    const walk = o.mode === "W", skate = o.mode === "S", up = o.sign && !o.snap, f = walk ? t * 9 : 0, bob = walk ? -Math.abs(Math.sin(f)) * 2.6 : skate ? -5 + Math.sin(t * 7) * 1.2 : -Math.sin(t * 2.2) * 0.6, HIP = -41 + bob, TOP = HIP - 43.5
    const foot = (p) => [Math.cos(p) * 16, -3 - Math.max(0, Math.sin(p)) * 10], roll = (p) => walk ? -Math.max(0, Math.sin(p)) * 0.5 + (Math.cos(p) > 0.6 ? -0.25 : 0) : 0
    const A = skate ? [-15, -14] : walk ? foot(-f) : [-7, -3], B = skate ? [14, -14] : walk ? foot(-f + Math.PI) : [8, -3], lean = (skate ? 0.12 : walk ? 0.045 : 0) + (walk ? Math.sin(f) * 0.025 : 0)
    if (!o.mode || walk || skate) shade(23)
    if (o.sign && o.snap) board(-48, -58, -0.13, 0.76, o.sign)
    if (skate) { puff(-42, -4, t, 2); cut([[-37, -17], [-28, -11.5], [28, -11.5], [38, -17.5], [39, -14], [28, -7.5], [-28, -7.5], [-38, -13]], "coral", 1.8); lens(-19, -4.4, 4.6, t * 16); lens(20, -4.4, 4.6, t * 16) }
    leg([5, HIP], B, true, roll(-f + Math.PI)); leg([-5, HIP], A, false, roll(-f))
    at(0, TOP, 0.86, lean, () => {
      const sw = Math.sin(f)
      if (up) arm(SHR, [27, 18], -1, true); else if (o.film) arm(SHR, o.cam === "tlr" ? [18, 32] : o.cam === "4x5" ? [27, 25] : [21, -3], -1, true); else arm(SHR, walk ? [15 + sw * 13, 48] : [19, 46], -1, true)
      trunk(t, { wind: skate, cam: !o.film }); face(t, { nod: o.film ? (o.cam === "tlr" ? 0.3 + Math.sin(t * 2) * 0.02 : 0.05) : walk ? Math.sin(f * 2) * 0.03 : Math.sin(t * 1.3) * 0.035 })
      if (o.film && o.cam === "tlr") { strip([-7, 7], [-1, 25], 2.2, "strap", 0.9); strip([10, 9], [15, 25], 2.2, "strap", 0.9); at(6, 33, 1, 0, () => tlr(t, o.flash || 0)); arm(SHL, [-3, 37], 1, false) }
      else if (o.film && o.cam === "4x5") arm(SHL, [-10, 46], -1, false)
      else if (o.film) { if (o.snap) { at(20, -10, 1, 0.04, () => piece("instant", 560, 360, 1.9)); if (o.flash > 0) burst(37, -21, 21, Math.min(1, o.flash)) } else at(21, -10, 1, 0, () => super8(t, true)); arm(SHL, [15, 3], 1, false) }
      else if (o.wave) arm(SHL, [-27 + Math.sin(t * 8) * 6, -20], -1, false)
      else if (skate) arm(SHL, [-39, 6 + Math.sin(t * 5) * 4], -1, false)
      else arm(SHL, walk ? [-13 - sw * 15, 48] : [-9, 47], walk ? -1 : -1, false)
    })
    if (up) { const sway = Math.sin(walk ? f : t * 2.2) * (walk ? 0.04 : 0.025) + (skate ? -0.09 : 0.02), X = 25.5 + (skate ? 6 : 0); board(X, TOP - 58, sway, 1, o.sign); at(X - 0.5, TOP + 13, 1, 0, () => piece("fist", 960, 1275, 0.62, 0.05)) }
  }

  /* ---------- how he gets around, all cut from the same picture ---------- */
  const suitcase = (x, y) => { cut([[x - 13, y - 9], [x + 12, y - 10], [x + 13, y + 8], [x - 12, y + 9]], "leather", 1.8); bit([[x - 8, y - 9.6], [x - 4, y - 9.8], [x - 4, y + 8.6], [x - 8, y + 8.8]], "strap"); bit([[x + 4, y - 9.8], [x + 8, y - 9.9], [x + 9, y + 8.2], [x + 5, y + 8.4]], "strap") }
  const RIDE = {
    D(t) { // the open car of the 50 states
      const b = Math.sin(t * 17) * 0.8, a = t * 13; shade(64); puff(-68, -9, t)
      at(0, b, 1, 0, () => { lens(-51, -58, 9.5, 0); suitcase(-35, -54); at(0, -76, 0.86, 0, () => { arm(SHR, [24, 30], -1, true); trunk(t, { wind: true, cam: false }); face(t, { nod: Math.sin(t * 3) * 0.04 }) })
        cut([[29, -44], [21, -70], [25, -71], [35, -44]], "sky", 1.6); cut([[-66, -16], [-68, -37], [-60, -47], [-22, -47], [-18, -42], [16, -42], [22, -47], [50, -43], [66, -34], [68, -16]], "teal"); bit([[-67, -24], [67, -25], [68, -18], [-66, -17]], "sweater"); bit([[-18, -42], [-15.5, -42], [-16, -24], [-18.5, -24]], "paper"); bit([[15, -42], [17.5, -42], [16, -24], [13.5, -24]], "paper"); lens(62, -33, 4.6)
        at(0, -76, 0.86, 0, () => arm(SHL, [18, 28], 1, false)) })
      wheel(-39, -13, 13, a); wheel(42, -13, 13, a) },
    V(t) { // the camper to Burning Man
      const b = Math.sin(t * 13), a = t * 11; shade(78); puff(-84, -9, t, 4)
      at(0, b, 1, 0, () => { suitcase(6, -92); cut([[-62, -82], [-62, -89], [-24, -91], [-22, -82]], "silver", 1.8); cut([[-80, -13], [-81, -78], [-73, -86], [32, -87], [60, -82], [63, -62], [54, -57], [64, -46], [76, -38], [78, -13]], "paper"); bit([[-80, -37], [76, -37], [77, -27], [-80, -27]], "sweater"); bit([[-80, -25], [77, -25], [77, -22], [-80, -22]], "teal")
        cut([[-68, -72], [-42, -72], [-42, -50], [-68, -50]], "sky", 1.8); cut([[-30, -74], [-9, -74], [-9, -14], [-30, -14]], "stone", 1.8)
        const w = path([[4, -78], [51, -78], [52, -41], [4, -41]]); cut(w, "sky", 2.2); g.save(); g.clip(w); at(25, -53, 0.7, 0, () => bust(t, { cam: false })); g.restore(); lens(75, -32, 4.4) })
      wheel(-47, -13, 14, a); wheel(47, -13, 14, a) },
    T(t) { // the fast train
      const b = Math.sin(t * 20) * 0.5; shade(112, 0); for (let i = 0; i < 9; i++) { const x = 104 - ((i * 26 + t * 150) % 234); bit([[x, -2], [x - 9, 5], [x - 4, 5], [x + 5, -2]], "leather") } bit([[-130, -2.6], [108, -2.6], [108, 0.4], [-130, 0.4]], "silver")
      at(0, b, 1, 0, () => { cut([[-130, -6], [-130, -58], [-80, -61], [18, -61], [54, -53], [86, -33], [101, -15], [93, -6]], "paper"); bit([[-130, -25], [92, -25], [98, -17], [-130, -17]], "sweater"); bit([[-130, -15], [97, -15], [93, -6], [-130, -6]], "deep"); for (const x of [-119, -93, -67]) cut([[x, -49], [x + 18, -49], [x + 18, -32], [x, -32]], "sky", 1.5); cut([[58, -49], [73, -40], [81, -32], [62, -33]], "night", 1.5)
        const w = path([[-28, -57], [33, -57], [33, -28], [-28, -28]]); cut(w, "sky", 2); g.save(); g.beginPath(); g.rect(-60, -150, 150, 122); g.clip(); at(2, -47, 0.78, 0.02, () => { bust(t, { cam: false, wind: true }); arm(SHL, [-26 + Math.sin(t * 8) * 5, -16], -1, false) }); g.restore(); strip([-30, -28], [35, -28], 3.4, "paper", 1) }) },
    U(t) { // the subway
      const b = Math.sin(t * 19) * 0.6; shade(106, 0); bit([[-110, -2.6], [110, -2.6], [110, 0.4], [-110, 0.4]], "night")
      at(0, b, 1, 0, () => { cut([[-105, -8], [-106, -57], [-103, -63], [-97, -65], [95, -65], [102, -62], [106, -55], [107, -8]], "silver"); bit([[-105, -32], [106, -32], [106, -25], [-105, -25]], "sweater"); for (const y of [-20, -15]) bit([[-105, y], [106, y], [106, y + 1.4], [-105, y + 1.4]], "deep", 0.5)
        for (const x of [-53, 47]) { cut([[x - 15, -58], [x + 15, -58], [x + 15, -9], [x - 15, -9]], "silver", 1.6); for (const q of [-7.6, 7.6]) bit([[x + q - 5, -53], [x + q + 5, -53], [x + q + 5, -35], [x + q - 5, -35]], "sky") } cut([[-96, -55], [-74, -55], [-74, -37], [-96, -37]], "sky", 1.4); cut([[72, -55], [94, -55], [98, -37], [72, -37]], "night", 1.4); lens(101, -19, 4)
        const w = path([[-32, -61], [26, -61], [26, -33], [-32, -33]]); cut(w, "sky", 2); g.save(); g.beginPath(); g.rect(-60, -170, 150, 137); g.clip(); at(-4, -56, 0.8, 0.02, () => bust(t, { cam: false, wind: true })); g.restore(); strip([-34, -33], [28, -33], 3.4, "paper", 1) })
      for (const x of [-79, -61, 61, 79]) wheel(x, -6, 6, t * 14) },
    B(t) { // the little boat, on a sea cut from the sky
      const b = Math.sin(t * 3.2) * 3, r = Math.sin(t * 3.2 + 0.9) * 0.05, sea = (y, k, tex, e, a) => { const p = []; for (let x = -96; x <= 96; x += 12) p.push([x, y + Math.sin(x * 0.11 + t * 5 + k) * 3.4 * (Math.abs(x) > 90 ? 0.2 : 1)]); p.push([70, y + 12], [-70, y + 12]); g.save(); g.globalAlpha *= a; cut(p, tex, e); g.restore() }
      sea(-10, 1.8, "sky", 2, 0.95)
      at(0, b, 1, r, () => { strip([50, -24], [50, -72], 3, "stone", 1.2); const f = (k) => Math.sin(t * 8 - k) * 3; cut([[50, -72], [38, -69 + f(1)], [22, -63 + f(2)], [37, -57 + f(1)], [50, -55]], "coral", 1.8); cut([[-68, -47], [-54, -47], [-54, -26], [-68, -26]], "night", 1.8)
        at(-6, -78, 0.88, 0, () => { arm(SHR, [15, 42], -1, true); bust(t, { wind: true }); arm(SHL, [-41, 36], 1, false) })
        cut([[-60, -31], [-20, -27], [30, -27], [70, -39], [62, -18], [45, 0], [-45, 0], [-58, -12]], "leather"); bit([[-59, -26], [0, -21], [66, -31], [64, -25], [0, -15], [-58.5, -20]], "sweater"); lens(24, -12, 6.6) })
      sea(0, 0, "sky", 2.2, 1); puff(-72, -2, t, 3) },
    F(t, o) { // the open plane
      const b = Math.sin(t * 2.6) * 3, r = Math.sin(t * 2.1) * 0.035
      if (o.sign) { const f = (x) => -42 + Math.sin(t * 6 + x * 0.03) * 3.5, a = [], c = []; for (let i = 0; i < 11; i++) { const x = -352 + i * 23.8; a.push([x, f(x) - 18]); c.unshift([x, f(x) + 18]) } strip([-80, -40], [-113, f(-112)], 1.6, "strap", 0.6); cut([...a, [-106, f(-112) - 8], [-106, f(-112) + 8], ...c], "kraft", 2.2); words(o.sign.replace("|", " "), -232, f(-232), 27, 222) }
      else for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; g.save(); g.globalAlpha *= (1 - k) * 0.8; strip([-84 - k * 40, -44 + i * 15], [-104 - k * 52, -44 + i * 15], 2.6, "paper", 0); g.restore() }
      at(0, b, 1, r, () => { cut([[-56, -36], [-80, -70], [-60, -68], [-38, -44]], "coral", 2.2); at(0, -72, 0.8, 0, () => bust(t, { wind: true, goggles: true, cam: false })); cut([[-74, -41], [-30, -49], [28, -50], [54, -42], [60, -31], [49, -19], [14, -12], [-24, -16], [-72, -33]], "teal"); bit([[-72, -38], [-30, -40], [58, -36], [59, -31], [-30, -34], [-73, -35]], "paper")
        cut([[17, -49], [26, -66], [31, -65], [32, -48]], "sky", 1.6); cut([[-84, -38], [-52, -42], [-45, -36], [-54, -31], [-86, -32]], "sweater", 1.8); strip([2, -14], [-2, 0], 3, "silver", 1); strip([22, -15], [22, 0], 3, "silver", 1); wheel(-2, 1, 6, t * 5); wheel(22, 1, 6, t * 5); cut([[-24, -32], [17, -35], [39, -9], [32, -2], [-5, -2], [-15, -9]], "sweater", 2.4)
        cut([[52, -41], [62, -37], [62, -25], [52, -21]], "night", 1.8); g.save(); g.globalAlpha *= 0.3; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(66, -31, 5, 31, 0, 0, 7); g.fill(); g.restore(); const p = Math.cos(t * 31) * 30; strip([65, -31 - p], [66, -31 + p], 5, "leather", 1); lens(65, -31, 4.6) }) },
    C(t) { // the rented bikes
      const a = t * 8, X = -4, c = [X + 4, -19], b = Math.abs(Math.sin(a * 0.6)) * -1.2, hip = [-14, -54 + b], ped = (k) => [c[0] + Math.cos(a * 0.6 + k) * 8, c[1] + 3 + Math.sin(a * 0.6 + k) * 8]; shade(46)
      const hoop = (x) => { g.save(); g.lineWidth = 8; g.strokeStyle = "#f8f4ec"; const p = path(round(x, -17, 15, 15, 18)); under(() => { g.strokeStyle = "#0a0f14"; g.stroke(p) }); g.stroke(p); g.lineWidth = 4.4; g.strokeStyle = fillOf("night"); g.stroke(p); g.restore(); for (let i = 0; i < 3; i++) { const q = a + i * 1.047; strip([x - Math.cos(q) * 13, -17 - Math.sin(q) * 13], [x + Math.cos(q) * 13, -17 + Math.sin(q) * 13], 1, "silver", 0) } lens(x, -17, 3.6, a) }
      hoop(-30); leg([hip[0] + 4, hip[1]], ped(Math.PI), true, 0.1); hoop(32); for (const [p, q] of [[[-30, -17], [-14, -46]], [[-14, -46], [22, -47]], [[-14, -46], c], [c, [22, -47]], [[-30, -17], c], [[32, -17], [21, -55]]]) strip(p, q, 3.6, "coral", 1.1); strip([-21, -48], [-7, -49], 5, "leather", 1.2); cut([[24, -49], [41, -49], [39, -36], [26, -36]], "kraft", 1.6)
      leg(hip, ped(0), false, 0.1); at(-10, -98 + b, 0.84, 0.17, () => { arm(SHR, [33, 41], -1, true); bust(t, { wind: true }); arm(SHL, [25, 47], 1, false) }) },
    A(t) { // the camel is cut from Stonehenge
      const f = t * 5.2, b = Math.sin(f * 2) * 1.5, q = (a, b2, w1, w2) => { const d = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1, x = -(b2[1] - a[1]) / d, y = (b2[0] - a[0]) / d; return [[a[0] + x * w1, a[1] + y * w1], [b2[0] + x * w2, b2[1] + y * w2], [b2[0] - x * w2, b2[1] - y * w2], [a[0] - x * w1, a[1] - y * w1]] }, shank = (x, k, back) => { const s = Math.sin(f + k) * 9, l = Math.max(0, Math.cos(f + k)) * 5, T = back ? "moss" : "stone", kn = [x + s * 0.4 + 2, -24]; cut(q(kn, [x + s, -3 - l], 3.6, 3.2), T, 1.8); cut(q([x, -48], kn, 6, 4), T, 1.8); at(x + s, -1.5 - l, 1, 0, () => cut([[-5.5, -3.5], [5, -3.5], [8, 2], [-6, 2]], "leather", 1.4)) }
      shade(58); shank(-28, 2.4, true); shank(26, 0.6, true); strip([-44, -58 + b], [-55 + Math.sin(t * 4) * 4, -30], 3.4, "moss", 1.2)
      cut([[32, -44 + b], [48, -50 + b], [55, -78 + b], [51, -96 + b], [56, -101 + b], [70, -99 + b], [87, -91 + b], [87, -83 + b], [68, -80 + b], [66, -58 + b], [52, -38 + b], [36, -38 + b]], "stone", 2.2); cut([[56, -99 + b], [51, -108 + b], [60, -101 + b]], "stone", 1.4); lens(68, -92 + b, 2.6); strip([67, -99 + b], [67, -81 + b], 2.6, "strap", 0.8)
      cut([[-48, -58 + b], [-36, -73 + b], [-14, -86 + b], [4, -90 + b], [19, -77 + b], [39, -67 + b], [45, -52 + b], [26, -39 + b], [-30, -39 + b]], "stone"); shank(-34, 0.6 + Math.PI, false); shank(20, 2.4 + Math.PI, false); cut([[-26, -82 + b], [2, -93 + b], [22, -78 + b], [18, -50 + b], [-24, -52 + b]], "sweater", 2.2); bit([[-25, -59 + b], [19, -57 + b], [18.4, -52 + b], [-24.4, -54 + b]], "strap")
      cut(q([-3, -92 + b], [15, -82 + b], 7, 6), "night", 1.8); cut(q([14, -84 + b], [16, -62 + b], 5.6, 4.6), "night", 1.8); at(17, -58 + b, 1, 0, () => cut([[-5.5, -6], [3, -6.5], [11.5, -0.5], [12, 3], [-6, 3]], "leather", 1.6)); at(-6, -141 + b, 0.92, 0.02, () => { arm(SHR, [30, 38], -1, true); bust(t) }); strip([22, -104 + b], [68, -86 + b], 1.8, "strap", 0.6); at(-6, -141 + b, 0.92, 0.02, () => arm(SHL, [28, 40], 1, false)) },
    H(t) { // the red helicopter on Kauai
      const b = Math.sin(t * 3) * 3; at(0, b, 1, 0.04 + Math.sin(t * 2) * 0.02, () => { cut([[-24, -48], [-88, -58], [-92, -51], [-24, -32]], "coral", 2.2); cut([[-86, -55], [-100, -77], [-89, -77], [-75, -57]], "sweater", 1.8); const q = t * 30; strip([-94 - Math.cos(q) * 12, -55 - Math.sin(q) * 12], [-94 + Math.cos(q) * 12, -55 + Math.sin(q) * 12], 3, "paper", 0.8); strip([4, -80], [4, -94], 4.6, "silver", 1)
        cut([[-32, -40], [-28, -69], [0, -82], [31, -76], [52, -53], [52, -34], [31, -19], [-17, -19]], "coral"); const w = path([[-13, -40], [-11, -65], [6, -74], [29, -69], [46, -50], [46, -36], [21, -30], [-9, -30]]); cut(w, "sky", 1.8); g.save(); g.clip(w); at(10, -55, 0.62, 0, () => bust(t, { cam: false })); g.restore()
        strip([-8, -19], [-12, -6], 2.8, "silver", 0.8); strip([22, -19], [26, -6], 2.8, "silver", 0.8); strip([-36, -5], [42, -5], 3.4, "silver", 1); g.save(); g.globalAlpha *= 0.26; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(4, -95, 80, 5, 0, 0, 7); g.fill(); g.restore(); const p = Math.cos(t * 26) * 78; strip([4 - p, -95], [4 + p, -95], 4, "night", 1); lens(4, -95, 4.4) }) },
    M(t, o) { // the magic carpet: night paper, a moon in the middle, stars along the border
      const wv = (u, v) => Math.sin(u * 3.5 - t * 5.4 + v * 0.7) * (2.4 + 2.6 * Math.abs(u)) - Math.max(0, u - 0.5) ** 2 * 78 + Math.max(0, -u - 0.62) ** 2 * 26
      const P = (u, v) => [u * 78 + (0.5 - v) * 15 - Math.max(0, u - 0.62) * 22, -13 + (v - 0.5) * 27 + wv(u, v)], hem = (v, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(a + (b - a) * i / n, v))
      const ring = (a, b, c, d) => [...hem(c, a, b), ...hem(d, b, a)], patch = (pts, tex) => bit(pts.map(([u, v]) => P(u, v)), tex), b = Math.sin(t * 2.4) * 3
      at(0, b, 1, 0, () => {
        for (const [e, k] of [[-1, -1], [1, 1]]) for (let i = 0; i < 8; i++) { const v = 0.05 + i * 0.128, p = P(e, v), w = Math.sin(t * 9 + i * 0.9) * 2.2; strip(p, k > 0 ? [p[0] + 6, p[1] - 9 + w] : [p[0] - 10, p[1] + 3 + w], 2.3, "paper", 0.5) }
        cut(ring(-1, 1, 0, 1), "night", 2.6); bit(ring(-0.95, 0.95, 0.07, 0.17), "paper"); bit(ring(-0.95, 0.95, 0.83, 0.93), "paper"); for (const e of [-0.95, 0.905]) patch([[e, 0.07], [e + 0.045, 0.07], [e + 0.045, 0.93], [e, 0.93]], "paper")
        for (let i = 0; i < 13; i++) { const u = -0.78 + i * 0.13; for (const v of [0.27, 0.73]) patch([[u - 0.034, v], [u, v - 0.075], [u + 0.034, v], [u, v + 0.075]], "silver") }
        for (const u of [-0.55, 0.55]) { patch([[u - 0.13, 0.5], [u, 0.36], [u + 0.13, 0.5], [u, 0.64]], "sweater"); patch([[u - 0.07, 0.5], [u, 0.43], [u + 0.07, 0.5], [u, 0.57]], "paper") }
        const seat = P(-0.04, 0.42), y = seat[1] - 1, limb = (p, q, w1, w2) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / d, z = (q[0] - p[0]) / d; cut([[p[0] + x * w1, p[1] + z * w1], [q[0] + x * w2, q[1] + z * w2], [q[0] - x * w2, q[1] - z * w2], [p[0] - x * w1, p[1] - z * w1]], "night", 1.3) }, shoe = (x, z, r, f) => at(x, z, 1, r, () => { if (f) g.scale(-1, 1); cut([[-5.5, -6], [3, -6.5], [5, -3], [11.5, -0.5], [12, 3], [-6, 3]], "leather", 1.3) })
        g.save(); g.globalAlpha *= 0.3; g.fillStyle = "#04090c"; g.beginPath(); g.ellipse(-2, y + 4, 34, 5.5, 0, 0, 7); g.fill(); g.restore()
        limb([4, y - 6], [25, y - 3], 6.6, 5.4); limb([25, y - 3], [1, y + 4], 5.2, 4); limb([-6, y - 6], [-27, y - 2], 6.6, 5.4); limb([-27, y - 2], [-1, y + 5], 5.2, 4); shoe(6, y + 4, 0.1); shoe(-9, y + 5, -0.1, true)
        at(-1, y - 45, 0.86, 0.06, () => { arm(SHR, [40, 19 + Math.sin(t * 5) * 3], -1, true); trunk(t, { wind: true }); face(t, { nod: Math.sin(t * 2.4) * 0.05 - 0.04 }); arm(SHL, [-33, 23 + Math.sin(t * 5 + 1) * 3], -1, false) }) }) },
    O(t) { // the balloon is his sweater
      const b = Math.sin(t * 1.7) * 4; at(0, b, 1, Math.sin(t * 1.1) * 0.03, () => { for (const x of [-15, 15]) strip([x, -40], [x * 1.9, -130], 1.6, "strap", 0.5); g.save(); g.globalAlpha *= 0.8 + Math.sin(t * 20) * 0.2; cut([[-6, -122], [0, -140], [6, -122], [0, -116]], "mustard", 1.4); g.restore()
        const p = path([[-27, -128], [-48, -156], [-61, -188], [-62, -212], [-50, -238], [-26, -255], [0, -260], [26, -255], [50, -238], [62, -212], [61, -188], [48, -156], [27, -128]]); cut(p, "sweater", 3); g.save(); g.clip(p); bit([[-20, -126], [-36, -170], [-37, -212], [-20, -262], [-6, -262], [-12, -212], [-12, -170], [-7, -126]], "teal"); bit([[20, -126], [36, -170], [37, -212], [20, -262], [6, -262], [12, -212], [12, -170], [7, -126]], "paper"); g.restore()
        at(0, -65, 0.8, 0, () => { bust(t); arm(SHL, [-27, -14 + Math.sin(t * 8) * 4], -1, false) }); cut([[-23, -28], [23, -28], [18, 1], [-18, 1]], "leather", 2); bit([[-22, -21], [22, -21], [21, -15], [-21, -15]], "strap") }) }
  }
  const turn = {}
  function draw(ctx, o) {
    if (!ok) return; g = ctx; const t = o.t || 0, want = o.dir < 0 ? -1 : 1, k = o.key || "a", q = turn[k] || (turn[k] = { d: want, t: -9 }); if (q.d !== want) { q.d = want; q.t = t } // he turns round like a sheet of paper
    const p = Math.min(1, Math.max(0, (t - q.t) / 0.26)), e = p * p * (3 - 2 * p), sx = -Math.cos(Math.PI * e) * want; turned = sx < 0 ? -1 : 1; g.save(); g.scale(Math.abs(sx) < 0.04 ? 0.04 * turned : sx, 1); if (o.tilt) g.rotate(o.tilt)
    const s = Math.floor(t * 14) / 14, r = RIDE[o.mode]; if (r) r(s, o)
    else if (o.film && o.cam === "4x5") { g.translate(-14, 0); fourfive(s, o.flash || 0); stand(s, o); g.lineCap = "round"; g.beginPath(); g.moveTo(8.5, -62); g.bezierCurveTo(16, -44, 40, -40, 54, -70); g.lineWidth = 2.6; g.strokeStyle = "#f8f4ec"; g.stroke(); g.lineWidth = 1.3; g.strokeStyle = "#1b1416"; g.stroke() } else stand(s, o); g.restore() }
  return { draw, rides: Object.keys(RIDE), air: { F: 1, H: 1, O: 1, M: 1 }, ok: false, ready: null }
})()

export default ME
