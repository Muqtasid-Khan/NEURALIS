// Bakes the nebula sky off the main thread and caches it, so entering a scene never freezes input.
import * as THREE from 'three'
import { nebulaPixels, NebulaJob } from './nebulaPixels'
import { BAND_TILT } from './bandTilt'

type Data = Uint8ClampedArray
const done = new Map<string, Data>(), waiting = new Map<string, { job: NebulaJob; fns: ((d: Data) => void)[] }>()
let worker: Worker | null | undefined
const rgb = (c: string) => { const { r, g, b } = new THREE.Color(c); return { r, g, b } }
const keyOf = (a: string, b: string, seed: number, amount: number, W: number) => [a, b, seed, amount, W].join('|')

function finish(key: string, data: Data) {
  done.set(key, data); if (done.size > 12) done.delete(done.keys().next().value!)
  waiting.get(key)?.fns.forEach(f => f(data)); waiting.delete(key)
}
function getWorker() {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL('./nebula.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ key: string; data: Data }>) => finish(e.data.key, e.data.data)
    worker.onerror = () => { worker?.terminate(); worker = null; [...waiting].forEach(([k, w]) => finish(k, nebulaPixels(w.job))) }
  } catch { worker = null }
  return worker
}
function request(a: string, b: string, seed: number, amount: number, W: number, fn?: (d: Data) => void) {
  const key = keyOf(a, b, seed, amount, W), hit = done.get(key)
  if (hit) { fn?.(hit); return }
  const pending = waiting.get(key)
  if (pending) { if (fn) pending.fns.push(fn); return }
  const job: NebulaJob = { a: rgb(a), b: rgb(b), bandWarm: rgb('#b9b2a8'), bandCool: rgb('#7f9ed6'), m: new THREE.Matrix4().makeRotationFromEuler(BAND_TILT).elements, seed, amount, W, H: W / 2 }
  waiting.set(key, { job, fns: fn ? [fn] : [] })
  const w = getWorker()
  if (w) w.postMessage({ key, job }); else finish(key, nebulaPixels(job))
}
/** Start baking before the scene that needs it mounts. */
export const prebakeNebula = (a: string, b: string, seed: number, amount: number, W: number) => request(a, b, seed, amount, W)

/** A canvas texture holding deep-space black until fillNebula paints it (immediately when already cached). */
export function nebulaTexture(a: string, b: string, seed: number, amount: number, W: number) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = W / 2
  const ctx = cv.getContext('2d')
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4
  const hit = done.get(keyOf(a, b, seed, amount, W))
  if (ctx) { if (hit) paint(ctx, hit, W); else { ctx.fillStyle = '#030811'; ctx.fillRect(0, 0, W, W / 2) } }
  return tex
}
function paint(ctx: CanvasRenderingContext2D, data: Data, W: number) { const img = ctx.createImageData(W, W / 2); img.data.set(data); ctx.putImageData(img, 0, 0) }
export function fillNebula(tex: THREE.CanvasTexture, a: string, b: string, seed: number, amount: number, W: number) {
  let dead = false
  request(a, b, seed, amount, W, data => { const ctx = (tex.image as HTMLCanvasElement).getContext('2d'); if (!dead && ctx) { paint(ctx, data, W); tex.needsUpdate = true } })
  return () => { dead = true }
}
