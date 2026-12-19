// Maia-3 inputs and outputs, ported from CSSLab/maia-platform-frontend
// (src/lib/engine/tensor.ts and maia.ts). GPL-3.0-or-later.
import { Chess } from 'chess.js'
import MOVES from '../data/all_moves_maia3.json'

const PIECES = 'PNBRQKpnbrqk'
const REVERSED = Object.fromEntries(Object.entries(MOVES).map(([u, i]) => [i, u]))

const mirrorSquare = (s) => s[0] + (9 - Number(s[1]))
export const mirrorMove = (u) => mirrorSquare(u.slice(0, 2)) + mirrorSquare(u.slice(2, 4)) + u.slice(4)

export function mirrorFen(fen) {
  const [pos, turn, castling, ep, half, full] = fen.split(' ')
  const swapCase = (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())
  const ranks = pos.split('/').reverse().map((r) => r.replace(/[a-z]/gi, swapCase))
  let rights = '-'
  if (castling !== '-') {
    const swapped = new Set(castling.split('').map(swapCase))
    rights = ['K', 'Q', 'k', 'q'].filter((x) => swapped.has(x)).join('') || '-'
  }
  return [ranks.join('/'), turn === 'w' ? 'b' : 'w', rights, ep === '-' ? '-' : mirrorSquare(ep), half, full].join(' ')
}

// Board tokens (64 squares x 12 piece channels, white's point of view) and
// the legal moves as indexes into Maia-3's 4352-move list.
export function encode(fen) {
  const black = fen.split(' ')[1] === 'b'
  const f = black ? mirrorFen(fen) : fen
  const tokens = new Float32Array(64 * 12)
  const rows = f.split(' ')[0].split('/')
  for (let r = 0; r < 8; r++) {
    const row = 7 - r
    let file = 0
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) file += Number(ch)
      else {
        tokens[(row * 8 + file) * 12 + PIECES.indexOf(ch)] = 1
        file++
      }
    }
  }
  const legal = []
  for (const m of new Chess(f).moves({ verbose: true })) {
    const i = MOVES[m.from + m.to + (m.promotion || '')]
    if (i !== undefined) legal.push(i)
  }
  return { tokens, legal, black }
}

// Move probabilities (UCI, from the real board's point of view).
export function decode(logits, legal, black) {
  const vals = legal.map((i) => logits[i])
  const max = Math.max(...vals)
  const exps = vals.map((v) => Math.exp(v - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  const probs = {}
  legal.forEach((i, k) => {
    const u = REVERSED[i]
    probs[black ? mirrorMove(u) : u] = exps[k] / sum
  })
  return probs
}
