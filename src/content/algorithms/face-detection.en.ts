import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'face-detection', language: 'en', title: 'Face Detection', subtitle: 'Sliding windows, contrast features and thresholds', intro: 'Locate face-like regions. Detection finds where a face is; recognition, identifying whose it is, is not covered.', chapters: [
 { id: 'idea', title: 'Candidate windows', kind: 'fundamentals', blocks: [
  p('Objectives: count candidate windows, compute a feature score, apply a threshold and remove duplicates. Prerequisites: averages and coordinates.'),
  e('Windows of side w with stride s in a W by H image', r`N=\Big(\Big\lfloor\tfrac{W-w}{s}\Big\rfloor+1\Big)\Big(\Big\lfloor\tfrac{H-w}{s}\Big\rfloor+1\Big)`),
  p('Real systems also search several scales. The demonstration uses one size.') ] },
 { id: 'math', title: 'Features and overlap', kind: 'math', blocks: [
  p('A contrast feature subtracts the mean brightness of one region from another, so adding a constant to every pixel cancels out. An integral image $I(x,y)$, the sum above and left, gives any rectangle sum from four lookups. The lab sums pixels directly.'),
  e('Rectangle sum and intersection over union', r`S=I_D-I_B-I_C+I_A,\qquad\mathrm{IoU}=\frac{|A\cap B|}{|A\cup B|}`),
  p('Non-maximum suppression keeps the best box and discards boxes overlapping it by more than a limit. Lowering the threshold can only add candidates, raising recall at the risk of false positives.') ] },
 { id: 'examples', title: 'Worked examples and visuals', kind: 'concepts', blocks: [
  { t: 'example', title: 'Score the ideal pattern', problem: 'Cheek mean 0.8, eye-row mean 0.475, bridge 0.7, eyes 0.2.', given: ['noise-free values'], formula: r`(c-e)+(b-y)`, steps: ['0.8 - 0.475 = 0.325', '0.7 - 0.2 = 0.5'], answer: 'score 0.825', interpretation: 'A plain dark bar has no bridge contrast and scores only 0.4.' },
  { t: 'example', title: 'Overlap', problem: 'Two 8 by 8 boxes are shifted 2 pixels sideways.', given: ['areas 64'], formula: r`|A\cap B|/|A\cup B|`, steps: ['Intersection 6 × 8 = 48', 'Union 64 + 64 - 48 = 80'], answer: 'IoU = 0.6', interpretation: 'Above the 0.3 limit, so one is suppressed.' },
  { t: 'chart', chart: { title: 'Scores of two patterns', xLabel: 'pattern (1 face, 2 bar)', yLabel: 'score', caption: 'A threshold between 0.4 and 0.825 separates these noise-free windows.', yMin: 0, series: [{ name: 'score', kind: 'bar', pts: [[1, 0.825], [2, 0.4]] }] } },
  p('Viola and Jones combined many such features with boosting and a rejection cascade, learned from data. This demonstration has two hand-written features and no training. Real detectors need testing across lighting, pose and demographic groups.') ] },
 lab('Change threshold and noise, then watch candidates and boxes.'),
 practice('Lowering the threshold', ['removes candidates', 'can only add candidates', 'trains the model'], 1, 'Every earlier score still passes.', 'How many 8×8 windows fit a 40×24 image at stride 1?', '33 × 17 = 561.', ['Viola, P. and Jones, M. (2001). Rapid object detection using a boosted cascade of simple features. CVPR 2001. https://doi.org/10.1109/CVPR.2001.990517']) ] }
export default content
