/*
 * Runs Maia-3 (CSSLab, University of Toronto) in a Web Worker for the
 * "Play Justin" game. Adapted from maia-platform-frontend's
 * public/maia-worker.js. GPL-3.0-or-later.
 *
 * Messages in:  { type: 'init', base }   { type: 'infer', id, tokens, eloSelf, eloOppo }
 * Messages out: { type: 'progress', progress }  { type: 'ready' }
 *               { type: 'result', id, logits }  { type: 'error', message, id? }
 */

// ONNX Runtime reserves a shared memory that may grow to 4 GB, which iPhones
// refuse after a reload. Cap it, as maia-platform-frontend does.
const MAX_MEMORY_PAGES = 4096
const NativeMemory = WebAssembly.Memory
WebAssembly.Memory = function Memory(descriptor) {
  return new NativeMemory(
    descriptor && descriptor.shared && descriptor.maximum > MAX_MEMORY_PAGES
      ? { ...descriptor, maximum: MAX_MEMORY_PAGES }
      : descriptor,
  )
}
WebAssembly.Memory.prototype = NativeMemory.prototype

let session = null

// The model's size, for progress when the server reports a compressed length.
const MODEL_BYTES = 24899594

async function download(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('model ' + res.status)
  if (!res.body) return new Uint8Array(await res.arrayBuffer())
  const reader = res.body.getReader()
  const chunks = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    got += value.length
    postMessage({ type: 'progress', progress: Math.min(0.99, got / MODEL_BYTES) })
  }
  const out = new Uint8Array(got)
  let o = 0
  for (const c of chunks) { out.set(c, o); o += c.length }
  return out
}

self.onmessage = async (e) => {
  const msg = e.data
  try {
    if (msg.type === 'init') {
      importScripts(msg.base + 'ort/ort.wasm.min.js')
      const ORT = self.ort
      ORT.env.wasm.wasmPaths = msg.base + 'ort/'
      ORT.env.wasm.numThreads = 1
      const model = await download(msg.base + 'maia3-int8.onnx')
      session = await ORT.InferenceSession.create(model, {
        graphOptimizationLevel: 'basic',
      })
      postMessage({ type: 'ready' })
    } else if (msg.type === 'infer') {
      const ORT = self.ort
      const feeds = {
        tokens: new ORT.Tensor('float32', new Float32Array(msg.tokens), [1, 64, 12]),
        elo_self: new ORT.Tensor('float32', new Float32Array([msg.eloSelf]), [1]),
        elo_oppo: new ORT.Tensor('float32', new Float32Array([msg.eloOppo]), [1]),
      }
      const out = await session.run(feeds)
      const logits = new Float32Array(out.logits_move.data)
      postMessage({ type: 'result', id: msg.id, logits: logits.buffer }, [logits.buffer])
    }
  } catch (err) {
    postMessage({ type: 'error', message: String(err && err.message || err), id: msg.id })
  }
}
