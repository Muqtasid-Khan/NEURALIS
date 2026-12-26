import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'face-demo', language: 'en', title: 'Face Detection Demonstrator', subtitle: 'Scanning windows and score maps', intro: 'A companion to the Face Detection planet: inspect every window one at a time.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [p('Objectives: index windows and read a score map. Prerequisite: the Face Detection planet.'), p('Scanning turns detection into many small classification questions.')] },
 { id: 'math', title: 'Indexing and cost', kind: 'math', blocks: [
  e('Window index to position, with C columns', r`x=i\bmod C,\qquad y=\lfloor i/C\rfloor`),
  p('For stride 1 there are $(W-w+1)(H-w+1)$ positions. Summing each window directly costs $O(w^2)$ per position; an integral image makes each rectangle sum constant time.'),
  e('Contrast score', r`s=(\bar I_{cheek}-\bar I_{eye})+(\bar I_{bridge}-\bar I_{side})`),
  p('It assumes an upright pattern at exactly this size.')] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'Locate window 135', problem: 'The image is 40 by 24 and the window 8 by 8.', given: ['C = 33'], formula: r`i=yC+x`, steps: ['135 = 4 × 33 + 3', 'x = 3 and y = 4', 'This is the first ideal pattern'], answer: '(3, 4), score 0.825 without noise', interpretation: 'The score map is bright there.' },
  { t: 'chart', chart: { title: 'Windows against window size', xLabel: 'window side', yLabel: 'positions', caption: 'For a 40 by 24 image, stride 1.', series: [{ name: 'positions', pts: [8, 12, 16, 20, 24].map((w): [number, number] => [w, (41 - w) * (25 - w)]) }] } }] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [p('One scale, two hand-written features and a schematic image cannot handle pose, lighting or real variety. The same scanning idea appears in classical object and defect detection.')] },
 lab('Step through window numbers and add noise. Compare the live score with the map.'),
 practice('The score map has one value per', ['pixel', 'window position', 'face'], 1, 'Each position is scored once.', 'How many positions has a 16 × 16 window?', '25 × 9 = 225.', ['Viola, P. and Jones, M. (2001). Rapid object detection using a boosted cascade of simple features. CVPR 2001.']) ] }
export default content
