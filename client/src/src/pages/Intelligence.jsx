import {errorText, fmtDate, useBusinesses} from './intelligenceData'
import { scheduleEffect } from '../../scheduleEffect.js'
import { mockOnly, defaultProviders } from '../../siteState'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScanSearch, ListChecks, Target, Globe2, Plus, RefreshCw, ExternalLink } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/authState'
import '../css/Intelligence.css'
export function SafeSource({url,children}) {
  let safe = false
  try { const parsed = new URL(url); safe = ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password } catch { /* Invalid URL */ }
  if (!safe) return <span>{children || url}</span>
  return <a href={url} target="_blank" rel="noopener noreferrer" className="ri-link">{children||url} <ExternalLink size={12}/></a>
}
export const Empty = ({children}) => <div className="ri-empty">{children}</div>
export function BusinessSelect({businesses,value,onChange}) {
  return <label className="ri-field">Business<select value={value} onChange={e=>onChange(e.target.value)}><option value="">Select business</option>{businesses.map(b=><option key={b._id} value={b._id}>{b.name} · {b.city}</option>)}</select></label>
}
const TABS=[['prompts','Prompt studio',ListChecks],['seo','SEO profile audit',Globe2],['competitors','Competitor review',Target],['evidence','Evidence library',ScanSearch]]
export default function Intelligence({competitorsOnly=false}){
  const {user,workspace}=useAuth()
  const {businesses,businessId,setBusinessId,error:businessError,loading:businessLoading}=useBusinesses()
  const [tab,setTab]=useState(competitorsOnly?'competitors':'prompts'),[data,setData]=useState([]),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const [text,setText]=useState(''),[edit,setEdit]=useState(null),[selected,setSelected]=useState([]),[providers,setProviders]=useState(defaultProviders)
  const canWrite=['owner','admin','agency_manager','member'].includes(user?.workspaceRole)
  const canCompetitors=['owner','admin','agency_manager'].includes(user?.workspaceRole)
  const endpoint= tab==='prompts'?'/prompts/business/':tab==='seo'?'/seo/business/':tab==='competitors'?'/competitors/business/':'/evidence/business/'
  useEffect(() => scheduleEffect(()=>{
    let active=true
    setData([]);setSelected([]);setEdit(null);setText('');setError('');setNotice('')
    if(!businessId)return
    setLoading(true)
    api.get(endpoint+businessId).then(r=>{if(active)setData(tab==='seo'?r.data.data.audits:r.data.data||[])}).catch(e=>active&&setError(errorText(e))).finally(()=>active&&setLoading(false))
    return ()=>{active=false}
  }),[businessId,endpoint,tab])
  const reload=async()=>{const r=await api.get(endpoint+businessId);setData(tab==='seo'?r.data.data.audits:r.data.data||[])}
  const act=async(fn,message,refresh=true)=>{
    setBusy(true);setError('');setNotice('')
    try{await fn();if(refresh)await reload();setNotice(message)}catch(e){setError(errorText(e))}finally{setBusy(false)}
  }
  const submit=e=>{
    e.preventDefault()
    if(tab==='prompts')act(async()=>{if(edit)await api.patch('/prompts/'+edit,{text});else await api.post('/prompts',{businessId,text});setText('');setEdit(null)},edit?'Prompt updated.':'Prompt added.')
    else act(async()=>{await api.post('/competitors/business/'+businessId,{name:text});setText('')},'Competitor added as user-approved.')
  }
  const runSelected=()=>act(async()=>{
    const picks=data.filter(p=>selected.includes(p._id)&&p.isActive).map(p=>p.text)
    if(!picks.length||picks.length>10||!providers.length)throw Error('Select 1–10 active prompts and at least one provider.')
    const r=await api.post('/scans',{businessId,prompts:picks,providers});await api.post('/scans/'+r.data.data._id+'/run')
  },'Scan queued. View progress in AI scans.',false)
  return <div className="ri-page">
    <header className="ri-header"><div><p className="ri-kicker">SEO + GEO intelligence</p><h1>{competitorsOnly?"Competitors":"Research workspace"}</h1><p>{competitorsOnly?"Review suggestions and manage the businesses you track.":"Manage questions, audit profiles, review competitor candidates and inspect source evidence."}</p></div><BusinessSelect businesses={businesses} value={businessId} onChange={setBusinessId}/></header>
    { !competitorsOnly && <div className="ri-tabs">{TABS.map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} disabled={busy} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}</div> }
    {(error||businessError)&&<div role="alert" className="error-banner">{error||businessError}</div>}{notice&&<div role="status" className="success-banner">{notice}</div>}
    {businessLoading||loading?<Empty>Loading workspace data…</Empty>:!businessId?<Empty>Add an active business to get started. <Link to="/dashboard/businesses">Open businesses</Link></Empty>:<>
    {tab==='prompts'&&<>
      <div className="ri-panel">
        <div className="ri-panel-heading"><div><h2>Customer-intent questions</h2><p>Generate rule-based suggestions from your business profile, or add custom questions.</p></div>{canWrite&&<button className="secondary-button" disabled={busy} onClick={()=>act(()=>api.post('/prompts/business/'+businessId+'/generate'),'Suggestions generated.')}><RefreshCw size={15}/>Generate suggestions</button>}</div>
        {canWrite&&<form className="ri-inline" onSubmit={submit}><input aria-label="Prompt" value={text} onChange={e=>setText(e.target.value)} minLength={5} maxLength={500} required placeholder="What are the best services near my location?"/><button className="primary-button" disabled={busy}><Plus size={15}/>{edit?'Save prompt':'Add prompt'}</button>{edit&&<button type="button" className="secondary-button" onClick={()=>{setEdit(null);setText('')}}>Cancel</button>}</form>}
        {data.length===0?<Empty>No prompts yet.</Empty>:data.map(p=><div className="ri-row" key={p._id}><input aria-label={'Select '+p.text} type="checkbox" checked={selected.includes(p._id)} disabled={!p.isActive||busy||!canWrite} onChange={e=>setSelected(old=>e.target.checked?[...old,p._id].slice(0,10):old.filter(id=>id!==p._id))}/><div className="ri-grow"><b>{p.text}</b><p>{p.intent} · {p.source==='ai_generated'?'Generated suggestion':'Custom'} · {p.isActive?'Active':'Inactive'}</p></div>{canWrite&&<><button className="secondary-button" disabled={busy} onClick={()=>{setEdit(p._id);setText(p.text)}}>Edit</button><button className="secondary-button" disabled={busy} onClick={()=>act(()=>api.patch('/prompts/'+p._id,{isActive:!p.isActive}),'Prompt updated.')}>{p.isActive?'Pause':'Enable'}</button>{canCompetitors&&<button className="ri-danger" disabled={busy} onClick={()=>window.confirm('Delete this prompt? Historical scans stay intact.')&&act(()=>api.delete('/prompts/'+p._id),'Prompt deleted.')}>Delete</button>}</>}</div>)}
        {canWrite&&<div className="ri-inline ri-scan-actions">{(mockOnly?['mock']:['gemini','openai',...(workspace?.extraScanProviders||[])]).map(p=><label key={p} className="ri-check"><input type="checkbox" checked={providers.includes(p)} onChange={e=>setProviders(old=>e.target.checked?[...old,p]:old.filter(x=>x!==p))}/>{p}</label>)}<button className="primary-button" disabled={busy||!selected.length||!providers.length} onClick={()=>{if(!providers.some(p=>workspace?.extraScanProviders?.includes(p))||window.confirm('Send '+selected.length+' questions to '+providers.join(', ')+'? Each answer counts toward your plan.'))runSelected()}}>Run {selected.length} selected prompts</button><Link className="ri-link" to="/dashboard/scans">Scan history</Link></div>}
      </div>
    </>}
    {tab==='seo'&&<section className="ri-panel"><div className="ri-panel-heading"><div><h2>Local business profile audit</h2><p>Profile completeness checks—not a crawl or search-ranking score. For a static website audit, see Advanced Tools.</p></div>{canWrite&&<button className="primary-button" disabled={busy} onClick={()=>act(()=>api.post('/seo/business/'+businessId+'/run'),'Profile audit saved.')}>Run audit</button>}</div>
      {data.length===0?<Empty>No profile audits yet.</Empty>:data.map(a=><details className="ri-detail" key={a._id} open={a._id===data[0]._id}><summary>{fmtDate(a.auditedAt)} · Profile completeness {a.profileCompletenessScore}% · {a.summary?.needsAttention} checks need attention</summary>{a.findings?.map(f=><div className="ri-row" key={f.key}><div className="ri-grow"><b>{f.title}</b><p>{f.description}</p><p>{f.recommendation}</p></div><span className={'ri-pill '+(f.status==='passed'?'good':'warn')}>{f.status.replaceAll('_',' ')}</span></div>)}</details>)}</section>}
    {tab==='competitors'&&<section className="ri-panel"><div className="ri-panel-heading"><div><h2>Review discovered businesses</h2><p>AI-discovered candidates are unverified until you explicitly approve them. Approval is not independent verification.</p></div></div>
      {canCompetitors&&<form className="ri-inline" onSubmit={submit}><input value={text} onChange={e=>setText(e.target.value)} required minLength={2} maxLength={200} placeholder="Competitor name"/><button className="primary-button" disabled={busy}>Add known competitor</button></form>}
      {data.length===0?<Empty>No competitor candidates yet. Run an AI scan or add a known competitor.</Empty>:data.map(c=><div className="ri-row" key={c._id}><div className="ri-grow"><b>{c.name}</b><p>{c.status==='pending'?'Unverified candidate':c.status==='approved'?'User-approved':'Rejected'} · Last seen {fmtDate(c.lastSeenAt)}</p>{c.discoverySources?.length>0&&<details><summary>Discovery evidence</summary>{c.discoverySources.slice(-5).map((s,i)=><p key={i}>{s.provider}: {s.context} <Link className="ri-link" to={'/dashboard/scans/'+s.scanId}>Scan</Link></p>)}</details>}</div>{canCompetitors&&<><button className="secondary-button" disabled={busy||c.status==='approved'} onClick={()=>act(()=>api.patch('/competitors/'+c._id+'/review',{status:'approved'}),'Competitor approved.')}>Approve</button><button className="secondary-button" disabled={busy||c.status==='rejected'} onClick={()=>act(()=>api.patch('/competitors/'+c._id+'/review',{status:'rejected'}),'Candidate rejected.')}>Reject</button></>}</div>)}</section>}
    {tab==='evidence'&&<section className="ri-panel"><h2>Provider citations</h2><p className="ri-muted">Captured from provider metadata only. Links have not been independently verified. A lack of citations is not evidence of poor visibility.</p>{data.length===0?<Empty>No captured citations. Run a grounded scan with a compatible configured model.</Empty>:data.map(e=><div className="ri-row" key={e._id}><div className="ri-grow"><b><SafeSource url={e.url}>{e.title||e.domain}</SafeSource></b><p>{e.domain} · {e.provider} · {e.verificationStatus} · {fmtDate(e.createdAt)}</p><p>{e.prompt}</p></div><Link to={'/dashboard/scans/'+e.scanId} className="secondary-button">View scan</Link></div>)}</section>}
    </>}
  </div>
}
