import {DEFAULTS,sanitize,type Content} from './_schema.js'
export interface Doc {draft:Content; published:Content; history:{at:string;content:Content}[]}
export interface Store {read():Promise<Doc|null>;write(doc:Doc):Promise<void>}
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}})
function allowed(req:Request,token:string|undefined){
 if(!token||token.length<24)return false
 const given=req.headers.get('authorization')??'',want='Bearer '+token
 let diff=given.length^want.length
 for(let i=0;i<want.length;i++)diff|=want.charCodeAt(i)^(given.charCodeAt(i)||0)
 return diff===0
}
export async function handle(req:Request,store:Store|null,token:string|undefined):Promise<Response>{
 const draft=new URL(req.url).searchParams.has('draft')
 if(req.method==='GET'&&!draft){
  try{return json({published:sanitize((await store?.read())?.published)})}catch{return json({published:DEFAULTS})}
 }
 if(!allowed(req,token))return json({error:'Not authorised'},401)
 if(!store)return json({error:'Storage is not configured'},503)
 try{
  const doc=(await store.read())??{draft:DEFAULTS,published:DEFAULTS,history:[]}
  if(req.method==='GET')return json(doc)
  const body=await req.json().catch(()=>null) as {action?:string;content?:unknown;index?:number}|null
  if(req.method==='PUT'&&body?.content)doc.draft=sanitize(body.content)
  else if(req.method==='POST'&&body?.action==='publish'){
   doc.history=[{at:new Date().toISOString(),content:doc.published},...doc.history].slice(0,20)
   doc.published=doc.draft
  }else if(req.method==='POST'&&body?.action==='restore'&&doc.history[body.index??-1])doc.draft=sanitize(doc.history[body.index!].content)
  else return json({error:'Bad request'},400)
  await store.write(doc);return json(doc)
 }catch{return json({error:'Storage request failed'},502)}
}
