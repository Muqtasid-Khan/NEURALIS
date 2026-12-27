import {useState} from 'react'
import {FIELDS,type Content,type Key} from '../../api/_schema'
import {TOKEN_KEY} from '../cms/useContent'
import type {Doc} from '../../api/_handler'
const box={display:'block',width:'100%',padding:10,margin:'4px 0 14px',borderRadius:8,border:'1px solid #c9a66b66',background:'#0b1824',color:'#f6efe2'}
const btn={minHeight:44,padding:'0 16px',marginRight:8,borderRadius:999,border:'1px solid #c9a66b',color:'#f6efe2',background:'#152838'}
export default function AdminPage(){
 const [token,setToken]=useState(''),[doc,setDoc]=useState<Doc>(),[form,setForm]=useState<Content>(),[note,setNote]=useState(''),[busy,setBusy]=useState(false)
 const dirty=!!doc&&JSON.stringify(form)!==JSON.stringify(doc.draft)
 async function call(method:string,body?:unknown,done='Signed in.'){
  setBusy(true);setNote('Working…')
  try{
   const r=await fetch('/api/content?draft=1',{method,headers:{authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined})
   const data=await r.json()
   if(!r.ok){setNote(data.error);return}
   sessionStorage.setItem(TOKEN_KEY,token);setDoc(data);setForm(data.draft);setNote(done)
  }catch{setNote('Content service unavailable. Check storage configuration.')}finally{setBusy(false)}
 }
 return <main style={{maxWidth:720,margin:'0 auto',padding:'32px 16px 96px',color:'#f6efe2'}}>
 <h1 style={{color:'#e3c48e'}}>NOESITARA content dashboard</h1><p role="status">{note}</p>
 {!doc||!form?<form onSubmit={e=>{e.preventDefault();void call('GET')}}><label>Admin token<input type="password" autoComplete="current-password" value={token} onChange={e=>setToken(e.target.value)} style={box}/></label><button style={btn} disabled={busy}>Sign in</button></form>:<>
 {(Object.keys(FIELDS) as Key[]).map(k=><label key={k}>{FIELDS[k].label}<input value={form[k]} maxLength={FIELDS[k].max} onChange={e=>setForm({...form,[k]:e.target.value})} style={box}/></label>)}
 <button style={btn} disabled={busy||!dirty} onClick={()=>call('PUT',{content:form},'Draft saved.')}>Save draft</button>
 <button style={btn} disabled={busy||dirty} onClick={()=>{location.href='/?preview=1'}}>Preview draft</button>
 <button style={btn} disabled={busy||dirty} onClick={()=>{if(confirm('Publish the saved draft?'))void call('POST',{action:'publish'},'Published.')}}>Publish</button>
 <h2>Previous versions</h2>{doc.history.length===0&&<p>None yet.</p>}
 {doc.history.map((h,i)=><p key={h.at}>{new Date(h.at).toLocaleString()} <button style={btn} disabled={busy} onClick={()=>{if(confirm('Replace draft with this version?'))void call('POST',{action:'restore',index:i},'Restored to draft.')}}>Restore</button></p>)}
 </>}</main>
}
