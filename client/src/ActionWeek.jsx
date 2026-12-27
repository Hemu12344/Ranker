import {Link} from 'react-router-dom'
import {useState,useEffect} from 'react'
import api from './src/services/api'
import {plan} from './growthPlan.mjs'
const titles=['Review your profile','Contact & hours','Photo & pricing','Create a campaign','Share with customers','Follow up','Review results']
function jump(id){
 const el=document.getElementById(id)
 if(!el)return
 if(el.closest('details'))el.closest('details').open=true
 el.scrollIntoView({block:'center'})
 el.querySelector('input,textarea')?.focus({preventScroll:true})
}
export default function ActionWeek({b,a,pending,onPrepare}){
 const path='/campaigns/'+b._id+'/plan/current'
 const [doc,set]=useState(null),[message,note]=useState(''),[busy,lock]=useState(false),[day,pick]=useState(1)
 useEffect(()=>{
  let live=true
  api.get(path).then(r=>{if(live){set(r.data);pick(titles.findIndex((_,i)=>!r.data.done?.includes(i+1))+1||7)}}).catch(()=>{if(live)note('Unable to load progress. Restart the updated server and reload.')})
  return()=>{live=false}
 },[path])
 async function update(v){
  lock(true);note('')
  try{
   const r=await api.patch(path,v)
   set(r.data);note('Saved for '+b.name)
   if(v.complete&&day<7)pick(day+1)
   if(v.restart)pick(1)
  }catch(e){note(e.response?.data?.message||'Save failed. Please retry.')}
  finally{lock(false)}
 }
 const done=doc?.done||[]
 const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([b.name,b.area,b.city,b.country].filter(Boolean).join(' '))
 const follow='Hi, following up on your enquiry with '+b.name+'. Would you like a quote or more details?'
 const form=(fields)=><form key={day} onSubmit={e=>{e.preventDefault();update(Object.fromEntries(new FormData(e.currentTarget)))}}>
 {fields.map(([key,label,n])=><label key={key}>{label}<input name={key} maxLength={n} defaultValue={doc[key]||''}/></label>)}<button disabled={busy}>Save details</button></form>
 return <div className="gw-actions">
 <div className="gvbar"><strong>Your 7-day plan</strong><span>{done.length}/7 confirmed</span></div>
 {doc&&<><div className="gw-tabs">{titles.map((t,i)=><button key={t} disabled={busy} aria-pressed={day===i+1} aria-label={'Day '+(i+1)+' '+t} onClick={()=>{pick(i+1);note('')}}>{done.includes(i+1)?'✓ ':''}{i+1}</button>)}</div>
 <article><strong>Day {day} · {titles[day-1]}</strong><p>{plan(b,a)[day-1]}</p>
 {day===1&&<div className="gvrow">{pending.map(f=><button key={f.key} onClick={()=>jump('fix-'+f.key)}>{f.title}</button>)}<a href={maps} target="_blank" rel="noreferrer">Find listing on Maps ↗</a></div>}
 {day===2&&<><a href={maps} target="_blank" rel="noreferrer">Compare public details ↗</a>{form([['contact','Public contact',42],['hours','Business hours',120]])}</>}
 {day===3&&<>{form([['quote','Price or how to get a quote',90]])}<Link to={'/dashboard/marketing?business='+b._id+'#creative-photo'}>Choose poster photo</Link></>}
 {day===4&&<><p>Uses saved contact, hours and pricing. Review before sharing.</p><button onClick={()=>onPrepare(doc)}>Prepare new draft</button></>}
 {day===5&&<><p>Download the PNG and attach it yourself. WhatsApp opens with text only.</p><Link to={'/dashboard/marketing?business='+b._id+'#share-campaign'}>Review sharing options</Link></>}
 {day===6&&<><p>{follow}</p><div className="gvrow"><a target="_blank" rel="noreferrer" href={'https://wa.me/?text='+encodeURIComponent(follow)}>Open follow-up in WhatsApp ↗</a><Link to={'/dashboard/marketing?business='+b._id+'#campaign-results'}>Record enquiries</Link><Link to={"/dashboard/leads?business="+b._id}>Open Lead CRM</Link></div></>}
 {day===7&&<><Link to={'/dashboard/marketing?business='+b._id+'#campaign-results'}>Review campaign totals</Link>{form([['review','What will you change next week?',400]])}</>}
 </article>
 <div className="gvbar"><button className="gvsave" disabled={busy} onClick={()=>update({day,complete:!done.includes(day)})}>{done.includes(day)?'Undo completion':'Mark done'}</button>
 {done.length===7&&<button disabled={busy} onClick={()=>confirm('Clear checkmarks and review note? Other details are kept.')&&update({restart:true})}>Restart plan</button>}</div>
 <p>Save edits before changing days. Completion is self-reported.</p></>}
 <p role="status">{message}</p></div>
}
