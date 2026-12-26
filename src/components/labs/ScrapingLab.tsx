import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { ROBOTS_TXT, CATALOGUE_HTML, CATALOGUE_BASE, parseRobots, robotsAllows, robotsDecidingRule, extractLinks, selectElements, resolveUrl, crawlSeconds, backoffSchedule, type Link } from '../../ml/datasci'

type AgentId = 'polite' | 'aggressive'
type SelectorId = 'cards' | 'links' | 'prices'

const UA: Record<AgentId, string> = { polite: 'PoliteBot/1.0', aggressive: 'AggressiveBot/1.0' }
const PROBE_PATHS = ['/books/1', '/catalogue/page1.html', '/catalogue/private/report', '/admin/panel', '/cart/items', '/search?q=ml', '/files/paper.pdf', '/files/paper.pdf?download=1', '/catalogue/special/offer', '/']
const BACKOFF = backoffSchedule(6, 500, 8000)
const pathOf = (href: string) => { try { const u = new URL(href); return u.pathname + u.search } catch { return href } }

export default function ScrapingLab() {
  const [agent, setAgent] = useState<AgentId>('polite')
  const [robotsText, setRobotsText] = useState(ROBOTS_TXT)
  const [html, setHtml] = useState(CATALOGUE_HTML)
  const [path, setPath] = useState('/catalogue/private/report')
  const [selector, setSelector] = useState<SelectorId>('cards')
  const [pages, setPages] = useState(250)
  const [delay, setDelay] = useState(2)
  const [latency, setLatency] = useState(150)

  const ua = UA[agent]
  const robots = useMemo(() => parseRobots(robotsText, ua), [robotsText, ua])
  const allowed = robotsAllows(robots, path)
  const rule = robotsDecidingRule(robots, path)
  const verdicts = useMemo(() => PROBE_PATHS.map(p => ({ path: p, allowed: robotsAllows(robots, p), rule: robotsDecidingRule(robots, p) })), [robots])

  const links: Link[] = useMemo(() => extractLinks(html, CATALOGUE_BASE), [html])
  const cards = useMemo(() => selectElements(html, 'li', 'item').map(card => {
    const title = selectElements(card.inner, 'a', 'title')[0]
    const price = selectElements(card.inner, 'span', 'price')[0]
    const stock = selectElements(card.inner, 'span', 'stock')[0]
    const raw = price?.text ?? ''
    return { id: card.attrs['data-id'] ?? '—', title: title?.text ?? '(no title)', url: resolveUrl(CATALOGUE_BASE, title?.attrs.href ?? ''), raw, price: Number(raw.replace(/[^0-9.]/g, '')), stock: stock?.text ?? '—' }
  }), [html])
  const prices = useMemo(() => selectElements(html, 'span', 'price').map(e => ({ raw: e.text, value: Number(e.text.replace(/[^0-9.]/g, '')) })), [html])
  const linksAllowed = links.filter(l => robotsAllows(robots, pathOf(l.href))).length

  const slow = crawlSeconds(pages, delay * 1000, latency)
  const fast = crawlSeconds(pages, 0, latency)
  const curve: ScatterSeries[] = useMemo(() => [
    { name: `with ${delay} s crawl-delay (${num(latency, 0)} ms latency)`, color: '#13B8A6', kind: 'line', pts: Array.from({ length: 30 }, (_, i) => { const n = (i + 1) * 10; return { x: n, y: crawlSeconds(n, delay * 1000, latency) } }) },
    { name: 'ignoring robots.txt (no delay)', color: '#e07a8f', kind: 'line', dashed: true, pts: Array.from({ length: 30 }, (_, i) => { const n = (i + 1) * 10; return { x: n, y: crawlSeconds(n, 0, latency) } }) },
  ], [delay, latency])

  return <LabShell
    title="Web scraping laboratory"
    lead="A synthetic catalogue and robots.txt file you can edit. Change the user agent, test any path against the parsed rules, choose an extractor, and compute crawl time and retry waits for your own numbers. Nothing leaves the page."
    math={<Tex tex={String.raw`T(n)=n\ell+(n-1)d,\qquad t_k=\min\!\left(t_{\max},\;t_0\,2^{k}\right),\qquad r^{\ast}=\arg\max_{r:\;\mathrm{match}(r,p)}\lvert r\rvert`} display />}
    note="robots.txt is parsed into groups; the user-agent product token selects the matching named group or falls back to the * group. Patterns are matched from the start of the path, * matches any sequence and a trailing dollar sign anchors the end; the longest matching pattern wins and ties allow."
    controls={<>
      <Picker label="Crawler user agent" value={agent} onChange={setAgent} options={[{ id: 'polite', name: 'PoliteBot/1.0 (follows the * group)' }, { id: 'aggressive', name: 'AggressiveBot/1.0 (named group: no rules)' }]} />
      <Picker label="Path to test" value={path} onChange={setPath} options={PROBE_PATHS.map(p => ({ id: p, name: p }))} />
      <Picker label="Extractor" value={selector} onChange={setSelector} options={[{ id: 'cards', name: 'li.item — product cards' }, { id: 'links', name: 'a[href] — all links' }, { id: 'prices', name: 'span.price — price fields' }]} />
      <Range label="Pages to crawl" v={pages} set={setPages} min={10} max={300} step={10} />
      <Range label="Crawl-delay (seconds)" v={delay} set={setDelay} min={0} max={5} step={0.5} />
      <Range label="Latency per request (ms)" v={latency} set={setLatency} min={50} max={500} step={50} />
      <label className="block text-sm mb-2"><span className="block mb-1">robots.txt (editable)</span>
        <textarea value={robotsText} onChange={e => setRobotsText(e.target.value)} rows={8} spellCheck={false} className="w-full rounded border p-2 text-xs font-mono" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} aria-label="robots.txt text" />
      </label>
      <label className="block text-sm mb-2"><span className="block mb-1">Catalogue HTML (editable)</span>
        <textarea value={html} onChange={e => setHtml(e.target.value)} rows={8} spellCheck={false} className="w-full rounded border p-2 text-xs font-mono" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} aria-label="Catalogue HTML" />
      </label>
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setAgent('polite'); setRobotsText(ROBOTS_TXT); setHtml(CATALOGUE_HTML); setPath('/catalogue/private/report'); setSelector('cards'); setPages(250); setDelay(2); setLatency(150) }}>Reset</button>
        <button type="button" onClick={() => setHtml(h => h.replace('</li>', ''))}>Break markup</button>
      </div>
    </>}>
    <StatGrid items={[
      ['user agent', ua],
      ['matched robots group', robots.agent === '*' ? '* (wildcard group)' : robots.agent + ' (named group)'],
      ['rules in force', String(robots.rules.filter(r => r.pattern !== '').length)],
      ['crawl-delay', robots.crawlDelay === null ? 'none requested' : robots.crawlDelay + ' s'],
      ['verdict for ' + path, allowed ? 'ALLOWED' : 'BLOCKED'],
      ['deciding rule', rule ? (rule.allow ? 'Allow: ' : 'Disallow: ') + (rule.pattern || '(empty — allows all)') : 'no rule matched'],
      ['crawl time for ' + pages + ' pages', num(slow, 1) + ' s (' + num(slow / 60, 2) + ' min)'],
      ['same crawl with no delay', num(fast, 1) + ' s (' + num(fast / 60, 2) + ' min)'],
      ['links allowed by robots', linksAllowed + ' of ' + links.length],
      ['records extracted', selector === 'cards' ? String(cards.length) : selector === 'links' ? String(links.length) : String(prices.length)],
    ]} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption="Parsed robots.txt rules in force for this user agent" head={['directive', 'pattern', 'matches from start', 'anchored at end']} rows={robots.rules.length ? robots.rules.map(r => [r.allow ? 'Allow' : 'Disallow', r.pattern || '(empty)', r.pattern.replace(/\$$/, '').replace(/\*/g, '…'), r.pattern.endsWith('$') ? 'yes' : 'no']) : [['(no rules)', '—', '—', '—']]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>{agent === 'aggressive' ? 'AggressiveBot has a named group with "Disallow:" (empty), which allows everything and requests no delay. The file permits it; politeness and the site owner\'s expectations still apply.' : 'PoliteBot matches the wildcard group: five Disallow patterns, two Allow patterns and a crawl-delay of 2 s.'}</p>
      </div>
      <div>
        <Bars aria="Exponential backoff waits for six retries" yLabel="wait (seconds)" height={200} max={8} items={BACKOFF.map((ms, i) => ({ label: 'retry ' + (i + 1), value: ms / 1000 }))} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Backoff schedule with base 0.5 s, cap 8 s and six retries: {BACKOFF.map(ms => ms / 1000).join(', ')} s, total {num(BACKOFF.reduce((a, b) => a + b, 0) / 1000, 1)} s. Add jitter in production.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Crawl time versus number of pages with and without politeness delay" series={curve} xLabel="pages to fetch" yLabel="crawl time (seconds)" width={440} height={250} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The solid line is the polite crawl at the selected delay and latency; the dashed line ignores the delay. For {pages} pages the polite crawl takes {num(slow, 1)} s versus {num(fast, 1)} s — a factor of {num(slow / Math.max(fast, 1e-9), 1)}.</p>
      </div>
      <div>
        <DataTable caption="robots.txt verdicts for the tested paths" head={['path', 'verdict', 'deciding rule']} rows={verdicts.map(v => [v.path, v.allowed ? 'allowed' : 'blocked', v.rule ? (v.rule.allow ? 'Allow: ' : 'Disallow: ') + (v.rule.pattern || '(empty)') : 'no rule'])} />
      </div>
    </div>
    <div className="mt-4">
      {selector === 'cards' && <DataTable caption={`Extracted product records (${cards.length}) — prices parsed from the page text`} head={['data-id', 'title', 'resolved URL', 'price text', 'price (USD)', 'stock']} rows={cards.map(c => [c.id, c.title, c.url, c.raw, num(c.price, 2), c.stock])} />}
      {selector === 'links' && <DataTable caption={`Extracted links (${links.length}) resolved against ${CATALOGUE_BASE}`} head={['#', 'anchor text', 'resolved URL', 'robots verdict']} rows={links.map((l, i) => [String(i + 1), l.text, l.href, robotsAllows(robots, pathOf(l.href)) ? 'allowed' : 'blocked'])} />}
      {selector === 'prices' && <DataTable caption={`Extracted price fields (${prices.length})`} head={['#', 'raw text', 'parsed value']} rows={prices.map((p, i) => [String(i + 1), p.raw, num(p.value, 2)])} />}
      {selector === 'cards' && cards.length > 0 && <p className="edu-caption" style={{ textAlign: 'left' }}>Total of all parsed prices: {num(cards.reduce((s, c) => s + c.price, 0), 2)} USD; in-stock total: {num(cards.filter(c => c.stock === 'in stock').reduce((s, c) => s + c.price, 0), 2)} USD.</p>}
    </div>
  </LabShell>
}
