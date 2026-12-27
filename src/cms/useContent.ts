import {useSyncExternalStore} from 'react'
import {DEFAULTS,sanitize,type Content} from '../../api/_schema'
export const TOKEN_KEY='noesitara-admin'
let content:Content=DEFAULTS,started=false
const listeners=new Set<()=>void>()
async function load(){
 try{
  const preview=new URLSearchParams(location.search).has('preview')
  const token=preview?sessionStorage.getItem(TOKEN_KEY):null
  const r=await fetch(token?'/api/content?draft=1':'/api/content',token?{headers:{authorization:'Bearer '+token}}:undefined)
  if(!r.ok)return
  const data=await r.json()
  content=sanitize(token?data.draft:data.published)
  listeners.forEach(l=>l())
 }catch{/* keep defaults */}
}
const subscribe=(l:()=>void)=>{
 listeners.add(l)
 if(!started&&typeof window!=='undefined'){started=true;void load()}
 return ()=>{listeners.delete(l)}
}
export const useContent=()=>useSyncExternalStore(subscribe,()=>content,()=>DEFAULTS)
