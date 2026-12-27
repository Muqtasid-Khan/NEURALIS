import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const universe = readFileSync(resolve(root, 'src/data/universe.ts'), 'utf8')
const knowledge = readFileSync(resolve(root, 'src/data/planetKnowledge.ts'), 'utf8')
const base = 'https://noesitara.vercel.app'

const publishedPlanetIds = new Set(
  [...knowledge.matchAll(/^\s*\['([^']+)'\s*,/gm)].map(match => match[1])
)
const urls = new Set(['/', '/universe', '/readiness'])

const galaxyPattern = /\{ id: '([^']+)', n: \d+,[\s\S]*?planets: \[([\s\S]*?)\]\s*\}/g
for (const match of universe.matchAll(galaxyPattern)) {
  const galaxyId = match[1]
  const planetBlock = match[2]
  urls.add('/galaxy/' + galaxyId)
  for (const planet of planetBlock.matchAll(/P\('([^']+)'/g)) {
    if (publishedPlanetIds.has(planet[1])) {
      urls.add('/galaxy/' + galaxyId + '/' + planet[1])
    }
  }
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...urls].map(path => '  <url><loc>' + base + path + '</loc></url>'),
  '</urlset>',
  ''
].join('\n')

writeFileSync(resolve(root, 'public/sitemap.xml'), xml)
console.log('Generated sitemap with ' + urls.size + ' URLs (' + publishedPlanetIds.size + ' knowledge entries).')
