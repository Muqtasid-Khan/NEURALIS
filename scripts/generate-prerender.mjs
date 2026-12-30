import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const root = process.cwd()
const dist = resolve(root, 'dist')
const template = await readFile(resolve(dist, 'index.html'), 'utf8')
const universe = await readFile(resolve(root, 'src/data/universe.ts'), 'utf8')
const knowledge = await readFile(resolve(root, 'src/data/planetKnowledge.ts'), 'utf8')
const base = 'https://noesitara.vercel.app'

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])

const questions = new Map(
  [...knowledge.matchAll(/^\s*\['([^']+)'\s*,\s*'((?:\\.|[^'])*)'/gm)]
    .map(match => [match[1], match[2].replace(/\\'/g, "'")])
)

const pages = [
  {
    path: '/',
    title: 'NOESITARA — A Universe of Knowledge',
    description: 'Explore an immersive universe of machine learning: ten galaxies, 100 learning planets, and interactive laboratories.',
    heading: 'NOESITARA: A Universe of Knowledge',
    body: 'Explore machine learning through mathematical foundations, algorithms, data science, visualization, simulation and practical applications.',
    links: [{ path: '/universe', label: 'Explore the learning universe' }]
  },
  {
    path: '/universe',
    title: 'Explore the Learning Universe — NOESITARA',
    description: 'Explore ten interconnected galaxies covering machine-learning algorithms, mathematical foundations, data science and interactive experiments.',
    heading: 'Explore the Learning Universe',
    body: 'Navigate ten subject galaxies and their learning planets, from core machine-learning algorithms to mathematics, scientific computing and assessment.',
    links: []
  },
  {
    path: '/readiness',
    title: 'Learning Readiness — NOESITARA',
    description: 'Review the learning roadmap, topic coverage and preparation resources across the NOESITARA machine-learning universe.',
    heading: 'Learning Readiness',
    body: 'Review topic coverage and use the learning roadmap to plan a structured journey through machine learning.',
    links: [{ path: '/universe', label: 'Browse all galaxies' }]
  }
]

const galaxyPattern = /\{ id: '([^']+)', n: (\d+), title: '([^']+)', short: '([^']+)', color: '[^']+',\s*\n\s*purpose: '([^']+)',\s*\n\s*planets: \[([\s\S]*?)\]\s*\}/g
for (const match of universe.matchAll(galaxyPattern)) {
  const [, id, , title, short, purpose, planetBlock] = match
  const planets = [...planetBlock.matchAll(/P\('([^']+)',\s*'((?:\\.|[^'])*)',\s*'((?:\\.|[^'])*)'/g)]
    .map(item => ({ id: item[1], title: item[2].replace(/\\'/g, "'"), blurb: item[3].replace(/\\'/g, "'") }))
    .filter(planet => questions.has(planet.id))

  pages.push({
    path: '/galaxy/' + id,
    title: title + ' — NOESITARA',
    description: purpose,
    heading: title,
    body: purpose,
    links: planets.map(planet => ({ path: '/galaxy/' + id + '/' + planet.id, label: planet.title }))
  })

  for (const planet of planets) {
    pages.push({
      path: '/galaxy/' + id + '/' + planet.id,
      title: planet.title + ' · ' + short + ' — NOESITARA',
      description: planet.blurb + ' ' + questions.get(planet.id),
      heading: planet.title,
      body: planet.blurb + ' ' + questions.get(planet.id),
      links: [{ path: '/galaxy/' + id, label: 'Back to ' + title }]
    })
  }
}

// The text stays in the HTML for crawlers but is not painted while the app loads, so it cannot flash before the intro.
// It reappears after 10 s if the app never starts, and is always visible when scripting is off.
const hideWhileLoading = '<style>@media (scripting: enabled){.ns-prerender{visibility:hidden;animation:ns-prerender-show 0s 10s forwards}}@keyframes ns-prerender-show{to{visibility:visible}}</style>'

function render(page) {
  const canonical = base + (page.path === '/' ? '/' : page.path)
  const summary = '<main class="ns-prerender"><h1>' + escapeHtml(page.heading) + '</h1><p>' + escapeHtml(page.body) + '</p>' +
    (page.links.length ? '<nav aria-label="Related learning topics"><ul>' +
      page.links.map(link => '<li><a href="' + escapeHtml(link.path) + '">' + escapeHtml(link.label) + '</a></li>').join('') +
      '</ul></nav>' : '') + '</main>'

  return template
    .replace(/<title>[^<]*<\/title>/, '<title>' + escapeHtml(page.title) + '</title>')
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, '<meta name="description" content="' + escapeHtml(page.description) + '"/>')
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, '<meta property="og:title" content="' + escapeHtml(page.title) + '"/>')
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, '<meta property="og:description" content="' + escapeHtml(page.description) + '"/>')
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, '<link rel="canonical" href="' + canonical + '"/>')
    .replace('<div id="root"></div>', '<div id="root">' + summary + '</div>')
    .replace('</head>', hideWhileLoading + '</head>')
}

for (const page of pages) {
  const output = page.path === '/'
    ? resolve(dist, 'index.html')
    : resolve(dist, page.path.slice(1), 'index.html')
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, render(page))
}

console.log('Generated ' + pages.length + ' route-specific HTML pages for search crawlers.')
