import { nebulaPixels, NebulaJob } from './nebulaPixels'
const ctx = self as unknown as { onmessage: (e: MessageEvent<{ key: string; job: NebulaJob }>) => void; postMessage: (m: unknown, t: Transferable[]) => void }
ctx.onmessage = e => { const data = nebulaPixels(e.data.job); ctx.postMessage({ key: e.data.key, data }, [data.buffer]) }
