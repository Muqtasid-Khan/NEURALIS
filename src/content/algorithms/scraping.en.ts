import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import type { PlanetContent } from '../types'
import { ROBOTS_TXT, CATALOGUE_HTML, CATALOGUE_BASE, parseRobots, robotsAllows, robotsDecidingRule, extractLinks, selectElements, resolveUrl, crawlSeconds, backoffSchedule, prf1, parseSitemap } from '../../ml/datasci'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')
const polite = parseRobots(ROBOTS_TXT, 'PoliteBot/1.0')
const aggressive = parseRobots(ROBOTS_TXT, 'AggressiveBot/1.0')
const links = extractLinks(CATALOGUE_HTML, CATALOGUE_BASE)
const cards = selectElements(CATALOGUE_HTML, 'li', 'item')
const records = cards.map(card => {
  const title = selectElements(card.inner, 'a', 'title')[0]
  const price = selectElements(card.inner, 'span', 'price')[0]
  const stock = selectElements(card.inner, 'span', 'stock')[0]
  return {
    id: card.attrs['data-id'] ?? '',
    title: title?.text ?? '',
    url: resolveUrl(CATALOGUE_BASE, title?.attrs.href ?? ''),
    price: Number((price?.text ?? '').replace(/[^0-9.]/g, '')),
    stock: stock?.text ?? '',
  }
})
const totalPrice = records.reduce((s, r) => s + r.price, 0)
const inStock = records.filter(r => r.stock === 'in stock')
const inStockTotal = inStock.reduce((s, r) => s + r.price, 0)
const allowedLinks = links.filter(l => robotsAllows(polite, new URL(l.href).pathname + new URL(l.href).search)).length

const probePaths = ['/books/1', '/catalogue/page1.html', '/catalogue/private/report', '/admin/panel', '/cart/items', '/search?q=ml', '/files/paper.pdf', '/files/paper.pdf?download=1', '/catalogue/special/offer']
const pathWhy: Record<string, string> = {
  '/books/1': 'No rule matches; anything not disallowed is allowed.',
  '/catalogue/page1.html': 'Explicit Allow prefix of length 11.',
  '/catalogue/private/report': 'Longer Disallow (length 20) beats Allow /catalogue/ (length 11).',
  '/admin/panel': 'Disallow prefix /admin/.',
  '/cart/items': 'Disallow prefix /cart matches /cart/items.',
  '/search?q=ml': 'Disallow prefix /search?q=.',
  '/files/paper.pdf': 'Pattern /*.pdf$ matches a path ending in .pdf.',
  '/files/paper.pdf?download=1': 'The $ anchors the pattern to the end, so a query string escapes it.',
  '/catalogue/special/offer': 'More specific Allow (length 19) still allows.',
}
const verdictRows = probePaths.map(path => {
  const rule = robotsDecidingRule(polite, path)
  return [path, robotsAllows(polite, path) ? 'Allowed' : 'Blocked', rule ? (rule.allow ? 'Allow: ' : 'Disallow: ') + rule.pattern : 'no rule', pathWhy[path] ?? '']
})
const linkRows = links.map((l, i) => {
  const u = new URL(l.href)
  return [String(i + 1), l.text, l.href, robotsAllows(polite, u.pathname + u.search) ? 'allowed' : 'blocked']
})
const prf = prf1(44, 6, 11)
const singleHostSec = crawlSeconds(10000, 1000, 200)
const eightHostSec = crawlSeconds(10000 / 8, 1000, 200)
const ex250 = crawlSeconds(250, 2000, 150)
const ex250Fast = crawlSeconds(250, 0, 150)
const backoff = backoffSchedule(6, 500, 8000)
const backoffTotal = backoff.reduce((s, x) => s + x, 0)

const chapters = [
  { id: 'foundations', title: 'What Web Scraping Is and When It Is Appropriate', kind: 'fundamentals' as const, blocks: [
    p(r`The web is a graph of resources. Each resource has a URL, is transferred with the HTTP protocol, and usually arrives as HTML — a text document describing a tree of elements. Web scraping is the practice of retrieving those documents programmatically, parsing them and extracting structured records from them. It sits at the boundary between engineering, law and ethics: the same script can assemble a public dataset for research or overload a small website, and the difference is not in the code but in the choices around it.`),
    def('Web scraping', r`Automated retrieval of web resources (typically HTML pages) followed by parsing and extraction of structured records such as titles, prices, links or dates, usually to build a dataset that the site does not offer as a file or API.`),
    p(r`Before writing a scraper, ask whether scraping is the right route. Many sites publish an official API with documented terms, rate limits and stable field names; many publish bulk downloads or sitemaps; some offer data on request. An API is almost always preferable when it exists, because it is a contract rather than an accident of page layout. Scraping is appropriate when no such route exists, when the pages are publicly accessible, when the site's robots.txt and terms permit it, and when the requester behaves politely: identifies itself, limits its request rate and stops when asked.`),
    table('Choosing an access route', ['Route', 'When it fits', 'Typical cost', 'Condition or risk'], [
      ['Official API', 'Provider offers one with the fields you need', 'Low: documented, stable, rate-limited', 'Authentication, quotas, terms of use'],
      ['Bulk download or open dataset', 'Provider publishes files or dumps', 'Lowest: one transfer', 'Licence and attribution requirements'],
      ['Sitemap or RSS/Atom feed', 'You need URLs or recent updates', 'Low', 'Feed may list only part of the site'],
      ['Scraping with permission', 'No API, and the owner agrees', 'Medium: selectors need maintenance', 'Written agreement, polite rate'],
      ['Scraping public pages under robots.txt', 'Public pages, no API, no other route', 'Medium to high: fragile and rate-limited', 'Terms of service, copyright, personal data, load on the server'],
      ['Not collecting the data', 'Terms forbid it or the data are personal and unnecessary', 'Zero', 'Respect the boundary'],
    ]),
    p(r`The ethical core is simple: a scraper is a guest on somebody else's server. It should say who it is in the User-Agent header, take only what it needs, leave time between requests, honour robots.txt, respect explicit blocks and not republish personal data or copyrighted text. Those norms are also encoded in technical standards — the Robots Exclusion Protocol is published as RFC 9309 — and in law, which varies by jurisdiction and is discussed later in this planet.`),
    example('Estimating the politeness budget',
      'A catalogue has 250 pages. Each request takes 150 ms to answer and the site asks for a crawl-delay of 2 s between requests. How long does a sequential crawl take, and how much faster would it be without the delay?',
      ['pages n = 250', 'latency ℓ = 0.15 s', 'crawl-delay d = 2 s', 'sequential crawl, one worker'],
      r`T=n\ell+(n-1)d=250(0.15)+249(2)=37.5+498=535.5\ \text{s}`,
      [r`Latency total: $250\times0.15=37.5$ s.`, r`Delays: there are $n-1=249$ gaps between consecutive requests, each 2 s: $249\times2=498$ s.`, r`Total: $37.5+498=535.5$ s, or $8.925$ minutes.`, r`Ignoring the delay would take ${f(ex250Fast, 1)} s, about ${f(ex250 / ex250Fast, 1)} times faster — but it would ignore the site's stated preference.`],
      r`About ${f(ex250 / 60, 3)} minutes for 250 pages at a 2 s delay. The delay dominates: 498 of the 535.5 seconds are waiting, not downloading.`,
      r`Politeness is cheap in absolute terms for a one-off catalogue and expensive only relative to an impolite crawler. For repeated crawls, incremental strategies (conditional requests) save far more than shaving the delay.`),
    note('info', 'Scope and synthetic data', r`Every page, robots.txt file, link and price in this planet belongs to a synthetic catalogue stored in the shared numeric core. No network requests are made by the lesson or by its laboratory. The robots.txt semantics follow RFC 9309: group selection by user-agent product token, longest-match precedence, the wildcard star and the end anchor (a trailing dollar sign), with ties resolved in favour of Allow.`),
  ] },
  { id: 'protocol', title: 'HTTP, URLs and robots.txt', kind: 'concepts' as const, blocks: [
    p(r`A scraper's first conversation is with HTTP. A request names a method (GET for retrieval, HEAD for headers only), a target URL and headers such as User-Agent and Accept. A response carries a status code, headers such as Content-Type and Retry-After, and a body. HTTP is stateless: each request stands alone unless cookies are used, which is one reason scrapers should treat every response as potentially the first one.`),
    table('Status codes a scraper must handle', ['Code', 'Meaning', 'Correct reaction'], [
      ['200 OK', 'Body contains the representation', 'Parse it'],
      ['301 / 302', 'Resource moved or redirected', 'Follow the Location header, up to a small hop limit'],
      ['304 Not Modified', 'Conditional request matched the cached copy', 'Reuse stored content; no body is sent'],
      ['403 Forbidden', 'Server refuses access', 'Stop; do not try to circumvent'],
      ['404 Not Found', 'Resource does not exist', 'Drop the URL; record the miss'],
      ['429 Too Many Requests', 'Rate limit exceeded', 'Back off, honour Retry-After'],
      ['500 / 503', 'Server error or temporarily unavailable', 'Retry with exponential backoff and a retry budget'],
    ]),
    eq('Sequential crawl time and throughput per host', r`T(n)=n\ell+(n-1)d,\qquad R=\frac{1}{d+\ell}\ \text{requests per second}`),
    p(r`Here $\ell$ is the response latency and $d$ the politeness delay inserted between consecutive requests to the same host. Because the delay is added to every gap, throughput per host is bounded by $1/(d+\ell)$ regardless of how fast the server is. The worked example in the previous chapter evaluated these formulas for $n=250$, $\ell=0.15$ and $d=2$.`),
    h3('URLs and relative references'),
    p(r`A URL has the form scheme://host:port/path?query#fragment. The fragment never reaches the server, so two URLs that differ only after # identify the same resource and should be de-duplicated. Pages link to each other with relative references, and resolving them against the page's own URL follows RFC 3986: a reference starting with a slash replaces the whole path, one starting with a scheme is absolute, and a bare relative path is merged with the directory of the base. Our resolver returns only http and https URLs and drops fragments.`),
    eq('Canonical form of a URL', r`u=(s,h,\mathit{port},p,q,f)\;\longmapsto\;u^{\ast}=(s,h,\mathit{port},p,q)`),
    table('Resolving relative references against https://example.org/catalogue/page1.html', ['Reference in the page', 'Resolved URL', 'Rule'], [
      ['/books/1', 'https://example.org/books/1', 'Root-relative path replaces the whole path'],
      ['books/3?ref=list', 'https://example.org/catalogue/books/3?ref=list', 'Merged with the directory /catalogue/'],
      ['https://example.org/books/4', 'https://example.org/books/4', 'Absolute URL used as is'],
      ['../books/9', 'https://example.org/books/9', 'Dot segments removed'],
      ['#top', 'https://example.org/catalogue/page1.html', 'Fragment dropped; same resource'],
      ['mailto:books@example.org', '(rejected)', 'Scheme is not http or https'],
    ]),
    h3('robots.txt'),
    p(r`robots.txt is a plain-text file served at the root of a host. It is organised into groups: one or more User-agent lines name the crawler the group addresses, and the following Disallow and Allow lines list path patterns. A Crawl-delay line requests a minimum number of seconds between requests. Sitemap lines are not part of a group and point to machine-readable lists of URLs. A crawler that matches a named group must obey that group and ignore the wildcard group; a crawler with no matching named group follows the * group. If no rule matches a path, access is allowed.`),
    eq('robots.txt longest-match rule', r`r^{\ast}=\arg\max_{r\in R:\;\mathrm{match}(r,p)}\lvert r\rvert,\qquad \mathrm{allowed}(p)=\mathrm{allow}(r^{\ast})`),
    table('robots.txt directives and their meaning', ['Directive', 'Applies to', 'Meaning', 'Notes'], [
      ['User-agent', 'Start of a group', 'Names the crawler product token, or * for all others', 'Consecutive User-agent lines share one group'],
      ['Disallow', 'Path patterns', 'Paths that must not be fetched', 'Empty Disallow allows everything'],
      ['Allow', 'Path patterns', 'Paths that may be fetched, overriding broader Disallows', 'Longest matching pattern wins'],
      ['Crawl-delay', 'Request pacing', 'Minimum seconds between requests to this host', 'Not in RFC 9309 but widely honoured'],
      ['Sitemap', 'Whole file', 'URL of a sitemap listing canonical pages', 'Allowed outside any group'],
      ['* and trailing dollar sign', 'Wildcards', '* matches any sequence of characters; a trailing dollar sign anchors the pattern to the end', 'A pattern without the end anchor matches any path that starts with it'],
    ]),
    table('robots.txt verdicts on the synthetic catalogue for PoliteBot/1.0', ['Path', 'Verdict', 'Deciding rule', 'Why'], verdictRows),
    example('Reading robots.txt by hand',
      'Using the synthetic robots.txt, decide whether a crawler identifying as PoliteBot/1.0 may fetch /catalogue/private/report, /files/paper.pdf, /files/paper.pdf?download=1 and /catalogue/special/offer.',
      ['Group *: Disallow /admin/, /cart, /search?q=, /*.pdf$, /catalogue/private/; Allow /catalogue/, /catalogue/special/; Crawl-delay 2', 'PoliteBot/1.0 has no named group, so the * group applies', 'Longest matching pattern wins'],
      r`\text{verdict}(p)=\text{rule}\big(\arg\max_{r:\,\text{match}(r,p)}\lvert r\rvert\big)`,
      [r`/catalogue/private/report: matches Disallow /catalogue/private/ (length 20) and Allow /catalogue/ (length 11). Longest wins → blocked.`, r`/files/paper.pdf: matches Disallow /*.pdf$ because the path ends in .pdf → blocked.`, r`/files/paper.pdf?download=1: the same pattern is anchored with $, so it does not match a path followed by a query string; no other rule matches → allowed.`, r`/catalogue/special/offer: matches Allow /catalogue/special/ (length 19) and Allow /catalogue/ (length 11); both allow → allowed.`],
      r`Blocked, blocked, allowed, allowed. The named group of AggressiveBot has "Disallow:" (empty), which allows everything and removes the crawl-delay — matching that group replaces the * group entirely.`,
      r`Two details decide the answers: longer patterns override shorter ones, and $ anchors a pattern to the end of the path including its query string. A crawler that ignores either will either fetch forbidden pages or skip allowed ones.`),
    chart({
      title: 'Sequential crawl time as a function of the number of pages',
      xLabel: 'pages to fetch', yLabel: 'crawl time (seconds)',
      caption: `Time = pages × latency + (pages − 1) × delay. With a 2 s delay and 0.15 s latency the line is almost straight with slope 2.15 s per page: 100 pages take ${f(crawlSeconds(100, 2000, 150), 0)} s and 300 pages take ${f(crawlSeconds(300, 2000, 150), 0)} s. Change the delay and latency sliders to see which term dominates.`,
      params: [{ id: 'delay', label: 'crawl-delay (s)', min: 0.5, max: 5, step: 0.5, init: 2 }, { id: 'latency', label: 'latency (s)', min: 0.05, max: 0.5, step: 0.05, init: 0.15 }],
      build: (pv) => [{ name: `seconds for n pages (delay ${pv.delay} s, latency ${pv.latency} s)`, kind: 'line' as const, pts: Array.from({ length: 60 }, (_, i) => { const n = 5 * (i + 1); return [n, (n - 1) * pv.delay + n * pv.latency] as [number, number] }) }],
    }),
    code('python',
      "from urllib.robotparser import RobotFileParser\n\nrp = RobotFileParser()\nrp.parse(robots_text.splitlines())\nprint(rp.can_fetch('PoliteBot/1.0', 'https://example.org/catalogue/page1.html'))\nprint(rp.can_fetch('PoliteBot/1.0', 'https://example.org/admin/panel'))\nprint('crawl-delay:', rp.crawl_delay('PoliteBot/1.0'))\n",
      'Python\'s standard-library RobotFileParser parses robots.txt text with parse(lines) and answers can_fetch(user_agent, url); crawl_delay(user_agent) returns the requested delay.'),
  ] },
  { id: 'parsing', title: 'Parsing HTML and Extracting Records', kind: 'math' as const, blocks: [
    p(r`An HTML document is a tree. Elements have a tag name, a map of attributes and children that are either other elements or text. Browsers build this tree from markup that is often imperfect — unclosed tags, stray end tags, attributes without quotes — using a detailed error-recovery algorithm specified in the HTML living standard. A scraper that uses a real parser inherits that recovery; a scraper that uses regular expressions sees only the characters and must be checked carefully against the real markup.`),
    p(r`Selectors are queries over the tree. The most useful patterns for scraping are the tag name (a, li, span), the class attribute (li.item matches any li whose class list contains item), the id, attribute presence or value (a[href], li[data-id="3"]) and combinations such as li.item a.title. The synthetic catalogue is flat enough that a small non-nested extractor is exact, which is why the laboratory can implement selection in a few lines; real pages usually need a tree parser.`),
    table('Selectors and what they match in the synthetic catalogue', ['Selector', 'Meaning', 'Matches'], [
      ['li.item', 'List items whose class list contains item', '5 product cards'],
      ['li.item a.title', 'Anchors with class title inside those cards', '5 titles'],
      ['ul.catalogue > li', 'Direct children of the catalogue list', '5 cards'],
      ['a[href]', 'Every anchor with an href attribute', '7 links'],
      ['footer a', 'Anchors inside the footer', '2 links (About, Staff)'],
      ['span.price', 'Price spans', '5 prices'],
      ['.note', 'Any element with class note', '1 paragraph'],
    ]),
    h3('From elements to records'),
    p(r`Extraction turns each card into a record. For every li.item we read the data-id attribute, take the text of its a.title anchor, resolve the anchor's href against the page URL, parse the price text into a number and read the stock text. The general shape is a mapping from an element to a tuple of fields, followed by cleaning: decode HTML entities, strip inner tags, collapse runs of whitespace, trim, and convert formatted numbers such as "62.50 USD" to numeric values. The price parser must be explicit about the currency and the decimal separator; "1,234.50" and "1.234,50" are the same amount in different locales.`),
    eq('Records as a field mapping', r`\text{record}_i=\Big(\text{id}_i,\;\text{text}(\text{title}_i),\;\text{resolve}(b,\text{href}_i),\;\text{num}(\text{price}_i),\;\text{stock}_i\Big)`),
    example('Extracting the catalogue records',
      'Extract all product records from the synthetic catalogue page and compute the total price of the in-stock items and the mean price of all items.',
      ['Base URL: https://example.org/catalogue/page1.html', '5 li.item cards with data-id 1 to 5', 'Price text: 62.50, 48.00, 55.00, 71.20, 39.90 (shown with a currency symbol on the page)', 'Stock: in stock, in stock, out of stock, in stock, in stock'],
      r`\text{total}=\sum_{i=1}^{5}p_i=62.50+48.00+55.00+71.20+39.90=276.60,\qquad \bar p=\frac{276.60}{5}=55.32`,
      [r`Card 1: Deep Learning → /books/1 resolved to https://example.org/books/1, price 62.50, in stock.`, r`Card 2: "Data-Intensive Applications &amp; Design" → the entity decodes to "&", URL https://example.org/books/2, price 48.00, in stock.`, r`Card 3: Statistical Rethinking → the relative href books/3?ref=list resolves to https://example.org/catalogue/books/3?ref=list, price 55.00, out of stock.`, r`Card 4: The Grammar of Graphics → absolute URL https://example.org/books/4, price 71.20, in stock. Card 5: Exploratory Data Analysis → https://example.org/books/5, price 39.90, in stock.`, r`Total of all five: $276.60$; in-stock items are cards 1, 2, 4, 5 with total $62.50+48.00+71.20+39.90=221.60$; mean price $276.60/5=55.32$.`],
      r`5 records; all-item total 276.60, in-stock total 221.60 (4 of 5 items), mean price 55.32.`,
      r`Relative references are the most common source of broken scraped links: card 3's href is relative to /catalogue/, not to the site root. Resolving every href against the page URL before storing it avoids this class of error.`),
    table('Links extracted from the synthetic catalogue and checked against robots.txt', ['#', 'Anchor text', 'Resolved URL', 'robots.txt (PoliteBot/1.0)'], linkRows),
    p(r`Seven links are extracted from the page: five product links, the About link and the Staff link. One of them, /admin/panel, is disallowed by robots.txt, so a polite crawler adds ${allowedLinks} of the ${links.length} to its frontier. This is why extraction and robots evaluation belong together: the page itself advertises URLs the crawler is not allowed to follow.`),
    chart({
      title: 'Prices of the five records extracted from the synthetic catalogue',
      xLabel: 'product (data-id)', yLabel: 'price (USD)',
      xCats: records.map(r => r.id),
      caption: `Bar heights are the parsed price fields: ${records.map(r => f(r.price)).join(', ')} USD. All five sum to ${f(totalPrice)} USD; the four in-stock items sum to ${f(inStockTotal)} USD. Card 3 is out of stock but still has a price, so a stock filter must be applied before computing the in-stock total.`,
      series: [{ name: 'price (USD)', kind: 'bar' as const, pts: records.map((r, i) => [i, r.price] as [number, number]) }],
    }),
    h3('Measuring extraction quality'),
    p(r`An extractor is a classifier of sorts: every element it emits is either a true record or a false positive, and every true record it misses is a false negative. Precision is the share of emitted records that are correct; recall is the share of true records that were found; the F1 score is their harmonic mean. On a labelled sample of pages, these three numbers let you compare selector versions and decide whether a layout change broke the extractor.`),
    eq('Precision, recall and F1', r`P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN},\qquad F_1=\frac{2PR}{P+R}`),
    example('Scoring an extractor against a gold standard',
      'An extractor emits 50 records on a test set. A manual check finds that 44 are correct, the rest are duplicates or malformed, and the gold standard contains 55 records in total. Compute precision, recall and F1.',
      ['TP = 44 correct records emitted', 'FP = 6 wrong or duplicate records emitted', 'FN = 11 true records not emitted', 'Gold standard size = 44 + 11 = 55'],
      r`P=\frac{44}{44+6}=0.88,\qquad R=\frac{44}{44+11}=0.80,\qquad F_1=\frac{2(0.88)(0.80)}{0.88+0.80}=\frac{1.408}{1.68}\approx0.8381`,
      [r`Precision: $44/50=0.88$ — 88% of what was emitted is correct.`, r`Recall: $44/55=0.80$ — 80% of the true records were found.`, r`F1: numerator $2\times0.88\times0.80=1.408$; denominator $1.68$; $F_1\approx0.8381$.`, r`If the extractor also emitted 5 exact duplicates of correct records, those count as false positives: $P=44/55=0.80$ and $F_1\approx0.80$.`],
      r`$P=${f(prf.precision, 2)}$, $R=${f(prf.recall, 2)}$, $F_1\approx${f(prf.f1, 4)}$. De-duplicating on the canonical URL or data-id before scoring removes the duplicate false positives.`,
      r`Precision and recall trade off: a stricter selector usually raises precision and lowers recall. Which one matters more depends on the downstream use — for a price index, missing items bias the average, while duplicate items double-count them.`),
    p(r`Regular-expression extraction is adequate for flat, well-formed fragments and for quick diagnostics, but it fails on nested elements with the same tag, on markup inside comments or script strings, and on attributes whose quoting is unusual. Production scrapers use a real HTML parser (Python's html.parser or lxml, BeautifulSoup on top of them, or a headless browser when content is rendered by JavaScript). The laboratory's small extractor is deliberately flat and is tested against the fixture only.`),
    code('python',
      "from urllib.parse import urljoin\nfrom bs4 import BeautifulSoup\n\nsoup = BeautifulSoup(html, 'html.parser')\nbase = 'https://example.org/catalogue/page1.html'\nrecords = []\nfor card in soup.select('li.item'):\n    a = card.select_one('a.title')\n    price_text = card.select_one('span.price').get_text(strip=True)\n    records.append({\n        'id': card.get('data-id'),\n        'title': a.get_text(strip=True),\n        'url': urljoin(base, a['href']),\n        'price': float(price_text.replace('USD', '').strip()),\n        'stock': card.select_one('span.stock').get_text(strip=True),\n    })\n",
      'Extraction with BeautifulSoup and urljoin: CSS selectors locate elements, get_text(strip=True) cleans text, and urljoin resolves relative links against the page URL.'),
    note('proof', 'Why de-duplication belongs in extraction', r`A page often links to the same product from several places (a card, a sidebar, a footer). If records are keyed by their canonical URL or data-id before storage, duplicates collapse and the precision score reflects the selector rather than the page's redundancy. The canonical key also protects the crawl frontier from fetching the same page twice.`),
  ] },
  { id: 'politeness', title: 'Crawl Architecture, Politeness Budgets and Retries', kind: 'advanced' as const, blocks: [
    p(r`A crawler that follows more than a handful of pages needs a small architecture: a frontier of URLs waiting to be fetched, a set of visited canonical URLs, a cache of robots.txt files per host, a per-host schedule that enforces the crawl-delay, and storage for extracted records with their provenance. Breadth-first traversal is the usual order because it visits the most-linked pages first; the frontier must drop fragments, normalise URLs and refuse URLs that robots.txt disallows.`),
    table('Politeness mechanisms and what they protect', ['Mechanism', 'Protects', 'How to implement'], [
      ['Identify the crawler', 'Server operators can contact or block you', 'Descriptive User-Agent with a contact URL'],
      ['Honour robots.txt', 'Site owner stated preferences', 'Fetch once per host, cache, evaluate every URL'],
      ['Crawl-delay / pacing', 'Server capacity and fairness', 'At most one request per delay interval per host'],
      ['Limit concurrency per host', 'Avoid bursts and accidental denial of service', 'One worker per host, parallelism across hosts'],
      ['Backoff with jitter', 'Recovery from 429 and 5xx', 'Exponential waits with random jitter and a retry cap'],
      ['Retry-After', 'Explicit server instruction', 'Sleep at least the stated number of seconds'],
      ['Conditional requests', 'Bandwidth and server load', 'Send If-None-Match / If-Modified-Since, reuse on 304'],
      ['Retry budget and circuit breaker', 'Runaway retries', 'Stop after k attempts and log the failure'],
    ]),
    eq('Backoff schedule and multi-host crawl time', r`t_k=\min\!\left(t_{\max},\;t_0\,2^{k}\right),\qquad T(C)=\frac{n}{C}\ell+\left(\frac{n}{C}-1\right)d`),
    eq('Pages per host and aggregate throughput', r`n_h=\left\lceil\frac{n}{C}\right\rceil,\qquad R=\frac{C}{d+\ell}`),
    p(r`The second formula assumes $n$ pages split evenly over $C$ hosts crawled in parallel, with one worker per host. It makes an important point: adding workers to a single host does not reduce crawl time when the host enforces a delay, because the delay is a property of the host, not of the worker. Parallelism only helps across different hosts. The chart below compares the two situations for 10,000 pages with a one-second delay and 0.2 s latency.`),
    chart({
      title: 'Crawl time for 10,000 pages: one host versus eight hosts in parallel',
      xLabel: 'workers', yLabel: 'crawl time (minutes)',
      caption: 'With a per-host delay of 1 s and 0.2 s latency, one host takes 11,999 s (200 minutes) no matter how many workers are assigned to it. Splitting the same pages over eight hosts divides the time by eight: 1,499 s, about 25 minutes. Workers on one host do not create politeness capacity.',
      series: [
        { name: 'single host, delay 1 s', kind: 'line' as const, pts: Array.from({ length: 8 }, (_, i) => [i + 1, crawlSeconds(10000, 1000, 200) / 60] as [number, number]) },
        { name: 'eight hosts, one worker per host', kind: 'line' as const, pts: Array.from({ length: 8 }, (_, i) => { const w = i + 1; return [w, crawlSeconds(10000 / w, 1000, 200) / 60] as [number, number] }) },
      ],
    }),
    example('Crawling 10,000 pages politely',
      'A site has 10,000 pages, responds in 0.2 s and asks for a crawl-delay of 1 s. How long does a single-host crawl take? How long if the pages are spread over eight hosts that each accept the same delay?',
      ['n = 10,000 pages', 'ℓ = 0.2 s', 'd = 1 s', 'C = 1 host versus C = 8 hosts'],
      r`T(1)=10{,}000(0.2)+9{,}999(1)=2{,}000+9{,}999=11{,}999\ \text{s},\qquad T(8)=1{,}250(0.2)+1{,}249(1)=1{,}499\ \text{s}`,
      [r`Single host: latency $10{,}000\times0.2=2{,}000$ s, delays $9{,}999\times1=9{,}999$ s, total $11{,}999$ s $=3.33$ hours.`, r`Eight hosts: each gets $10{,}000/8=1{,}250$ pages; latency $1{,}250\times0.2=250$ s, delays $1{,}249\times1=1{,}249$ s, total per host $1{,}499$ s.`, r`The eight hosts work in parallel, so the crawl finishes in $1{,}499$ s $\approx25$ minutes.`, r`Assigning eight workers to the single host instead would still take $11{,}999$ s: the delay is per host.`],
      r`About ${f(singleHostSec / 3600, 2)} hours on one host, about ${f(eightHostSec / 60, 0)} minutes across eight hosts. Speed comes from distributing load, not from ignoring per-host limits.`,
      r`This is why large crawlers shard the frontier by host. It is also why a polite crawler on a single small site is slow by design: the site owner's capacity is the constraint.`),
    example('Waiting after a 503 response',
      'A server answers with HTTP 503. With base delay 0.5 s, a cap of 8 s and six retries, what are the waits and the total delay before the crawler gives up?',
      ['t₀ = 0.5 s', 't_max = 8 s', 'six retries (k = 0 to 5)'],
      r`t_k=\min(8,\;0.5\cdot2^{k})\ \text{seconds}`,
      [r`Doubling from 0.5 s gives 0.5, 1, 2, 4, 8, 16 s.`, r`Applying the cap of 8 s gives ${backoff.join(', ')} s.`, r`Sum: $${backoffTotal / 1000}$ s.`, r`If the response carried Retry-After: 30, the crawler should wait at least 30 s for the first retry, not 0.5 s.`],
      r`Waits of ${backoff.join(', ')} s, a total of ${backoffTotal / 1000} s. Add random jitter to each wait so that concurrent clients do not retry together.`,
      r`Backoff protects the server and the crawler. Without a retry budget a permanently failing URL would be retried forever; with one, the crawler records the failure and moves on.`),
    h3('Incremental crawling'),
    p(r`Most pages change rarely. An incremental crawler stores the ETag or Last-Modified header with each URL and sends it back on the next visit as If-None-Match or If-Modified-Since. If nothing changed, the server replies 304 Not Modified with no body, saving bandwidth and server work. The crawler also stores a hash of the extracted record so that a changed page that yields the same record does not trigger downstream work. Sitemaps help here: a sitemap lists canonical URLs and optionally their last modification time, so the crawler can prioritise pages that changed and skip pages that did not. If a share $p$ of pages changed since the last crawl and an average page weighs $s$ bytes, a full crawl transfers $n s$ bytes while an incremental one transfers only $p n s$, a saving of $1-p$.`),
    eq('Bytes transferred by a full and an incremental crawl', r`B_{\text{full}}=n\,s,\qquad B_{\text{inc}}=p\,n\,s,\qquad \text{saving}=1-p`),
    code('typescript',
      "const lastHit = new Map<string, number>()\nfor (const url of frontier) {\n  const host = new URL(url).host\n  const delay = (robotsFor(host).crawlDelay ?? 1) * 1000\n  const wait = (lastHit.get(host) ?? -Infinity) + delay - Date.now()\n  if (wait > 0) await sleep(wait)\n  lastHit.set(host, Date.now())\n  if (!robotsAllows(robotsFor(host), new URL(url).pathname + new URL(url).search)) continue\n  const res = await fetch(url, { headers: { 'User-Agent': 'NeuralisCourseBot/1.0' } })\n  if (res.status === 304) continue\n  if (res.status === 429 || res.status === 503) { await sleep(retryDelay(res.headers.get('Retry-After'))); continue }\n  store(url, res)\n}\n",
      'A per-host pacing loop: compute the earliest allowed time from the host\'s crawl-delay, skip URLs disallowed by robots.txt, and honour Retry-After on throttling responses.'),
    note('warn', 'Politeness is not optional', r`A crawler that ignores crawl-delay, retries aggressively or hides behind rotating user agents imposes real cost on a server that someone else pays for. The technical controls above are simple to implement and are the difference between a guest and an attacker. When a site operator asks you to stop, stop.`),
  ] },
  { id: 'applications', title: 'Applications, Legal and Ethical Limits', kind: 'applications' as const, blocks: [
    p(r`Scraping is used wherever structured data exist only inside pages: monitoring competitors' public prices, assembling research corpora of news or public documents, aggregating job postings, tracking property listings, watching regulatory registers, checking that one's own site renders correctly, and building datasets for evaluation. In each case the extracted records are only as trustworthy as the extractor and the schedule: a selector that silently starts returning zero records after a layout change is worse than an obvious failure, which is why production scrapers monitor record counts and alert on sudden drops.`),
    p(r`The legal picture is layered and jurisdiction-dependent. robots.txt is a technical standard, not a statute, but courts and regulators have treated ignoring it as evidence of bad faith. Terms of service may be a contract that forbids automated access. Copyright protects the expression of pages, not bare facts, yet scraping a whole database can raise database-right issues in some jurisdictions. Personal data — names, profiles, contact details, anything identifying a person — brings data-protection duties such as lawful basis, minimisation and respect for access and deletion requests. None of this is legal advice; when a project matters, ask a qualified lawyer.`),
    eq('Record-count alert rule for a running scraper', r`\text{alert if }\;\big\lvert N_t-\bar N\big\rvert>3\,\sigma_N,\qquad \bar N=\frac{1}{k}\sum_{j=1}^{k}N_{t-j}`),
    table('Risks and mitigations in a scraping project', ['Risk', 'Example', 'Mitigation'], [
      ['Brittle selectors', 'A redesign renames the price class', 'Monitor record counts; prefer stable attributes; keep selector tests'],
      ['JavaScript-rendered content', 'The HTML is an empty shell filled by scripts', 'Use the site\'s JSON endpoints or a headless browser, within the site\'s terms'],
      ['Anti-bot measures', 'CAPTCHAs, IP blocks, rate limits', 'Do not circumvent; slow down, seek permission or use an API'],
      ['Infinite or generated spaces', 'A calendar that links endlessly to next month', 'Bound the crawl by depth, URL patterns and total pages'],
      ['Duplicate content', 'The same product under several URLs', 'Canonicalise URLs; de-duplicate records on a key'],
      ['Stale data', 'Cached prices from weeks ago', 'Store fetch time with each record; re-crawl on a schedule'],
      ['Personal data', 'User profiles scraped from a public forum', 'Minimise, avoid unless necessary, honour data-protection rules'],
      ['Terms-of-service breach', 'Automated access explicitly forbidden', 'Read the terms; request permission; prefer an API'],
      ['Overloading the server', 'Hundreds of parallel requests to one host', 'One worker per host, crawl-delay, backoff, concurrency caps'],
    ]),
    h3('Pitfalls worth naming'),
    list([
      'Storing the raw HTML price string instead of parsing it, then discovering that some prices use a decimal comma.',
      'Resolving relative links against the site root instead of the page URL, which breaks links in nested directories.',
      'Treating robots.txt as a single flat list of patterns instead of groups: a named group replaces the wildcard group.',
      'Assuming an HTTP 200 response contains the data: soft 404 pages and empty search results also return 200.',
      'Ignoring the fragment when de-duplicating URLs, so #section variants multiply the frontier.',
      'Publishing scraped personal data or long verbatim excerpts because the page was publicly reachable.',
      'Running a crawler without monitoring, so a broken selector silently produces an empty dataset.',
    ]),
    note('warn', 'Personal data and lawful basis', r`Under the European Union's General Data Protection Regulation (Regulation (EU) 2016/679) and similar laws elsewhere, collecting personal data requires a lawful basis, must be limited to what is necessary and must respect the rights of the people concerned, including access, rectification and erasure. Public visibility does not automatically make processing lawful. Prefer aggregate or anonymised data, avoid collecting identifiers you do not need, and document why each field is collected.`),
    details('Pre-flight checklist before crawling a site', [
      list([
        'Does an official API, bulk download or sitemap exist?',
        'Does robots.txt allow the paths you intend to fetch for your user agent?',
        'Do the terms of service or licence permit automated collection and the intended reuse?',
        'Does the plan involve personal data, and is there a lawful basis?',
        'Are you identifying your crawler with a contactable User-Agent?',
        'Is the request rate bounded by the crawl-delay and a per-host concurrency limit?',
        'Are retries bounded, with backoff, jitter and Retry-After handling?',
        'Will you monitor record counts and selector health?',
        'Will you stop promptly if the operator asks you to?',
      ], true),
    ]),
    h3('Limitations'),
    p(r`Scraping observes a page at a moment in time and in a layout chosen for people, not for machines. It cannot guarantee completeness — pagination, personalisation and geo-blocking may hide content — nor stability, because the page can change without notice. Extracted records carry no schema guarantee; validation rules are your responsibility. And nothing in the technique grants permission: legality and ethics are separate questions that must be answered before the first request, not after the dataset is built.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: robots.txt, Extraction and Crawl Timing', kind: 'lab' as const, blocks: [
    p(r`The laboratory works entirely offline on the synthetic catalogue and robots.txt used in this planet. You can choose which user agent the crawler claims to be, switch between the catalogue page and the robots.txt file, inspect the parsed rules, test any path against them, choose a selector and see the extracted records with their resolved URLs, and compute crawl time and backoff for your own numbers.`),
    list([
      'Start as PoliteBot/1.0: the * group applies, with crawl-delay 2 s. Switch to AggressiveBot/1.0 and observe that its named group replaces the * group and allows everything with no delay — the robots.txt file permits it, but the ethics do not.',
      'Test /catalogue/private/report and /files/paper.pdf?download=1. The first is blocked because a longer Disallow wins; the second is allowed because the end anchor pins the .pdf pattern to the end of the path, which a query string escapes.',
      'Extract with the selector li.item: five records appear with resolved URLs, parsed prices and stock status. Switch to footer a and see two links, one of which points at a disallowed admin page.',
      'Break the markup by removing a closing tag in the HTML editor and watch the extracted record count fall — the extractor reports what it finds rather than inventing records.',
      'Set pages to 250, delay to 2 s and latency to 150 ms to reproduce the worked example: 535.5 s.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`robots.txt is parsed into groups and evaluated by longest matching pattern, with * as a wildcard and a trailing dollar sign as end anchor; the User-Agent product token selects the named group or falls back to *. Links are extracted from anchors, resolved against the page URL with fragments removed, and checked against robots.txt. Cards are extracted from flat li.item elements, prices are parsed from their text, and crawl time is $n\ell+(n-1)d$ in seconds.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Which HTTP status code tells a crawler to slow down?', options: ['200', '301', '429', '404'], correct: 2, why: '429 Too Many Requests indicates a rate limit; honour Retry-After.' },
      { q: 'In robots.txt, which pattern wins when Disallow: /catalogue/ and Disallow: /catalogue/private/ both match?', options: ['The shorter one', 'The longer one', 'The first one listed', 'Neither'], correct: 1, why: 'Longest matching pattern takes precedence.' },
      { q: 'What does a trailing dollar sign in a robots.txt pattern mean?', options: ['It is a literal dollar sign', 'The pattern must match the end of the path', 'The rule applies only to paid pages', 'It is a comment'], correct: 1, why: 'A trailing dollar sign anchors the match to the end of the path including its query string.' },
      { q: 'A crawler\'s User-Agent is PoliteBot/1.0 and robots.txt has a group for PoliteBot and a group for *. Which applies?', options: ['Both merged', 'Only the * group', 'Only the matching named group', 'Neither'], correct: 2, why: 'A matching named group replaces the wildcard group.' },
      { q: 'Relative href "books/3?ref=list" on page https://example.org/catalogue/page1.html resolves to', options: ['https://example.org/books/3?ref=list', 'https://example.org/catalogue/books/3?ref=list', 'https://example.org/catalogue/page1.html/books/3', 'books/3?ref=list'], correct: 1, why: 'A bare relative path is merged with the directory of the base URL.' },
      { q: 'An extractor emits 40 records, 32 correct, and the gold standard has 40 records. Precision and recall are', options: ['P = 0.80, R = 0.80', 'P = 0.80, R = 1.00', 'P = 1.00, R = 0.80', 'P = 0.64, R = 0.64'], correct: 0, why: 'P = 32/40 = 0.80 and R = 32/40 = 0.80.' },
      { q: 'Why does adding workers to a single host usually not speed up a polite crawl?', options: ['HTTP is single-threaded', 'The crawl-delay is a per-host limit', 'robots.txt forbids parallel requests', 'Workers cannot share a frontier'], correct: 1, why: 'The delay bounds requests per host; parallelism helps only across hosts.' },
      { q: 'Which header pair enables a conditional request that can return 304?', options: ['Accept / Content-Type', 'If-None-Match / ETag', 'Retry-After / 429', 'User-Agent / robots.txt'], correct: 1, why: 'The crawler sends back the stored ETag in If-None-Match; 304 means unchanged.' },
    ]),
    exercises([
      { level: 'basic', q: 'What does an empty "Disallow:" line in a robots.txt group mean?', answer: 'Nothing is disallowed for that group: the crawler may fetch everything.' },
      { level: 'basic', q: 'Resolve /books/1 and ../books/9 against https://example.org/catalogue/page1.html.', answer: 'https://example.org/books/1 and https://example.org/books/9.' },
      { level: 'intermediate', q: 'A site has 400 pages, latency 0.2 s and crawl-delay 1.5 s. Compute the sequential crawl time in minutes.', hint: 'T = nℓ + (n − 1)d.', answer: '400 × 0.2 = 80 s; 399 × 1.5 = 598.5 s; total 678.5 s ≈ 11.31 minutes.' },
      { level: 'intermediate', q: 'An extractor emits 60 records of which 54 are correct, and misses 6 true records. Compute P, R and F1.', answer: 'P = 54/60 = 0.90; R = 54/60 = 0.90; F1 = 0.90.' },
      { level: 'challenge', q: 'robots.txt for * contains: Disallow: /private, Allow: /private/public, Disallow: /private/public/secret. Decide /private/x, /private/public/doc and /private/public/secret/key, and explain.', hint: 'Compare pattern lengths.', answer: '/private/x blocked by /private (length 8). /private/public/doc allowed: Allow /private/public (length 15) beats Disallow /private (8). /private/public/secret/key blocked: Disallow /private/public/secret (length 22) beats the allow.' },
      { level: 'challenge', q: 'A crawler receives 503 responses with Retry-After: 20 and its own backoff schedule is 1, 2, 4, 8 s. What should it wait before the first retry, and why?', answer: 'At least 20 s: Retry-After is the server\'s explicit instruction and takes precedence over the crawler\'s own shorter backoff.' },
    ]),
    refs([
      'Koster, M., Illyes, G., Zeller, H. and Sassman, L. (2022). Robots Exclusion Protocol. IETF RFC 9309. https://www.rfc-editor.org/rfc/rfc9309',
      'Fielding, R., Nottingham, M. and Reschke, J. (2022). HTTP Semantics. IETF RFC 9110. https://www.rfc-editor.org/rfc/rfc9110',
      'Berners-Lee, T., Fielding, R. and Masinter, L. (2005). Uniform Resource Identifier (URI): Generic Syntax. IETF RFC 3986. https://www.rfc-editor.org/rfc/rfc3986',
      'Fielding, R. T. and Taylor, R. N. (2002). Principled Design of the Modern Web Architecture. ACM Transactions on Internet Technology, 2(2), 115–150. https://doi.org/10.1145/514183.514185',
      'WHATWG. HTML Living Standard: parsing HTML documents. https://html.spec.whatwg.org/multipage/parsing.html',
      'Sitemaps.org. Sitemap Protocol. https://www.sitemaps.org/protocol.html',
      'W3C. Selectors Level 3 (CSS selector syntax). https://www.w3.org/TR/selectors-3/',
      'Beautiful Soup documentation. https://www.crummy.com/software/BeautifulSoup/bs4/doc/',
      'Scrapy documentation: architecture, politeness and AutoThrottle. https://docs.scrapy.org/',
      'Regulation (EU) 2016/679 of the European Parliament and of the Council (General Data Protection Regulation). https://eur-lex.europa.eu/eli/reg/2016/679/oj',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'scraping', title: 'Web Scraping', subtitle: 'Responsible extraction from web pages: HTTP, robots.txt, parsing and politeness',
  intro: r`Web pages are written for people; datasets are read by programs. This planet covers the path between the two: how HTTP requests and URLs work, how robots.txt states what a crawler may fetch, how HTML is parsed into records and scored for precision and recall, and how a polite crawler paces itself across hosts. Every example runs on a seeded synthetic catalogue and robots.txt file that you can inspect and edit in the interactive laboratory — no live website is contacted.`,
}, chapters)
export default content
