import {useState,useEffect} from 'react'
import api from './src/services/api'
import ActionWeek from './ActionWeek'
import {report} from './growthPlan.mjs'
import './growthCheck.css'
const fields={
 business_description:['description'],website_url:['website'],google_business_profile:['googleBusinessUrl'],
 location_details:['country','state','city'],offerings:['services','products'],keywords:['keywords'],service_areas:['serviceAreas'],business_aliases:['aliases']
}
const lists=['services','products','aliases','keywords','serviceAreas']
function download(b,a){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([report(b,a)],{type:'text/plain;charset=utf-8'}))
 el.download='Growth-plan.txt'
 el.click()
 setTimeout(()=>URL.revokeObjectURL(el.href),1000)
}
function Fix({b,item,apply,busy}){
 const [values,set]=useState({})
 if(item.key==='social_profiles')return <form onSubmit={e=>{
 e.preventDefault()
 const value=new FormData(e.currentTarget).get('profile').trim()
 const url=new URL(value)
 if(!['https:','http:'].includes(url.protocol))return
 apply({socialProfiles:{...b.socialProfiles,official:value}})
 }}><label>Official social profile<input type="url" name="profile" pattern="https?://.+" required placeholder="https://…" maxLength={400}/></label><button disabled={busy}>Save &amp; recheck</button></form>
 const keys=fields[item.key]||[]
 if(!keys.length)return null
 function submit(e){
  e.preventDefault()
  const patch={}
  for(const k of keys)if(values[k]?.trim())patch[k]=lists.includes(k)?[...new Set(values[k].split(',').map(x=>x.trim()).filter(Boolean))]:values[k].trim()
  if(Object.keys(patch).length)apply(patch)
 }
 return <form onSubmit={submit}>
 {keys.map(k=><label key={k}>{k.replace(/[A-Z]/g,x=>' '+x).toLowerCase()}{lists.includes(k)?' (comma separated)':''}
 <input type={['website','googleBusinessUrl'].includes(k)?'url':'text'} maxLength={500} value={values[k]??(Array.isArray(b[k])?b[k].join(', '):b[k]||'')} onChange={e=>set({...values,[k]:e.target.value})}/></label>)}
 <button disabled={busy||!Object.values(values).some(x=>x.trim())}>Save &amp; recheck</button></form>
}
export default function GrowthCheck({b,onUpdate,onPrepare}){
 const [history,set]=useState([]),[busy,lock]=useState(true),[error,note]=useState('')
 const path='/seo/business/'+b._id
 useEffect(()=>{
  let active=true
  api.get(path,{params:{limit:2}}).then(r=>{if(active)set(r.data.data.audits)}).catch(()=>{if(active)note('History unavailable. Try a fresh check.')}).finally(()=>{if(active)lock(false)})
  return ()=>{active=false}
 },[path])
 async function run(patch){
  lock(true);note('')
  let saved=false
  try{
   if(patch){
    const updated=await api.patch('/businesses/'+b._id,patch)
    onUpdate(updated.data.data)
    saved=true
   }
   const r=await api.post(path+'/run')
   set(old=>[r.data.data,...old.slice(0,1)])
  }catch(e){note((saved?'Profile saved. Recheck failed. ':'')+(e.response?.data?.message||'Try again.'))}
  finally{lock(false)}
 }
 const [a,last]=history
 const diff=last&&a.profileCompletenessScore-last.profileCompletenessScore
 const pending=a?.findings.filter(f=>f.status==='needs_attention')||[]
 return <section className="growth-check">
 <div className="gvbar"><div><strong>Profile completeness</strong>
 <p>Saved details only. Rankings and public listings are not verified.</p></div>
 <button className="gvsave" onClick={()=>run()} disabled={busy}>{busy?'Checking…':a?'Recheck profile':'Check my profile'}</button></div>
 {error&&<p role="alert">{error}</p>}
 {a&&<>
 <div className="gc-score"><strong>{a.profileCompletenessScore}<small>/100</small></strong>
 <div><b>{a.summary.passed} of {a.summary.totalChecks} checks passed</b><progress value={a.profileCompletenessScore} max="100" aria-label="Profile completeness"/>
 <p>{new Date(a.auditedAt).toLocaleString()} {last&&' · '+(diff>0?'+':'')+diff+' pts vs previous check'}</p></div></div>
 {pending.length>0&&<p>Start with <b>{pending[0].title}</b>. Skip any details that do not apply.</p>}
 <details id="profile-fixes"><summary>Review all checks · {pending.length} to review</summary>
 {a.findings.slice().sort((x,y)=>Number(x.status==='passed')-Number(y.status==='passed')).map(f=><article id={'fix-'+f.key} key={f.key}>
 <strong>{f.title}</strong> · {f.status==='passed'?f.points+' points':f.priority+' priority'}
 {f.status!=='passed'&&<><p>{f.recommendation}</p><Fix key={a._id+f.key} b={b} item={f} busy={busy} apply={run}/></>}
 </article>)}</details>
 <ActionWeek b={b} a={a} pending={pending} onPrepare={onPrepare}/>
 <button onClick={()=>download(b,a)}>Download plan (.txt)</button>
 </>}
 </section>
}
