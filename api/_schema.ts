const f=(label:string,value:string,max=80)=>({label,value,max})
export const FIELDS={'intro.eyebrow':f('Intro eyebrow','A UNIVERSE OF MATHEMATICAL KNOWLEDGE'),'intro.title':f('Intro title','NOESITARA',24),'intro.subtitle':f('Intro subtitle','Enter a cosmos of definitions, derivations and living experiments.',160),'intro.skip':f('Skip button','Skip intro',24),'intro.stat1':f('First statistic','97 PLANETS',30),'intro.stat2':f('Second statistic','10 GALAXIES',30),'intro.stat3':f('Third statistic','ONE OBSERVATORY',30),'footer.credit':f('Footer credit','Designed & developed by Muqtasid Khan',100),'footer.tagline':f('Footer tagline','Powered by mathematics and curiosity',100),'seo.title':f('Home title','NOESITARA',70),'seo.description':f('Home description','An interactive universe of machine learning and mathematics.',170)}
export type Key=keyof typeof FIELDS
export type Content=Record<Key,string>
export const DEFAULTS=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,v.value])) as Content
export interface GalaxyOverride{title?:string;short?:string;purpose?:string;color?:string}
export interface PlanetOverride{title?:string;blurb?:string;knowledge?:Record<string,string>;units?:unknown;guide?:unknown}
export interface CmsOverrides{galaxies:Record<string,GalaxyOverride>;planets:Record<string,PlanetOverride>}
export const EMPTY_CMS:CmsOverrides={galaxies:{},planets:{}}
export function sanitize(input:unknown):Content{const src=(input??{}) as Record<string,unknown>;return Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,typeof src[k]==='string'?(src[k] as string).trim().slice(0,v.max)||v.value:v.value])) as Content}
export function sanitizeCms(input:unknown):CmsOverrides{if(!input||typeof input!=='object'||Array.isArray(input))return EMPTY_CMS;const src=input as Record<string,unknown>,clean=(v:unknown)=>JSON.parse(JSON.stringify(v??{})),g=src.galaxies&&typeof src.galaxies==='object'&&!Array.isArray(src.galaxies)?src.galaxies:{},p=src.planets&&typeof src.planets==='object'&&!Array.isArray(src.planets)?src.planets:{};return{galaxies:clean(g),planets:clean(p)} as CmsOverrides}
