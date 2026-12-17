// Heartbeat envelope: rest -> expansion -> slight contraction -> second subtle pulse -> rest.
// Pure function so it can be unit-tested. t in seconds since hover began; repeats every `period`.
const bump = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2))
export function heartbeat(t: number, period = 1.25): number {
  const u = ((t % period) + period) % period
  return 0.1 * bump(u, 0.16, 0.08) - 0.025 * bump(u, 0.34, 0.06) + 0.05 * bump(u, 0.5, 0.07)
}
export const HOVER_SCALE = 1.18
