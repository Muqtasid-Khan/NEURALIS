import{DEFAULTS,EMPTY_CMS,reconcileStats,sanitize,sanitizeCms,type Content,type CmsOverrides,validateCmsGuides}from'./_schema.js'
export interface Doc{draft:Content;published:Content;cmsDraft:CmsOverrides;cmsPublished:CmsOverrides;history:{at:string;content:Content;cms?:CmsOverrides}[]}
export interface Store{read():Promise<Doc|null>;write(doc:Doc):Promise<void>}
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}})
function equal(a:string,b:string){let d=a.length^b.length;for(let i=0;i<b.length;i++)d|=b.charCodeAt(i)^(a.charCodeAt(i)||0);return d===0}
function allowed(req:Request,token?:string,user?:string,pass?:string){const h=req.headers.get('authorization')??'';if(token&&token.length>=24&&equal(h,'Bearer '+token))return true;return!!user&&!!pass&&equal(h,'Basic '+btoa(user+':'+pass))}
function migrate(raw:Doc|null):Doc{if(!raw)return{draft:DEFAULTS,published:DEFAULTS,cmsDraft:EMPTY_CMS,cmsPublished:EMPTY_CMS,history:[]};return{...raw,draft:reconcileStats(sanitize(raw.draft)),published:reconcileStats(sanitize(raw.published)),cmsDraft:sanitizeCms(raw.cmsDraft),cmsPublished:sanitizeCms(raw.cmsPublished),history:Array.isArray(raw.history)?raw.history:[]}}
export async function handle(req:Request,store:Store|null,token?:string,user?:string,pass?:string):Promise<Response>{
 const draft=new URL(req.url).searchParams.has('draft')
 if(req.method==='GET'&&!draft){try{const d=migrate(await store?.read()??null);return json({published:d.published,cmsPublished:d.cmsPublished})}catch{return json({published:DEFAULTS,cmsPublished:EMPTY_CMS})}}
 if(!allowed(req,token,user,pass))return json({error:'Invalid username or password'},401)
 if(!store)return json({error:'Storage is not configured. Configure Vercel KV/Redis first.'},503)
 try{const doc=migrate(await store.read());if(req.method==='GET')return json(doc)
 const b=await req.json().catch(()=>null) as {action?:string;content?:unknown;cms?:unknown;index?:number}|null
 if(req.method==='PUT'&&b){if(b.cms&&!validateCmsGuides(b.cms))return json({error:'Invalid lesson guide: check chapter structure, supported block types and nested content.'},400);if(b.content)doc.draft=sanitize(b.content);if(b.cms)doc.cmsDraft=sanitizeCms(b.cms)}
 else if(req.method==='POST'&&b?.action==='publish'){doc.history=[{at:new Date().toISOString(),content:doc.published,cms:doc.cmsPublished},...doc.history].slice(0,20);doc.published=doc.draft;doc.cmsPublished=doc.cmsDraft}
 else if(req.method==='POST'&&b?.action==='restore'&&doc.history[b.index??-1]){const v=doc.history[b.index!];doc.draft=sanitize(v.content);doc.cmsDraft=sanitizeCms(v.cms)}
 else return json({error:'Bad request'},400)
 await store.write(doc);return json(doc)}catch{return json({error:'Storage request failed'},502)}
}
