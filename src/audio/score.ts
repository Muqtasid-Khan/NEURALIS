import { GALAXIES } from '../data/universe'
export type Lead = 'piano' | 'bell' | 'harp' | 'flute' | 'strings' | 'glass' | 'mallet' | 'horn'
export interface Note { step: number; midi: number; length: number }
export interface Score { id: string; galaxy: number; index: number; bpm: number; root: number; chords: number[][]; melody: Note[][]; arp: number[]; lead: Lead; pad: OscillatorType; echo: number; cutoff: number }

const MODES = [[0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 10]]
const PROGRESSIONS = [[0, 4, 5, 3], [0, 5, 2, 6], [0, 3, 0, 4], [0, 2, 3, 1], [5, 3, 0, 4], [0, 1, 0, 6], [0, 6, 3, 4], [0, 3, 5, 4]]
const LEADS: Lead[] = ['piano', 'bell', 'harp', 'flute', 'strings', 'glass', 'mallet', 'horn']
const ARPS = [[0, 4, 8, 12], [0, 3, 6, 8, 11, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 6, 10], [0, 3, 7, 10, 12], [2, 6, 10, 14], [0, 5, 8, 13]]
const CHARACTER: [RegExp, Partial<Pick<Score, 'bpm' | 'arp' | 'lead' | 'echo'>>][] = [
  [/neural|network|animation/, { arp: [0, 2, 3, 6, 8, 10, 11, 14], lead: 'glass' }],
  [/probab|bayes|statist|random/, { arp: [0, 5, 11], lead: 'mallet', echo: 0.42 }],
  [/optimi|gradient|gd-|learning-rate/, { arp: [0, 2, 4, 6, 8, 10, 12, 14], lead: 'harp' }],
  [/algebra|calculus|eigen|vectors|geometry|manifold/, { bpm: 52, arp: [0, 8], lead: 'strings' }],
  [/cluster|k-means|pca|dimred/, { arp: [0, 3, 6, 9, 12], lead: 'bell' }],
  [/fmcg|demand|replenishment/, { bpm: 72, arp: [0, 4, 7, 10, 12], lead: 'piano', echo: 0.16 }],
  [/predictive-maintenance|equipment-health/, { bpm: 64, arp: [0, 3, 8, 11], lead: 'strings', echo: 0.24 }],
]
function seeded(text: string) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5) >>> 0; return h / 4294967296 }
}
export const PLANET_IDS = GALAXIES.flatMap(g => g.planets.map(p => p.id))
export function planetScore(id: string): Score | null {
  const galaxy = GALAXIES.findIndex(g => g.planets.some(p => p.id === id)); if (galaxy < 0) return null
  const index = PLANET_IDS.indexOf(id), r = seeded(id), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const mode = MODES[(galaxy + (r() < 0.3 ? 1 : 0)) % MODES.length], root = 45 + ((index * 5) % 12)
  const degree = (d: number) => root + mode[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)
  const progression = PROGRESSIONS[(index + galaxy) % PROGRESSIONS.length]
  const chords = progression.map(d => [degree(d), degree(d + 2), degree(d + 4), ...(r() < 0.5 ? [degree(d + 6)] : [])])
  const rhythm = pick([[0, 4, 8], [0, 6, 8, 12], [0, 3, 6, 12], [2, 8, 10, 14], [0, 8, 11], [0, 4, 6, 10, 12]])
  let at = pick([0, 2, 4])
  const motif = [0, 1].map(() => rhythm.map(() => (at = Math.max(-2, Math.min(9, at + pick([-2, -1, 1, 2, 3, -3]))))))
  const melody = progression.map((d, bar) => rhythm.map((step, k) => {
    let n = motif[bar % 2][k] + (bar === 2 ? 2 : 0)
    if (k === 0) n = d + pick([0, 2, 4])
    if (bar === 3 && k === rhythm.length - 1) n = 0
    return { step, midi: degree(n) + 24, length: (rhythm[k + 1] ?? 16) - step }
  }))
  const base: Score = { id, galaxy, index, bpm: 56 + ((index * 7) % 29), root, chords, melody, arp: ARPS[(index * 3) % ARPS.length], lead: LEADS[(index + galaxy * 3) % LEADS.length], pad: pick<OscillatorType>(['sine', 'triangle', 'sawtooth']), echo: 0.18 + r() * 0.22, cutoff: 700 + Math.floor(r() * 1400) }
  return { ...base, ...CHARACTER.find(c => c[0].test(id))?.[1] }
}
