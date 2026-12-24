// Pure TypeScript kernels for the Batch 8a Data Science planets:
//   acquisition    - CSV parsing, header normalisation, type inference, deduplication, FNV-1a integrity checks
//   scraping       - robots.txt parsing/matching, HTML link and element extraction, URL resolution, crawl timing
//   representation - one-hot / dummy / ordinal encodings, design matrices, standardisation, CSR sparsity, tensor strides
//   exploration    - type-7 quantiles, histograms, skewness, rank correlation, KDE/ECDF, Anscombe's quartet
// Every function is deterministic and is exercised directly by the guide prose, the laboratories and the unit tests.
import { pearson } from './foundations'

/* ------------------------------------------------------------------ *
 * Data acquisition
 * ------------------------------------------------------------------ */

export interface CsvTable { header: string[]; rows: string[][] }

/** RFC 4180-style parser: quoted fields, doubled quotes, embedded delimiters/newlines, CRLF or LF, optional BOM. Blank lines are skipped. */
export function parseCsv(text: string, delimiter = ','): CsvTable {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  const n = src.length
  const endField = () => { row.push(field); field = '' }
  const endRow = () => { endField(); if (!(row.length === 1 && row[0] === '')) rows.push(row); row = [] }
  while (i < n) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue }
        inQuotes = false; i++; continue
      }
      field += ch; i++; continue
    }
    if (ch === '"' && field === '') { inQuotes = true; i++; continue }
    if (ch === delimiter) { endField(); i++; continue }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      endRow(); i++; continue
    }
    field += ch; i++
  }
  if (inQuotes) throw new RangeError('unterminated quoted field in CSV input')
  if (field !== '' || row.length > 0) endRow()
  if (!rows.length) return { header: [], rows: [] }
  const [header, ...data] = rows
  return { header, rows: data }
}

/** Quote one CSV field only when necessary (delimiter, quote, newline or outer whitespace). */
export function csvEscape(field: string, delimiter = ','): string {
  const needs = field.includes(delimiter) || field.includes('"') || field.includes('\n') || field.includes('\r') || /^\s|\s$/.test(field)
  return needs ? '"' + field.replace(/"/g, '""') + '"' : field
}

export function toCsv(header: string[], rows: string[][], delimiter = ','): string {
  return [header, ...rows].map(r => r.map(f => csvEscape(f, delimiter)).join(delimiter)).join('\r\n') + '\r\n'
}

export const MISSING_TOKENS = ['', 'na', 'n/a', 'nan', 'null', '?']

export function isMissing(v: string, tokens: string[] = MISSING_TOKENS): boolean {
  return tokens.includes(v.trim().toLowerCase())
}

export type ColumnType = 'integer' | 'number' | 'boolean' | 'date' | 'string' | 'empty'

const INT_RE = /^[+-]?\d+$/
const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/

/** True only for a real calendar date in strict ISO 8601 form YYYY-MM-DD. */
export function isIsoDate(v: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim())
  if (!m) return false
  const y = +m[1], mo = +m[2], d = +m[3]
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false
  const dt = new Date(Date.UTC(y, mo - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d
}

/** Infer a column type from its non-missing cells. Order matters: integer before number, number before boolean/date/string. */
export function inferColumnType(values: string[], tokens: string[] = MISSING_TOKENS): ColumnType {
  const present = values.map(v => v.trim()).filter(v => !isMissing(v, tokens))
  if (!present.length) return 'empty'
  if (present.every(v => INT_RE.test(v))) return 'integer'
  if (present.every(v => NUM_RE.test(v))) return 'number'
  if (present.every(v => /^(true|false)$/i.test(v))) return 'boolean'
  if (present.every(isIsoDate)) return 'date'
  return 'string'
}

/** Trim, lower-case, snake-case and de-duplicate column names so that every header is a unique identifier. */
export function normaliseHeader(header: string[]): string[] {
  const used = new Set<string>()
  return header.map((h, i) => {
    const base = h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'col_' + (i + 1)
    let name = base, k = 2
    while (used.has(name)) name = `${base}_${k++}`
    used.add(name)
    return name
  })
}

export function column(table: CsvTable, name: string): string[] {
  const j = table.header.indexOf(name)
  if (j < 0) throw new RangeError('unknown column: ' + name)
  return table.rows.map(r => r[j] ?? '')
}

export function validateTable(table: CsvTable): { ok: boolean; badRows: number[] } {
  const w = table.header.length
  const badRows: number[] = []
  table.rows.forEach((r, i) => { if (r.length !== w) badRows.push(i) })
  return { ok: badRows.length === 0 && w > 0, badRows }
}

export function missingRate(values: string[], tokens: string[] = MISSING_TOKENS): number {
  return values.length ? values.filter(v => isMissing(v, tokens)).length / values.length : 0
}

export interface DedupeResult { header: string[]; rows: string[][]; dropped: number[]; conflicts: number[] }

/** Keep the first row for each key; report the 0-based data-row indices that were dropped and which of them disagreed with the first occurrence. */
export function dedupeRows(table: CsvTable, keyCols: string[]): DedupeResult {
  const idx = keyCols.map(k => {
    const j = table.header.indexOf(k)
    if (j < 0) throw new RangeError('unknown key column: ' + k)
    return j
  })
  const first = new Map<string, number>()
  const rows: string[][] = []
  const dropped: number[] = []
  const conflicts: number[] = []
  table.rows.forEach((row, i) => {
    const key = idx.map(j => row[j] ?? '').join('\u0000')
    const prevIndex = first.get(key)
    if (prevIndex === undefined) { first.set(key, i); rows.push(row); return }
    dropped.push(i)
    const prev = table.rows[prevIndex]
    if (row.length !== prev.length || row.some((v, j) => v !== prev[j])) conflicts.push(i)
  })
  return { header: table.header, rows, dropped, conflicts }
}

/** FNV-1a 32-bit hash of a byte array (offset basis 2166136261, prime 16777619). */
export function fnv1a32(bytes: Uint8Array): number {
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}

export function fnv1aHex(text: string): string {
  return fnv1a32(new TextEncoder().encode(text)).toString(16).padStart(8, '0')
}

export function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length
}

/** A synthetic air-quality export with deliberate acquisition quirks: BOM, padded header, quoted comma, doubled quotes, missing tokens, an exact duplicate row and a conflicting repeated id. */
export const SENSOR_CSV = [
  '\uFEFF id ,Site,pm2_5,temp_c,recorded_at,notes',
  '1,"Lahore, Punjab",42.5,31.2,2024-03-01,calm',
  '2,Karachi,NA,29.8,2024-03-01,',
  '3,Multan,"38.0",33.5,2024-03-01,"haze; ""AQI 142"""',
  '4,Quetta,18.2,,2024-03-01,windy',
  '5,Peshawar,55.1,27.4,2024-03-02,null',
  '6,Islamabad,31.7,24.0,2024-03-02,clear',
  '7,Lahore,60.4,30.1,2024-03-02,haze',
  '3,Multan,"38.0",33.5,2024-03-01,"haze; ""AQI 142"""',
  '8,Karachi,47.9,30.5,2024-03-02,',
  '9,Multan,29.3,32.0,2024-03-02,clear',
  '7,Lahore,64.8,30.6,2024-03-02,haze',
  '10,Quetta,20.1,15.3,2024-03-02,snow',
].join('\n') + '\n'

/* ------------------------------------------------------------------ *
 * Web scraping
 * ------------------------------------------------------------------ */

export interface RobotsRule { allow: boolean; pattern: string }
export interface RobotsRules { agent: string; rules: RobotsRule[]; crawlDelay: number | null; sitemaps: string[] }

interface RobotsGroup { agents: string[]; rules: RobotsRule[]; crawlDelay: number | null }

function parseRobotsGroups(text: string): { groups: RobotsGroup[]; sitemaps: string[] } {
  const groups: RobotsGroup[] = []
  const sitemaps: string[] = []
  let current: RobotsGroup | null = null
  let lastWasAgent = false
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    if (!line) continue
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (key === 'user-agent') {
      if (!current || !lastWasAgent) { current = { agents: [], rules: [], crawlDelay: null }; groups.push(current) }
      current.agents.push(value.toLowerCase())
      lastWasAgent = true
    } else if (key === 'allow' || key === 'disallow') {
      if (current) current.rules.push({ allow: key === 'allow', pattern: value })
      lastWasAgent = false
    } else if (key === 'crawl-delay') {
      const v = Number(value)
      if (current && Number.isFinite(v) && v >= 0) current.crawlDelay = v
      lastWasAgent = false
    } else if (key === 'sitemap') {
      if (value) sitemaps.push(value)
      lastWasAgent = false
    } else {
      lastWasAgent = false
    }
  }
  return { groups, sitemaps }
}

/** Select the rules that apply to a user-agent string: matching product-token groups if any exist, otherwise the '*' group. */
export function parseRobots(text: string, userAgent = '*'): RobotsRules {
  const { groups, sitemaps } = parseRobotsGroups(text)
  const product = userAgent.split('/')[0].trim().toLowerCase()
  const specific = product && product !== '*' ? groups.filter(g => g.agents.some(a => a !== '*' && (a === product || product.startsWith(a)))) : []
  const chosen = specific.length ? specific : groups.filter(g => g.agents.includes('*'))
  const rules: RobotsRule[] = []
  let crawlDelay: number | null = null
  for (const g of chosen) {
    rules.push(...g.rules)
    if (crawlDelay === null && g.crawlDelay !== null) crawlDelay = g.crawlDelay
  }
  return { agent: specific.length ? product : '*', rules, crawlDelay, sitemaps }
}

function robotsPatternMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$')
  const body = anchored ? pattern.slice(0, -1) : pattern
  const re = body.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')
  return new RegExp('^' + re + (anchored ? '$' : '')).test(path)
}

/** Longest-match-wins evaluation of robots.txt rules; ties are resolved in favour of Allow. No matching rule means allowed. */
export function robotsAllows(rules: RobotsRules, path: string): boolean {
  const clean = path.startsWith('/') ? path : '/' + path
  let best = -1
  let allowed = true
  for (const r of rules.rules) {
    if (r.pattern === '') continue
    if (!robotsPatternMatches(r.pattern, clean)) continue
    const len = r.pattern.length
    if (len > best || (len === best && r.allow)) { best = len; allowed = r.allow }
  }
  return best < 0 ? true : allowed
}

/** Which rule decided the verdict for a path (for explanations), or null when no rule matched. */
export function robotsDecidingRule(rules: RobotsRules, path: string): RobotsRule | null {
  const clean = path.startsWith('/') ? path : '/' + path
  let best: RobotsRule | null = null
  for (const r of rules.rules) {
    if (r.pattern === '' || !robotsPatternMatches(r.pattern, clean)) continue
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow && !best.allow)) best = r
  }
  return best
}

export function parseSitemap(xml: string): string[] {
  const out: string[] = []
  for (const m of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) out.push(decodeEntities(m[1]))
  return out
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? m
  })
}

export function stripTags(html: string): string { return html.replace(/<[^>]*>/g, '') }

export function htmlText(html: string): string {
  return decodeEntities(stripTags(html)).replace(/\s+/g, ' ').trim()
}

function parseAttrs(attrText: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  for (const m of attrText.matchAll(re)) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '')
  return attrs
}

/** Resolve a possibly relative href against a base URL; fragments are dropped and only http(s) URLs are returned. */
export function resolveUrl(base: string, href: string): string {
  try {
    const u = new URL(href.trim(), base)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return ''
    u.hash = ''
    return u.href
  } catch { return '' }
}

export interface Link { href: string; text: string }

export function extractLinks(html: string, base: string): Link[] {
  const out: Link[] = []
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const raw = parseAttrs(m[1]).href
    if (!raw) continue
    const href = resolveUrl(base, raw)
    if (href) out.push({ href, text: htmlText(m[2]) })
  }
  return out
}

export interface Element { tag: string; attrs: Record<string, string>; inner: string; text: string }

/** Flat (non-nested) element extraction by tag name and optional class token. Suitable for well-formed fragments, not arbitrary pages. */
export function selectElements(html: string, tag: string, className?: string): Element[] {
  const out: Element[] = []
  const re = new RegExp(`<(${tag})\\b([^>]*)>([\\s\\S]*?)<\\/\\1\\s*>`, 'gi')
  for (const m of html.matchAll(re)) {
    const attrs = parseAttrs(m[2])
    if (className && !(attrs.class ?? '').split(/\s+/).includes(className)) continue
    out.push({ tag: m[1].toLowerCase(), attrs, inner: m[3], text: htmlText(m[3]) })
  }
  return out
}

/** Synthetic catalogue page used by the scraping guide and lab. All URLs point at example.org and no network access is needed. */
export const CATALOGUE_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Synthetic Book Catalogue - Page 1</title></head>
<body>
<h1>Book catalogue</h1>
<ul class="catalogue">
  <li class="item" data-id="1"><a class="title" href="/books/1">Deep Learning</a><span class="price">$62.50</span><span class="stock">in stock</span></li>
  <li class="item" data-id="2"><a class="title" href="/books/2">Data-Intensive Applications &amp; Design</a><span class="price">$48.00</span><span class="stock">in stock</span></li>
  <li class="item" data-id="3"><a class="title" href="books/3?ref=list">Statistical Rethinking</a><span class="price">$55.00</span><span class="stock">out of stock</span></li>
  <li class="item" data-id="4"><a class="title" href="https://example.org/books/4">The Grammar of Graphics</a><span class="price">$71.20</span><span class="stock">in stock</span></li>
  <li class="item" data-id="5"><a class="title" href="/books/5">Exploratory Data Analysis</a><span class="price">$39.90</span><span class="stock">in stock</span></li>
</ul>
<p class="note">Prices in USD, synthetic catalogue used for teaching.</p>
<footer><a href="/about">About</a> <a href="/admin/panel">Staff</a></footer>
</body></html>`

export const CATALOGUE_BASE = 'https://example.org/catalogue/page1.html'

/** Synthetic robots.txt: a '*' group with allow/disallow rules, wildcards and a crawl delay, plus a named group with no restrictions. */
export const ROBOTS_TXT = [
  '# robots.txt for the synthetic catalogue used in the Scraping planet',
  'User-agent: *',
  'Disallow: /admin/',
  'Disallow: /cart',
  'Disallow: /search?q=',
  'Disallow: /*.pdf$',
  'Disallow: /catalogue/private/',
  'Allow: /catalogue/',
  'Allow: /catalogue/special/',
  'Crawl-delay: 2',
  '',
  'User-agent: AggressiveBot',
  'Disallow:',
  '',
  'Sitemap: https://example.org/sitemap.xml',
].join('\n') + '\n'

/** Wall-clock seconds for a sequential crawl: n pages each costing latency, with a politeness delay between consecutive requests. */
export function crawlSeconds(pages: number, delayMs: number, latencyMs: number): number {
  if (pages <= 0) return 0
  return (pages * latencyMs + Math.max(0, pages - 1) * delayMs) / 1000
}

/** Exponential backoff delays (ms) for retry k = 0..retries-1, capped at capMs. */
export function backoffSchedule(retries: number, baseMs: number, capMs: number): number[] {
  const out: number[] = []
  for (let k = 0; k < retries; k++) out.push(Math.min(capMs, baseMs * 2 ** k))
  return out
}

export function prf1(tp: number, fp: number, fn: number): { precision: number; recall: number; f1: number } {
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0
  return { precision, recall, f1 }
}

/* ------------------------------------------------------------------ *
 * Data representation
 * ------------------------------------------------------------------ */

export interface Encoding { categories: (string | number)[]; matrix: number[][] }

/** One-hot encoding. Categories default to the sorted unique values; an unseen value raises RangeError. */
export function oneHot(values: (string | number)[], categories?: (string | number)[]): Encoding {
  let cats: (string | number)[]
  if (categories) cats = [...categories]
  else {
    cats = Array.from(new Set(values))
    cats.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))))
  }
  const pos = new Map(cats.map((c, i) => [c, i] as const))
  const matrix = values.map(v => {
    const j = pos.get(v)
    if (j === undefined) throw new RangeError('unknown category: ' + String(v))
    const row = new Array(cats.length).fill(0)
    row[j] = 1
    return row
  })
  return { categories: cats, matrix }
}

/** Dummy (k - 1) encoding: one reference category is dropped so that the indicators are not collinear with an intercept. */
export function dummyEncode(values: (string | number)[], reference?: string | number): Encoding {
  const full = oneHot(values)
  const ref = reference === undefined ? full.categories[0] : reference
  const keep = full.categories.map((c, i) => (c === ref ? -1 : i)).filter(i => i >= 0)
  if (keep.length === full.categories.length) throw new RangeError('unknown reference category: ' + String(ref))
  return { categories: keep.map(i => full.categories[i]), matrix: full.matrix.map(r => keep.map(i => r[i])) }
}

export function ordinalEncode(values: string[], order: string[]): number[] {
  return values.map(v => {
    const i = order.indexOf(v)
    if (i < 0) throw new RangeError('unknown category: ' + v)
    return i
  })
}

export function designMatrix(X: number[][], intercept = true): number[][] {
  if (!X.length) return []
  const d = X[0].length
  if (X.some(r => r.length !== d)) throw new RangeError('ragged feature matrix')
  return X.map(r => (intercept ? [1, ...r] : [...r]))
}

/** Column-wise z-score standardisation with the sample standard deviation (n - 1); constant columns map to 0. */
export function standardizeColumns(X: number[][]): { Z: number[][]; mean: number[]; sd: number[] } {
  if (!X.length) return { Z: [], mean: [], sd: [] }
  const n = X.length, d = X[0].length
  if (X.some(r => r.length !== d)) throw new RangeError('ragged feature matrix')
  const mean = Array.from({ length: d }, (_, j) => X.reduce((s, r) => s + r[j], 0) / n)
  const sd = Array.from({ length: d }, (_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - mean[j]) ** 2, 0) / Math.max(1, n - 1)))
  const Z = X.map(r => r.map((v, j) => (sd[j] > 0 ? (v - mean[j]) / sd[j] : 0)))
  return { Z, mean, sd }
}

export interface CSR { values: number[]; colIndex: number[]; rowPtr: number[]; shape: [number, number]; nnz: number }

/** Compressed sparse row storage (explicit zeros and values with |v| <= tol are dropped). */
export function toCSR(X: number[][], tol = 0): CSR {
  const m = X.length, n = m ? X[0].length : 0
  if (X.some(r => r.length !== n)) throw new RangeError('ragged matrix')
  const values: number[] = [], colIndex: number[] = [], rowPtr: number[] = [0]
  X.forEach(r => {
    r.forEach((v, j) => { if (Math.abs(v) > tol) { values.push(v); colIndex.push(j) } })
    rowPtr.push(values.length)
  })
  return { values, colIndex, rowPtr, shape: [m, n], nnz: values.length }
}

export function fromCSR(A: CSR): number[][] {
  const [m, n] = A.shape
  const out: number[][] = Array.from({ length: m }, () => new Array(n).fill(0))
  for (let i = 0; i < m; i++) for (let k = A.rowPtr[i]; k < A.rowPtr[i + 1]; k++) out[i][A.colIndex[k]] = A.values[k]
  return out
}

export const csrDensity = (A: CSR): number => (A.shape[0] * A.shape[1] ? A.nnz / (A.shape[0] * A.shape[1]) : 0)

/** Bytes for CSR: one value and one column index per non-zero, plus one row pointer per row and the final sentinel. */
export function csrBytes(A: CSR, valueBytes = 8, indexBytes = 4): number {
  return A.nnz * (valueBytes + indexBytes) + (A.shape[0] + 1) * indexBytes
}

export const DTYPE_BYTES = { float16: 2, bfloat16: 2, float32: 4, float64: 8, int8: 1, int32: 4, int64: 8, bool: 1 } as const
export type DType = keyof typeof DTYPE_BYTES

export function numel(shape: number[]): number {
  if (shape.some(s => !Number.isInteger(s) || s < 0)) throw new RangeError('shape dimensions must be non-negative integers')
  return shape.reduce((a, b) => a * b, 1)
}

export function strides(shape: number[]): number[] {
  const s: number[] = new Array(shape.length).fill(1)
  for (let k = shape.length - 2; k >= 0; k--) s[k] = s[k + 1] * shape[k + 1]
  return s
}

export function flatIndex(shape: number[], idx: number[]): number {
  if (idx.length !== shape.length) throw new RangeError('index rank does not match shape')
  idx.forEach((v, k) => { if (!Number.isInteger(v) || v < 0 || v >= shape[k]) throw new RangeError('index out of bounds at axis ' + k) })
  const st = strides(shape)
  return idx.reduce((s, v, k) => s + v * st[k], 0)
}

export const denseBytes = (shape: number[], itemBytes = 8): number => numel(shape) * itemBytes

export function tensorBytes(shape: number[], dtype: DType): number {
  return numel(shape) * DTYPE_BYTES[dtype]
}

/** NumPy-style broadcasting of two shapes (trailing axes aligned; size 1 stretches). Throws when incompatible. */
export function broadcastShape(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length)
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const x = a[a.length - 1 - i] ?? 1, y = b[b.length - 1 - i] ?? 1
    if (x !== y && x !== 1 && y !== 1) throw new RangeError(`shapes (${a.join(',')}) and (${b.join(',')}) are not broadcast-compatible`)
    out.unshift(Math.max(x, y))
  }
  return out
}

/* ------------------------------------------------------------------ *
 * Data exploration
 * ------------------------------------------------------------------ */

/** Type-7 quantile (Hyndman & Fan; the default in NumPy and R): linear interpolation of order statistics at h = (n - 1) q. */
export function quantile(values: number[], q: number): number {
  if (!values.length) throw new RangeError('quantile of empty data')
  if (!(q >= 0 && q <= 1)) throw new RangeError('q must lie in [0, 1]')
  const s = [...values].sort((a, b) => a - b)
  const h = (s.length - 1) * q
  const lo = Math.floor(h), hi = Math.ceil(h)
  return s[lo] + (h - lo) * (s[hi] - s[lo])
}

export const median = (v: number[]): number => quantile(v, 0.5)
export const iqr = (v: number[]): number => quantile(v, 0.75) - quantile(v, 0.25)

/** Raw median absolute deviation. */
export function mad(v: number[]): number {
  const m = median(v)
  return median(v.map(x => Math.abs(x - m)))
}

/** MAD scaled by 1.4826 so that it estimates the standard deviation of a normal sample. */
export const scaledMad = (v: number[]): number => 1.4826 * mad(v)

export interface Histogram { edges: number[]; counts: number[]; width: number }

/** Equal-width histogram over [min, max] (data range by default). Values outside an explicit range are ignored; max falls in the last bin. */
export function histogram(values: number[], bins: number, min?: number, max?: number): Histogram {
  if (!Number.isInteger(bins) || bins < 1) throw new RangeError('bins must be a positive integer')
  if (!values.length) throw new RangeError('histogram of empty data')
  const lo = min ?? Math.min(...values), hi = max ?? Math.max(...values)
  if (!(hi > lo)) throw new RangeError('histogram range must have positive width')
  const width = (hi - lo) / bins
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * width)
  const counts: number[] = new Array(bins).fill(0)
  for (const v of values) {
    if (v < lo || v > hi) continue
    counts[Math.min(bins - 1, Math.floor((v - lo) / width))]++
  }
  return { edges, counts, width }
}

/** Adjusted Fisher-Pearson sample skewness g1. Needs at least three values and non-zero variance. */
export function skewness(v: number[]): number {
  const n = v.length
  if (n < 3) throw new RangeError('skewness needs at least three values')
  const m = v.reduce((s, x) => s + x, 0) / n
  const ss = v.reduce((s, x) => s + (x - m) ** 2, 0)
  if (ss === 0) throw new RangeError('skewness of constant data is undefined')
  const s = Math.sqrt(ss / (n - 1))
  return (n / ((n - 1) * (n - 2))) * v.reduce((a, x) => a + ((x - m) / s) ** 3, 0)
}

/** Ranks with ties replaced by their average rank (1-based). */
export function rankAverage(values: number[]): number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v)
  const ranks: number[] = new Array(values.length).fill(0)
  let k = 0
  while (k < order.length) {
    let j = k
    while (j + 1 < order.length && order[j + 1].v === order[k].v) j++
    const avg = (k + j) / 2 + 1
    for (let t = k; t <= j; t++) ranks[order[t].i] = avg
    k = j + 1
  }
  return ranks
}

/** Spearman rank correlation: Pearson correlation of average ranks. */
export function spearman(x: number[], y: number[]): number {
  if (x.length !== y.length) throw new RangeError('vectors must have equal length')
  if (x.length < 3) throw new RangeError('Spearman correlation needs at least three pairs')
  return pearson(rankAverage(x), rankAverage(y))
}

/** Kendall's tau-a: (concordant - discordant) / C(n, 2); ties are ignored (tau-b is the tie-corrected variant). */
export function kendallTau(x: number[], y: number[]): number {
  const n = x.length
  if (n !== y.length) throw new RangeError('vectors must have equal length')
  if (n < 2) throw new RangeError('Kendall tau needs at least two pairs')
  let c = 0, d = 0
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const s = Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j])
    if (s > 0) c++
    else if (s < 0) d++
  }
  return (c - d) / (n * (n - 1) / 2)
}

/** Gaussian kernel density estimate at the given evaluation points. */
export function kde(samples: number[], xs: number[], bandwidth: number): number[] {
  if (!(bandwidth > 0)) throw new RangeError('bandwidth must be positive')
  if (!samples.length) throw new RangeError('KDE of empty data')
  const scale = 1 / (samples.length * bandwidth * Math.sqrt(2 * Math.PI))
  return xs.map(x => scale * samples.reduce((s, xi) => s + Math.exp(-0.5 * ((x - xi) / bandwidth) ** 2), 0))
}

/** Empirical cumulative distribution function evaluated at xs: the share of samples <= x. */
export function ecdf(samples: number[], xs: number[]): number[] {
  const s = [...samples].sort((a, b) => a - b)
  return xs.map(x => {
    let lo = 0, hi = s.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid] <= x) lo = mid + 1; else hi = mid }
    return lo / s.length
  })
}

export interface OlsSimple { slope: number; intercept: number; r: number; r2: number }

export function olsSimple(x: number[], y: number[]): OlsSimple {
  if (x.length !== y.length) throw new RangeError('vectors must have equal length')
  if (x.length < 2) throw new RangeError('need at least two points')
  const n = x.length
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n
  const sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0)
  if (sxx === 0) throw new RangeError('slope is undefined for constant x')
  const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0)
  const syy = y.reduce((s, v) => s + (v - my) ** 2, 0)
  const slope = sxy / sxx, intercept = my - slope * mx
  const r = syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy)
  return { slope, intercept, r, r2: r * r }
}

export interface Summary { n: number; mean: number; sd: number; min: number; q1: number; median: number; q3: number; max: number; iqr: number; skewness: number }

/** Classical summary: sample standard deviation, type-7 quartiles, adjusted skewness (NaN when undefined). */
export function summarise(v: number[]): Summary {
  const n = v.length
  if (!n) throw new RangeError('summary of empty data')
  const mean = v.reduce((s, x) => s + x, 0) / n
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1))
  const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75)
  let sk = NaN
  try { sk = skewness(v) } catch { /* undefined for n < 3 or constant data */ }
  return { n, mean, sd, min: Math.min(...v), q1, median: quantile(v, 0.5), q3, max: Math.max(...v), iqr: q3 - q1, skewness: sk }
}

/** Reproducible standard-normal draws from the same 32-bit LCG used by the content helpers. */
export function seededNormal(n: number, seed: number): number[] {
  let s = seed >>> 0
  const u = () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
  const out: number[] = []
  while (out.length < n) {
    const u1 = Math.max(u(), 1e-12), u2 = u()
    const r = Math.sqrt(-2 * Math.log(u1))
    out.push(r * Math.cos(2 * Math.PI * u2))
    if (out.length < n) out.push(r * Math.sin(2 * Math.PI * u2))
  }
  return out
}

export function seededLogNormal(n: number, seed: number, sigma = 0.6): number[] {
  return seededNormal(n, seed).map(z => Math.exp(sigma * z))
}

/** Anscombe's quartet (1973): four bivariate datasets with near-identical summary statistics and regression lines. */
export const ANSCOMBE: { label: string; x: number[]; y: number[] }[] = [
  { label: 'I', x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
  { label: 'II', x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] },
  { label: 'III', x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
  { label: 'IV', x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] },
]
