import {useSearchParams} from 'react-router-dom'
import { scheduleEffect } from '../../scheduleEffect.js'
import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import { Globe2, Target, Activity, CheckCircle2, Languages, Building2, LockKeyhole } from 'lucide-react'
import api from '../services/api'
import { BusinessSelect, Empty, SafeSource } from './Intelligence'
import { useBusinesses, fmtDate, errorText } from './intelligenceData'
import '../css/Intelligence.css'
import '../css/ToolExperience.css'
import SEOIntelligencePanel from '../SEOIntelligencePanel'
const tools=[
 ['website_audit','Website audit','Starter','Inspect a real public HTML page, titles, directives and structured data.',Globe2],
 ['evidence_gap','Opportunity explorer','Starter','See unbranded missed mentions, approved rivals and actual provider citations.',Target],
 ['scan_compare','Comparable scan lab','Growth','Compare only like-for-like questions, models and evidence types.',Activity],
 ['action_impact','Action impact','Growth','Inspect observed before/after changes after completing recommendations.',CheckCircle2],
 ['local_prompts','Local language studio','Growth','Prepare English, Hindi and Hinglish questions for service areas.',Languages],
 ['portfolio','Agency portfolio','Agency','Review latest observations and open actions across this workspace.',Building2],
]
const paths={website_audit:'website',evidence_gap:'gaps',action_impact:'impact',local_prompts:'local-prompts'}
const metric=(label,value)=><div className="ri-stat"><span>{label}</span><strong>{value??'—'}</strong></div>
function Comparison({data}){
  if(!data)return <Empty>Complete a rescan with comparable prompts to measure an observed change.</Empty>
  return <><div className="ri-grid">{metric('Matched response pairs',data.total)}{metric('Before mentions',data.beforeCount+' / '+data.total)}{metric('After mentions',data.afterCount+' / '+data.total)}{metric('Change (percentage points)',data.deltaPoints==null?'Insufficient sample':(data.deltaPoints>0?'+':'')+data.deltaPoints)}</div><p className="ri-muted">{data.methodology} Unmatched before: {data.unmatchedBefore}; unmatched after: {data.unmatchedAfter}.</p>{data.pairs?.map((p,i)=><details className="ri-detail" key={i}><summary>{p.provider} · {p.prompt} · {p.before===p.after?'Unchanged':p.after?'Mention gained':'Mention lost'}</summary><p>{p.model} · {p.evidenceType.replaceAll('_',' ')}</p><div className="ri-compare"><div><b>Before · {p.before?'Mentioned':'Not mentioned'}</b>{p.beforeExcerpt}</div><div><b>After · {p.after?'Mentioned':'Not mentioned'}</b>{p.afterExcerpt}</div></div></details>)}</>
}
// A tool panel has its own lifetime. Switching tools or businesses unmounts
// the old panel before rendering the new one, even while an API call is pending.
function ToolPanel({tool,businessId,busy,setBusy}){
  const [data,setData]=useState(null),[scans,setScans]=useState([]),[before,setBefore]=useState(''),[after,setAfter]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[revision,setRevision]=useState(0)
  const activeTool=tools.find(t=>t[0]===tool)
  useEffect(() => scheduleEffect(()=>{
    let alive=true
    setLoading(true);setError('');setNotice('')
    const url=tool==='scan_compare'?'/scans/business/'+businessId:tool==='portfolio'?'/tools/portfolio':'/tools/'+paths[tool]+'/'+businessId
    api.get(url).then(r=>{
      if(!alive)return
      const value=r.data?.data
      if(tool==='evidence_gap'){
        if(!value||!Array.isArray(value.domains)||!Array.isArray(value.gaps))throw Error('Unexpected opportunity response. Check that the server is running Growbhaya V2.')
        setData(value)
      }else{
        if(!Array.isArray(value))throw Error('Unexpected tool response. Please retry.')
        if(tool==='scan_compare'){
          const list=value.filter(s=>s.status==='completed')
          setScans(list);setAfter(list[0]?._id||'');setBefore(list[1]?._id||'')
        }else setData(value)
      }
    }).catch(e=>{if(alive){setData(null);setError(errorText(e))}}).finally(()=>alive&&setLoading(false))
    return()=>{alive=false}
  }),[tool,businessId,revision])
  const action=async(fn,message)=>{
    setBusy(true);setError('');setNotice('')
    try{await fn();if(message)setNotice(message)}catch(e){setError(errorText(e))}finally{setBusy(false)}
  }
const audit = () => action(async () => {
  const r = await api.post(
    '/tools/website/' + businessId,
    {},
    { timeout: 90000 }
  )

  setData(old =>
    [r.data.data, ...(old || [])].slice(0, 10)
  )
}, 'Website audit saved.')
  const compare=()=>action(async()=>{const r=await api.get('/tools/compare/'+businessId,{params:{before,after}});setData(r.data.data)})
  const addPrompt=p=>action(()=>api.post('/prompts',{businessId,text:p.text}),'Prompt saved in Research Workspace.')
  return <section className="ri-panel" aria-busy={loading||busy}>
    {error&&<div className="error-banner" role="alert">{error} <button className="secondary-button" disabled={busy||loading} onClick={()=>setRevision(v=>v+1)}>Retry</button></div>}
    {notice&&<div className="success-banner" role="status">{notice}</div>}
      <div className="ri-panel-heading"><div><h2>{activeTool[1]}</h2><p>{activeTool[3]}</p></div>{tool==='website_audit'&&<button className="primary-button" disabled={busy||loading} onClick={audit}>{busy?'Inspecting…':'Audit website'}</button>}{tool==='evidence_gap'&&<button className="secondary-button" disabled={busy||loading} onClick={()=>setRevision(v=>v+1)}>Refresh observations</button>}</div>
      {loading?<Empty>Loading observations…</Empty>:error&&!data?<Empty>Could not load tool observations. Use Retry above.</Empty>:<>
      {tool==='website_audit'&&(!data?.length?<Empty>No website audit yet.</Empty>:data.map((a,i)=><details className="ri-detail" key={a._id} open={i===0}><summary>{fmtDate(a.auditedAt)} · HTTP {a.httpStatus} · {a.checks.filter(c=>c.status==='passed').length}/{a.checks.length} checks passed</summary><p><SafeSource url={a.url}/></p><p>{a.limitations}</p><SEOIntelligencePanel audit={a} />{a.checks.map(c=><div className="ri-row" key={c.key}><div className="ri-grow"><b>{c.title}</b><p>{c.observation}</p><p>{c.action}</p></div><span className={'ri-pill '+(c.status==='passed'?'good':'warn')}>{c.status.replaceAll('_',' ')}</span></div>)}</details>))}
      {tool==='evidence_gap'&&data&&<><div className="ri-grid">{metric('Eligible observations',data.responses)}{metric('Missing mentions',data.missing)}{metric('Grounded responses',data.grounded)}{metric('Scans examined',data.scanCount)}</div><p>{data.methodology} Branded excluded: {data.brandedExcluded}; uncertain: {data.uncertain}.</p>{!data.responses&&<Empty>No eligible live AI answers. Run an unbranded customer-intent scan with Gemini or OpenAI, then refresh. Failed, mock and uncertain responses are excluded. <Link className="ri-link" to="/dashboard/intelligence">Open Research Workspace</Link></Empty>}<h3 className="mt-5">Source domains</h3>{data.domains.length?data.domains.map(d=><div className="ri-row" key={d.domain}><b className="ri-grow">{d.domain}</b>{d.ownDomain&&<span className="ri-pill good">Your domain</span>}<span>{d.responses} responses</span></div>):<Empty>No provider citations in this sample.</Empty>}<h3 className="mt-5">Missed questions</h3>{data.gaps.length?data.gaps.map((g,i)=><details key={i} className="ri-detail"><summary>{g.prompt} · {g.provider}</summary><p>{g.excerpt}</p><p>Approved rivals: {(g.competitors||[]).join(', ')||'None detected'}</p><p>{g.action}</p>{(g.sources||[]).map((s,j)=><div key={j}><SafeSource url={s.url}>{s.title}</SafeSource></div>)}<Link className="ri-link" to={'/dashboard/scans/'+g.scanId}>Original scan</Link></details>):<Empty>No missed mentions in eligible responses, or no eligible data.</Empty>}</>}
      {tool==='scan_compare'&&<><div className="ri-inline"><label className="ri-field">Baseline<select value={before} onChange={e=>{setBefore(e.target.value);setData(null)}}><option value="">Select earlier scan</option>{scans.map(s=><option key={s._id} value={s._id}>{fmtDate(s.completedAt)}</option>)}</select></label><label className="ri-field">Follow-up<select value={after} onChange={e=>{setAfter(e.target.value);setData(null)}}><option value="">Select later scan</option>{scans.map(s=><option key={s._id} value={s._id}>{fmtDate(s.completedAt)}</option>)}</select></label><button className="primary-button" disabled={busy||!before||!after||before===after} onClick={compare}>Compare</button></div><Comparison data={data}/></>}
      {tool==='action_impact'&&(!data?.length?<Empty>Complete a recommendation and run a follow-up scan. <Link className="ri-link" to="/dashboard/recommendations">Recommendations</Link></Empty>:data.map(a=><details className="ri-detail" key={a.id}><summary>{a.title} · Completed {fmtDate(a.completedAt)}</summary><p>Observational comparison, not proof that this action caused a change.</p><Comparison data={a.comparison}/></details>))}
      {tool==='local_prompts'&&(!data?.length?<Empty>Add city and service areas to the business.</Empty>:data.map((p,i)=><div className="ri-row" key={i}><div className="ri-grow"><b>{p.text}</b><p>{p.language} · {p.location}</p></div><button className="secondary-button" disabled={busy} onClick={()=>addPrompt(p)}>Save prompt</button></div>))}
      {tool==='portfolio'&&(!data?.length?<Empty>No active businesses in this workspace.</Empty>:<div className="ri-table-wrap"><table className="ri-table"><thead><tr><th>Business</th><th>Latest scan</th><th>Mentions / observations</th><th>Open actions</th></tr></thead><tbody>{data.map(b=><tr key={b._id}><td>{b.name} · {b.city}</td><td>{fmtDate(b.latestScanAt)}</td><td>{b.observations?b.mentions+' / '+b.observations:'No eligible data'}</td><td>{b.openActions}</td></tr>)}</tbody></table></div>)}
    </>}
  </section>
}


export default function AdvancedTools(){
  const {businesses,businessId,setBusinessId,error:businessError,loading:businessLoading}=useBusinesses()
  const [query,setQuery]=useSearchParams()
  const tool=tools.find(([id])=>id===query.get('tool'))?.[0]||'website_audit'
  const setTool=id=>{const next=new URLSearchParams(query); next.set('tool',id); setQuery(next)}
  const [subscription,setSubscription]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0)
  const allowed=subscription?.tools||[]
  useEffect(() => scheduleEffect(()=>{
    let alive=true
    setError('')
    api.get('/subscriptions/current').then(r=>{if(alive){if(!r.data?.data)throw Error('Plan response unavailable.');setSubscription(r.data.data)}}).catch(e=>alive&&setError(errorText(e)))
    return()=>{alive=false}
  }),[revision])
  const activeTool=tools.find(t=>t[0]===tool)
  return <div className="ri-page ri-experience" data-tool={tool}><header className="ri-header"><div><p className="ri-kicker">Growbhaya advanced</p><h1>Growth tools</h1><p>Find opportunities, validate changes and work from evidence rather than an invented score.</p></div><BusinessSelect businesses={businesses} value={businessId} onChange={id=>{if(!busy)setBusinessId(id)}}/></header>
    <div className="ri-panel ri-panel-heading"><div><h2>{subscription?.plan||'Checking plan'} access</h2><p>{subscription?.subscriptionStatus==='active'?'Tools unlocked according to your current workspace plan.':'Your current plan may need activation or renewal.'}</p></div><Link className="secondary-button" to="/dashboard/subscription">Manage plan</Link></div>
    <div className="ri-grid">{tools.map(([id,label,tier,desc,Icon])=><button disabled={busy} key={id} aria-pressed={tool===id} data-tool-id={id} className={'ri-tool-card '+(tool===id?'active':'')} onClick={()=>setTool(id)}><Icon size={21}/><b>{label}</b><p>{desc}</p><span className="ri-pill">{allowed.includes(id)?'Unlocked':<><LockKeyhole size={12}/> {tier}+</>}</span></button>)}</div>
    {(error||businessError)&&<div className="error-banner" role="alert">{error||businessError}{error&&<button className="secondary-button" onClick={()=>setRevision(v=>v+1)}>Retry plan</button>}</div>}
    {!subscription?<Empty>{error?'Unable to load plan access.':'Loading plan access…'}</Empty>:!allowed.includes(tool)?<section className="ri-panel"><h2>{activeTool[1]}</h2><p>Available with an active {activeTool[2]} or eligible higher-tier plan. Existing data remains intact.</p><Link className="primary-button" to="/dashboard/subscription">View plans</Link></section>:businessLoading?<Empty>Loading businesses…</Empty>:tool!=='portfolio'&&!businessId?<Empty>Add a business first.</Empty>:<ToolPanel key={tool+':'+businessId} tool={tool} businessId={businessId} busy={busy} setBusy={setBusy}/>}
  </div>
}
