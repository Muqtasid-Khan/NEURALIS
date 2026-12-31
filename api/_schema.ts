const f=(label:string,value:string,max=80)=>({label,value,max})
export const FIELDS={'intro.eyebrow':f('Intro eyebrow','A UNIVERSE OF MATHEMATICAL KNOWLEDGE'),'intro.title':f('Intro title','NOESITARA',24),'intro.subtitle':f('Intro subtitle','Enter a cosmos of definitions, derivations and living experiments.',160),'intro.skip':f('Skip button','Skip intro',24),'intro.stat1':f('First statistic','100 PLANETS',30),'intro.stat2':f('Second statistic','10 GALAXIES',30),'intro.stat3':f('Third statistic','ONE OBSERVATORY',30),'footer.credit':f('Footer credit','Designed & developed by Muqtasid Khan',100),'footer.tagline':f('Footer tagline','Powered by mathematics and curiosity',100),'seo.title':f('Home title','NOESITARA',70),'seo.description':f('Home description','An interactive universe of machine learning and mathematics.',170)}
export type Key=keyof typeof FIELDS
export type Content=Record<Key,string>
export const DEFAULTS=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,v.value])) as Content
export interface GalaxyOverride{title?:string;short?:string;purpose?:string;color?:string}
export interface PlanetOverride{title?:string;blurb?:string;knowledge?:Record<string,string>;units?:unknown;guide?:unknown}
export interface CmsOverrides{galaxies:Record<string,GalaxyOverride>;planets:Record<string,PlanetOverride>}
export const EMPTY_CMS:CmsOverrides={galaxies:{},planets:{}}
export function sanitize(input:unknown):Content{const src=(input??{}) as Record<string,unknown>;return Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,typeof src[k]==='string'?(src[k] as string).trim().slice(0,v.max)||v.value:v.value])) as Content}
export function sanitizeCms(input:unknown):CmsOverrides{if(!input||typeof input!=='object'||Array.isArray(input))return EMPTY_CMS;const src=input as Record<string,unknown>,clean=(v:unknown)=>JSON.parse(JSON.stringify(v??{})),g=src.galaxies&&typeof src.galaxies==='object'&&!Array.isArray(src.galaxies)?src.galaxies:{},p=src.planets&&typeof src.planets==='object'&&!Array.isArray(src.planets)?src.planets:{};return{galaxies:clean(g),planets:clean(p)} as CmsOverrides}

const BLOCK_TYPES=new Set(['p','h3','eq','def','note','list','table','chart','example','code','details','quiz','exercises','lab','refs','image','video','pdf','columns','motion'])
function validBlocks(value:unknown,depth=0):boolean{
 if(!Array.isArray(value)||depth>8)return false
 return value.every((raw)=>{if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as Record<string,unknown>;if(typeof b.t!=='string'||!BLOCK_TYPES.has(b.t))return false
  if(b.t==='details'||b.t==='motion')return validBlocks(b.blocks,depth+1)
  if(b.t==='columns')return Array.isArray(b.columns)&&b.columns.length>0&&b.columns.length<=4&&b.columns.every((col)=>!!col&&typeof col==='object'&&validBlocks((col as Record<string,unknown>).blocks,depth+1))
  if(b.t==='image'||b.t==='video'||b.t==='pdf')return typeof b.src==='string'&&b.src.startsWith('https://')
  if(b.t==='quiz')return Array.isArray(b.items)&&b.items.every((x)=>!!x&&typeof x.q==='string'&&Array.isArray(x.options)&&Number.isInteger(x.correct))
  if(b.t==='table')return Array.isArray(b.head)&&Array.isArray(b.rows)&&b.rows.every(Array.isArray)
  if(b.t==='list'||b.t==='refs')return Array.isArray(b.items)
  if(b.t==='exercises')return Array.isArray(b.items)
  if(b.t==='chart')return !!b.chart&&typeof b.chart==='object'
  if(b.t==='example')return Array.isArray(b.given)&&Array.isArray(b.steps)
  if(b.t==='code')return typeof b.code==='string'
  if(b.t==='eq')return typeof b.tex==='string'
  if(b.t==='p'||b.t==='h3')return typeof b.text==='string'
  if(b.t==='def')return typeof b.term==='string'&&typeof b.text==='string'
  if(b.t==='note')return typeof b.title==='string'&&typeof b.text==='string'
  return true
 })
}
export function validateCmsGuides(input:unknown):boolean{
 if(!input||typeof input!=='object'||Array.isArray(input))return false
 const planets=(input as Record<string,unknown>).planets
 if(!planets||typeof planets!=='object'||Array.isArray(planets))return true
 return Object.values(planets as Record<string,unknown>).every((raw)=>{if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const guide=(raw as Record<string,unknown>).guide;if(guide===undefined)return true;if(!guide||typeof guide!=='object'||Array.isArray(guide))return false;const g=guide as Record<string,unknown>;return typeof g.id==='string'&&Array.isArray(g.chapters)&&g.chapters.every((ch)=>!!ch&&typeof ch==='object'&&typeof (ch as Record<string,unknown>).title==='string'&&Array.isArray((ch as Record<string,unknown>).blocks)&&validBlocks((ch as Record<string,unknown>).blocks))})
}

/** Live universe size. Mirrors src/data/universe.ts (PLANET_COUNT / GALAXIES.length); the test
 *  suite asserts they agree, and the client reconciles against the registry at runtime too. */
export const UNIVERSE_SIZE = { planets: 100, galaxies: 10 } as const
/** A CMS document saved during the 97-planet era still carries that count in its intro
 *  statistics. Rewrite plain "<n> PLANETS" / "<n> GALAXIES" values that disagree with the
 *  live universe so the opening sequence can never announce fewer worlds than exist. */
export function reconcileStats(input: Content, planets: number = UNIVERSE_SIZE.planets, galaxies: number = UNIVERSE_SIZE.galaxies): Content {
  const fix = (value: string, actual: number, word: RegExp) => {
    const m = /^(\d[\d,]*)\s+(\S.*)$/.exec(value.trim())
    if (!m || !word.test(m[2])) return value
    const current = Number(m[1].replace(/,/g, ''))
    return current === actual ? value : String(actual) + ' ' + m[2]
  }
  const stat1 = fix(input['intro.stat1'], planets, /^PLANETS?$/i)
  const stat2 = fix(input['intro.stat2'], galaxies, /^GALAX(?:Y|IES)$/i)
  return stat1 === input['intro.stat1'] && stat2 === input['intro.stat2'] ? input : { ...input, 'intro.stat1': stat1, 'intro.stat2': stat2 }
}
