import{useSyncExternalStore}from'react'
import{DEFAULTS,EMPTY_CMS,sanitize,type Content,type CmsOverrides}from'../../api/_schema'
import{reconcileUniverseStats}from'./stats'
const FALLBACK:Content=reconcileUniverseStats(DEFAULTS)
let content:Content=FALLBACK,cms:CmsOverrides=EMPTY_CMS,started=false
const listeners=new Set<()=>void>()
async function load(){try{const r=await fetch('/api/content');if(!r.ok)return;const d=await r.json();content=reconcileUniverseStats(sanitize(d.published));cms=d.cmsPublished??EMPTY_CMS;listeners.forEach(l=>l())}catch{/* keep bundled defaults */}}
const subscribe=(l:()=>void)=>{listeners.add(l);if(!started&&typeof window!=='undefined'){started=true;void load()}return()=>{listeners.delete(l)}}
export const useContent=()=>useSyncExternalStore(subscribe,()=>content,()=>FALLBACK)
export const useCmsContent=()=>useSyncExternalStore(subscribe,()=>cms,()=>EMPTY_CMS)
