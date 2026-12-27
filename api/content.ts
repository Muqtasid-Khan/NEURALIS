import{handle,type Store}from'./_handler.js'
declare const process:{env:Record<string,string|undefined>}
export function redisStore(url=process.env.KV_REST_API_URL??process.env.UPSTASH_REDIS_REST_URL,key=process.env.KV_REST_API_TOKEN??process.env.UPSTASH_REDIS_REST_TOKEN):Store|null{if(!url||!key)return null;const run=async(command:string[])=>{const r=await fetch(url,{method:'POST',headers:{authorization:'Bearer '+key},body:JSON.stringify(command)});if(!r.ok)throw Error('storage');const d=await r.json() as{result:string|null;error?:string};if(d.error)throw Error('storage');return d.result};return{read:async()=>{const v=await run(['GET','noesitara:content']);return v?JSON.parse(v):null},write:async doc=>{await run(['SET','noesitara:content',JSON.stringify(doc)])}}}
const serve=(req:Request)=>handle(req,redisStore(),process.env.ADMIN_TOKEN,process.env.ADMIN_USERNAME,process.env.ADMIN_PASSWORD)
export const GET=serve,PUT=serve,POST=serve
