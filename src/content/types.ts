// Language-aware content model. English is the default for new Neuralis lessons; Urdu remains an optional translation.
export type ContentLanguage = 'en' | 'ur'
export type ChapterKind = 'fundamentals' | 'concepts' | 'math' | 'advanced' | 'applications' | 'lab' | 'practice'
export interface Param { id: string; label: string; min: number; max: number; step: number; init: number }
export interface Series { name: string; pts: [number, number][]; kind?: 'line' | 'scatter' | 'bar'; dashed?: boolean }
export interface ChartSpec {
  title: string; xLabel: string; yLabel: string; caption: string
  series?: Series[]; params?: Param[]; build?: (p: Record<string, number>) => Series[]
  xMin?: number; xMax?: number; yMin?: number; yMax?: number; square?: boolean; xCats?: string[]
}
export interface QuizItem { q: string; options: string[]; correct: number; why: string }
export interface Exercise { q: string; level: 'basic' | 'intermediate' | 'challenge'; hint?: string; answer: string; value?: number; tol?: number; relTol?: number }
export type Block =
  | { t: 'p'; text: string }
  | { t: 'h3'; text: string }
  | { t: 'eq'; tex: string; label?: string }
  | { t: 'def'; term: string; text: string }
  | { t: 'note'; kind: 'info' | 'warn' | 'proof'; title: string; text: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'table'; caption: string; head: string[]; rows: string[][] }
  | { t: 'chart'; chart: ChartSpec }
  | { t: 'example'; title: string; problem: string; given: string[]; formula: string; steps: string[]; answer: string; interpretation: string }
  | { t: 'code'; lang: string; code: string; caption?: string }
  | { t: 'details'; summary: string; blocks: Block[] }
  | { t: 'quiz'; items: QuizItem[] }
  | { t: 'exercises'; items: Exercise[] }
  | { t: 'lab' }
  | { t: 'refs'; items: string[] }
  | { t: 'image'; src: string; alt: string; caption?: string }
  | { t: 'video'; src: string; title: string; caption?: string }
  | { t: 'pdf'; src: string; title: string; caption?: string }
  | { t: 'columns'; columns: { title?: string; blocks: Block[] }[] }
  | { t: 'motion'; effect: 'float' | 'pulse' | 'reveal'; blocks: Block[] }
export interface Chapter { id: string; title: string; kind: ChapterKind; blocks: Block[] }
export interface PlanetContent {
  id: string
  language?: ContentLanguage
  title?: string
  subtitle?: string
  /** Legacy Urdu fields are retained for existing translations; do not use them for new English-first lessons. */
  titleUr?: string
  subtitleUr?: string
  intro: string
  chapters: Chapter[]
}
export type ContentStatus = 'complete' | 'partial'
