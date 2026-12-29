// Nebula sky pixels. Pure (no DOM, no three.js) so the identical maths runs in a Web Worker.
export interface RGB { r: number; g: number; b: number }
export interface NebulaJob { a: RGB; b: RGB; bandWarm: RGB; bandCool: RGB; m: number[]; seed: number; amount: number; W: number; H: number }
export function nebulaPixels({ a, b, bandWarm, bandCool, m, seed, amount, W, H }: NebulaJob) {
  const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v) }
  const vn = (x: number, y: number, z: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz)
    const l = (a0: number, b0: number, t: number) => a0 + (b0 - a0) * t
    return l(l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy), l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy), fz)
  }
  const fbm = (x: number, y: number, z: number, oct = 4) => { let amp = 0.5, sum = 0; for (let i = 0; i < oct; i++) { sum += amp * vn(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; amp *= 0.5 } return sum }
  const ss = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
  const data = new Uint8ClampedArray(W * H * 4)
  const enc = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lon = (i / W) * Math.PI * 2, lat = (0.5 - j / H) * Math.PI, dx = Math.cos(lat) * Math.cos(lon), dy = Math.sin(lat), dz = Math.cos(lat) * Math.sin(lon)
    const bx = m[0] * dx + m[4] * dy + m[8] * dz, by = m[1] * dx + m[5] * dy + m[9] * dz, bz = m[2] * dx + m[6] * dy + m[10] * dz
    const px = dx * 2.2 + seed, py = dy * 2.2 + seed * 0.37, pz = dz * 2.2 + seed * 0.71
    const d = fbm(px, py, pz), d2 = fbm(px * 1.7 + 5, py * 1.7 + 5, pz * 1.7 + 5)
    // Galactic band: luminous star clouds, a warm core lane and dark absorption lanes.
    const bandShape = Math.exp(-Math.pow(by / 0.21, 2)) * (0.72 + 0.28 * Math.sin(lon * 2.0 + seed))
    const cloudA = fbm(bx * 3.1 + seed * 0.3, by * 3.1 + 4.0, bz * 3.1 + 1.7)
    const cloudB = fbm(bx * 6.4 + 11.0, by * 6.4 + 2.0, bz * 6.4 + seed * 0.5)
    const dust = ss(0.48, 0.72, fbm(bx * 5.2 + 8.0, by * 5.2 + 1.0, bz * 5.2 + 4.0)) * bandShape
    const milky = bandShape * (0.22 + 0.78 * ss(0.32, 0.72, cloudA) * (0.55 + 0.45 * cloudB)) * (1.0 - 0.72 * dust)
    const warmMix = ss(0.35, 0.75, cloudB) * 0.35
    const bandR = bandWarm.r * (0.45 + 0.55 * warmMix) + bandCool.r * (0.55 - 0.55 * warmMix)
    const bandG = bandWarm.g * (0.45 + 0.55 * warmMix) + bandCool.g * (0.55 - 0.55 * warmMix)
    const bandB = bandWarm.b * (0.45 + 0.55 * warmMix) + bandCool.b * (0.55 - 0.55 * warmMix)
    const cloud = ss(0.44, 0.84, d) * ss(0.3, 0.8, d2)
    const k1 = cloud * amount * (0.55 + 0.55 * bandShape), k2 = Math.pow(ss(0.5, 0.9, d2), 2) * amount * 0.55
    const grain = (hash(dx * 71.3 + 1.0, dy * 53.1, dz * 47.7) - 0.5) * 0.0035
    const r = 0.0010 + bandR * milky * 0.12 + a.r * k1 + b.r * k2 + grain
    const g = 0.0022 + bandG * milky * 0.12 + a.g * k1 + b.g * k2 + grain
    const bl = 0.0055 + bandB * milky * 0.12 + a.b * k1 + b.b * k2 + grain
    const o = (j * W + i) * 4
    data[o] = enc(r); data[o + 1] = enc(g); data[o + 2] = enc(bl); data[o + 3] = 255
  }
  return data
}
