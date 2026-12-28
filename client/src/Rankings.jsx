import { scheduleEffect } from './scheduleEffect.js'
import {useState,useEffect,useRef,useCallback} from 'react'
import {Link} from 'react-router-dom'
import {Search,Globe2} from 'lucide-react'
import {LineChart,Line,Tooltip,XAxis,YAxis,ResponsiveContainer,CartesianGrid} from 'recharts'
import api from './src/services/api'
import './launchDashboard.css'
const explain=e=>e.response?.data?.message||'Could not reach the server. Try again.'
const verify=r=>(r.engine==='bing'?'https://www.bing.com/search?q=':'https://www.google.com/search?q=')+encodeURIComponent(r.query)
const when=r=>new Date(r.observedAt).toLocaleString('en-IN')
function SearchSummary({data}){
 const latest=new Map()
 for(const row of data.rows||[]){
  if(row.source!=='serpapi'||row.domain!==data.domain)continue
  const key=JSON.stringify([row.engine,row.query])
  if(!latest.has(key))latest.set(key,row)
 }
 const summaries=['google','bing'].map(engine=>{
  const rows=[...latest.values()].filter(r=>r.engine===engine)
  const found=rows.filter(r=>Number.isInteger(r.position))
  const best=found.length?Math.min(...found.map(r=>r.position)):null
  return {engine,queries:rows.length,found:found.length,best,at:rows[0]?.observedAt}
 })
 return <section className="surfaceV gv-search-summary">
  <div className="spread"><h2>Organic visibility</h2><small>{data.live?'Live search available':'Live provider not configured'}</small></div>
  <div className="gv-rank-grid">{summaries.map(s=><div key={s.engine}><b>{s.engine==='google'?'Google':'Bing'}</b><strong>{s.best===null?'—':'#'+s.best}</strong><small>Best observed position</small><div className="gv-rank-track" role="img" aria-label={s.found+' of '+s.queries+' observed queries matched'}><span style={{width:(s.queries?100*s.found/s.queries:0)+'%'}}/></div><span>{s.queries?s.found+' / '+s.queries+' queries matched':'No live observation'}</span>{s.at&&<small>Latest · {new Date(s.at).toLocaleDateString('en-IN')}</small>}</div>)}</div>
  <small>Latest live observation per query/engine for the current domain, from up to 150 recent checks. Manual inputs excluded. Not a global internet rank.</small>
 </section>
}
function History({rows}){
 const [focus,F]=useState('')
 const key=r=>[r.query,r.engine,r.source,r.domain].join(' · ')
 const options=[...new Set(rows.map(key))]
 const chosen=options.includes(focus)?focus:options[0]
 const series=rows.filter(r=>key(r)===chosen)
 const first=series[0]
 if(!first)return <section className="surfaceV">Your first check will appear here. Repeat the same query to track movement.</section>
 const delta=first.position&&series[1]?.position?series[1].position-first.position:null
 return <section className="surfaceV rankForm"><h2>Position history</h2>
 <select aria-label="Rank series" value={chosen} onChange={e=>F(e.target.value)}>{options.map(k=><option key={k}>{k}</option>)}</select>
 <div className="rankStats"><div>Latest position<strong>{first.position?'#'+first.position:'Not seen'}</strong></div><div>Results checked<strong>{first.depth}</strong></div><div>Movement<strong>{delta===null?'—':delta>0?'↑ '+delta:delta<0?'↓ '+(-delta):'Stable'}</strong></div></div>
 {series.length>1&&series.some(r=>r.position)&&<ResponsiveContainer width="100%" height={200}><LineChart data={series.slice().reverse().map(r=>({...r,time:when(r)}))}><CartesianGrid vertical={false} stroke="var(--edge)"/><XAxis dataKey="time" minTickGap={60} fontSize={10}/><YAxis reversed domain={[1,'dataMax']} width={32} allowDecimals={false}/><Tooltip contentStyle={{background:'var(--paper)'}}/><Line dataKey="position" stroke="var(--accent)" strokeWidth={3} dot={{r:4}}/></LineChart></ResponsiveContainer>}
 <p>Leading domains · {first.leaders.join('  /  ')}</p><p>{first.position?'Review the matching page and repeat this query after your next edit.':'Check whether the target page answers this query and is indexed. Absence here only applies to these results.'}</p>
 {series.map(r=><div className="spread rankRow" key={r._id}><small>{when(r)} · {r.depth} results · {r.source==='serpapi'?'SerpApi':'Manual input'} · <a href={verify(r)} target="_blank" rel="noreferrer">Verify search ↗</a></small>{r.link?<a href={r.link} target="_blank" rel="noreferrer">#{r.position} · {r.domain} ↗</a>:<span>Not seen</span>}</div>)}</section>
}
export default function Rankings(){
 const [list,L]=useState([]),[id,I]=useState(''),[data,D]=useState(null),[query,Q]=useState(''),[engine,E]=useState('google'),[manual,A]=useState(false),[urls,U]=useState(''),[busy,B]=useState(false),[err,X]=useState('')
 const seq=useRef(0)
 useEffect(()=>{api.get('/businesses').then(r=>{const a=r.data.data.filter(b=>b.isActive!==false);L(a);I(a[0]?._id||'')}).catch(e=>X(explain(e)))},[])
 const load=useCallback(async()=>{
  const n=++seq.current
  try{const r=await api.get('/search/'+id);if(n===seq.current){D(r.data);if(!r.data.live)A(true)}}
  catch(e){if(n===seq.current)X(explain(e))}
 },[id])
 useEffect(() => scheduleEffect(()=>{if(id){D(null);X('');load()}return()=>{seq.current++}}),[id,load])
 async function run(e){
  e.preventDefault();X('');B(true)
  try{await api.post('/search/'+id,{engine,query,...(manual?{urls:urls.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)}:{})});U('')}
  catch(e){X(explain(e))}finally{await load();B(false)}
 }
 return <div className="rankPage"><div className="eyebrow"><Globe2 size={16}/> ORGANIC SEARCH · INDIA</div><h1>Search rankings</h1>
 <p>Check your website on Google and Bing. Include a city in the query for local intent. Results vary by time and location.</p>
 <section className="surfaceV"><h2>Sources & verification</h2><p>Live observations use SerpApi organic results, not Search Console. Manual checks use your supplied URLs. Direct searches may differ by location, time and personalisation.</p><div className="spread"><a href="https://serpapi.com/google-search-api" target="_blank" rel="noreferrer">Google data method ↗</a><a href="https://serpapi.com/bing-search-api" target="_blank" rel="noreferrer">Bing data method ↗</a></div></section>
 {err&&<div className="error-banner" role="alert">{err}</div>}
 {data&&<SearchSummary data={data}/>}
 {!id?<Link to="/dashboard/businesses">Add an active business with a website →</Link>:<div className="rankLayout"><form className="surfaceV rankForm" onSubmit={run}>
 <label>Business<select disabled={busy} value={id} onChange={e=>{I(e.target.value);U('');Q('')}}>{list.map(b=><option key={b._id} value={b._id}>{b.name}</option>)}</select></label>
 {data&&<><b>{data.domain||'Website missing'}</b><div className="lang">{['google','bing'].map(k=><button type="button" key={k} aria-pressed={engine===k} onClick={()=>E(k)}>{k==='google'?'Google':'Bing'}</button>)}</div>
 <label>Search phrase<input required maxLength={160} minLength={2} placeholder="best sweets in Mathura" value={query} onChange={e=>Q(e.target.value)}/></label>
 <label>Source<select value={manual?'manual':'live'} onChange={e=>A(e.target.value==='manual')}><option value="live" disabled={!data.live}>SerpApi {data.live?'· live':'· key required'}</option><option value="manual">Manual · no API cost</option></select></label>
 {manual&&<label>Paste 1–10 public organic URLs in order, one per line. Manual positions use your input.<textarea required rows={4} placeholder="https://example.com/" value={urls} onChange={e=>U(e.target.value)}/></label>}
 <small>{data.used} / {data.limit} live attempts this UTC month · First 10 organic results at most. Exact host, ignoring www. Maps and ads excluded.</small>
 <button className="primary-button" disabled={busy||!data.active||!data.domain||(!manual&&(!data.live||data.used>=data.limit))}><Search size={16}/>{busy?'Checking…':manual?'Analyse URLs':'Run live check'}</button>
 <Link to="/dashboard/subscription">Compare allowances →</Link></>}</form>
 {data&&<History key={id+data.rows[0]?._id} rows={data.rows}/>}</div>}</div>
}

