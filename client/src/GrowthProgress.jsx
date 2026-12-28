import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, CalendarDays, History, TrendingUp, RefreshCw } from 'lucide-react'
import api from './src/services/api'
import './growthProgress.css'

const date = v => v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Unavailable'
const shortDate = v => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const errorText = e => e.response?.data?.message || 'Could not connect. Please retry.'
const pages = new Set(['growth', 'seo', 'geo', 'scans', 'businesses', 'recommendations', 'leads'])

export default function GrowthProgress({ b }) {
  const root = '/growth/' + b._id
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [seq, reload] = useState(0), [busy, setBusy] = useState(false), [tab, setTab] = useState('roadmap')
  const [note, setNote] = useState('')
  const [kind, setKind] = useState('scan'), [before, setBefore] = useState(''), [after, setAfter] = useState('')
  const [anchor, setAnchor] = useState(''), [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    api.get(root + '/progress', { signal: controller.signal }).then(r => {
      if (!controller.signal.aborted) { setData(r.data.data); setError('') }
    }).catch(e => { if (!controller.signal.aborted) setError(errorText(e)) })
    return () => controller.abort()
  }, [root, seq])
  const refresh = () => { setResult(null); setError(''); reload(n => n + 1) }
  async function update(method, path, body, message) {
    setBusy(true); setNotice('')
    try {
      await api[method](root + path, body)
      if (path === '/memory') setNote('')
      setNotice(message); refresh()
    } catch (e) { setNotice(errorText(e)); refresh() }
    finally { setBusy(false) }
  }
  async function compare() {
    setBusy(true); setNotice(''); setResult(null)
    try {
      const r = await api.post(root + '/impact', { kind, before, after, ...(anchor ? { anchor } : {}) })
      setResult(r.data.data)
    } catch (e) { setNotice(errorText(e)) }
    finally { setBusy(false) }
  }
  if (!data) return <section className="gh-panel"><h2>Growth progress</h2><p role="status">{error || 'Loading saved progress…'}</p>{error && <button onClick={refresh}>Retry</button>}</section>
  const options = kind === 'scan' ? data.scans : data.websites
  const complete = data.tasks.filter(t => t.completedAt).length
  const beforeExists = options.some(x => x._id === before), afterExists = options.some(x => x._id === after)
  return <section className="gh-panel gp" aria-label="Growth progress">
    <div className="gh-between"><div><h2>Growth progress</h2><p>Plan, remember and measure your work.</p></div><button disabled={busy} onClick={refresh}><RefreshCw size={15}/> Refresh</button></div>
    <div className="gp-tabs" aria-label="Progress views">{[['roadmap',CalendarDays,'90-day roadmap'],['impact',TrendingUp,'Before vs after'],['memory',History,'Business memory']].map(([key,Icon,label]) =>
      <button key={key} disabled={busy} aria-pressed={tab===key} onClick={()=>{setTab(key);setNotice('')}}><Icon size={16}/>{label}</button>)}</div>
    {!data.active && <p>Saved progress is available. Renew your plan to make changes or compare observations.</p>}
    {error && <p role="alert">{error}</p>}
    {tab==='roadmap' && <>
      {!data.startedAt ? <div className="gp-empty"><h3>Your personal growth roadmap</h3><p>Use current business observations to create a 30 / 60 / 90-day action plan. Save it once and track completion over time.</p><button disabled={busy||!data.active} onClick={()=>update('post','/roadmap',{},'Roadmap created from your current growth brief.')}>Create my roadmap</button></div> :
      <>
        <div className="gh-between"><b>{complete} / {data.tasks.length} tasks completed</b><small>Started {shortDate(data.startedAt)}</small></div>
        <progress aria-label="Roadmap tasks complete" value={complete} max={data.tasks.length||1}/>
        <div className="gp-grid">{[30,60,90].map((milestone,i)=><div className="gp-card" key={milestone}>
          <small>DAY {milestone}</small><h3>{['Build the foundation','Improve and execute','Measure and refine'][i]}</h3>
          {data.tasks.filter(t=>t.milestone===milestone).map(t=><article className="gp-task" key={t.key}>
            <b>{t.completedAt && <CheckCircle2 size={15}/>} {t.title}</b>
            <p>{t.detail}</p><small>{t.source} {t.evidenceAt ? ' · '+shortDate(t.evidenceAt):''} · Due {shortDate(t.dueAt)}</small>
            {!!t.steps?.length && <ul>{t.steps.map((s,i)=><li key={i}>{s}</li>)}</ul>}
            <div className="gp-actions">{pages.has(t.page)&&<Link to={'/dashboard/'+t.page+'?business='+b._id}>Open tool →</Link>}
            <button disabled={busy||!data.active} onClick={()=>update('patch','/roadmap',{key:t.key,completed:!t.completedAt},t.completedAt?'Task reopened.':'Task completed. Verify impact with follow-up data.')}>{t.completedAt?'Reopen':'Mark done'}</button></div>
          </article>)}
        </div>)}</div>
        <p>Tasks are a saved plan, not predictions. Completion is tracked separately from the daily brief.</p>
      </>}
    </>}
    {tab==='impact' && <>
      <p>Compare two saved observations, or select a completed action between them. Dates and measurement conditions must match the comparison rules.</p>
      <div className="gp-form">
        <label>Measurement<select disabled={busy} value={kind} onChange={e=>{setKind(e.target.value);setBefore('');setAfter('');setResult(null)}}><option value="scan">AI mentions</option><option value="website">Website checks</option></select></label>
        <label>Baseline<select disabled={busy} value={before} onChange={e=>{setBefore(e.target.value);setResult(null)}}><option value="">Choose earlier observation</option>{options.map(x=><option key={x._id} value={x._id}>{date(x.at)} · {x.label}</option>)}</select></label>
        <label>Follow-up<select disabled={busy} value={after} onChange={e=>{setAfter(e.target.value);setResult(null)}}><option value="">Choose later observation</option>{options.map(x=><option key={x._id} value={x._id}>{date(x.at)} · {x.label}</option>)}</select></label>
        <label>Completed action (optional)<select disabled={busy} value={anchor} onChange={e=>{setAnchor(e.target.value);setResult(null)}}><option value="">Compare observations only</option>{data.anchors.map(x=><option value={x.id} key={x.id}>{date(x.at)} · {x.title}</option>)}</select></label>
      </div>
      {options.length<2 && <p>Collect at least two saved observations in <Link to={'/dashboard/'+(kind==='scan'?'scans':'seo')+'?business='+b._id}>{kind==='scan'?'AI scans':'SEO Intelligence'}</Link> to compare.</p>}
      <button disabled={busy||!data.active||!beforeExists||!afterExists||before===after} onClick={compare}>{busy?'Working…':'Compare evidence'}</button>
      {result && <div className="gp-result">
        <h3>{result.eligible?'Measured comparison':'Not enough comparable evidence'}</h3>
        <p>{result.total} matched {kind==='scan'?'answers':'checks'}{result.anchorAt?' · action completed '+date(result.anchorAt):''}</p>
        {result.eligible && <div className="gp-metrics">
          <div><small>Before</small><strong>{result.beforeCount}/{result.total}</strong>{kind==='scan'&&<span>{result.beforeRate}% mentioned</span>}</div>
          <div><small>After</small><strong>{result.afterCount}/{result.total}</strong>{kind==='scan'&&<span>{result.afterRate}% mentioned</span>}</div>
          <div><small>{kind==='scan'?'Change in mention rate':'Issues resolved / new'}</small><strong>{kind==='scan'?(result.deltaPoints>0?'+':'')+result.deltaPoints+' pp':result.resolvedCount+' / '+result.newIssueCount}</strong></div>
        </div>}
        {!result.eligible && <p>{kind==='scan'?'At least three unique matched real AI answers are needed. Repeat the same questions, providers and models.':'Same URL, audit version, completed timing and measured checks are required.'}</p>}
        {result.eligible && result.pairs?.length>0 && <details><summary>Matched question details</summary>{result.pairs.map((p,i)=><article key={i} className="gp-task"><b>{p.prompt}</b><p>{p.provider} · {p.model} · {p.evidenceType}</p><small>{p.before?'Mentioned':'Not mentioned'} → {p.after?'Mentioned':'Not mentioned'}</small></article>)}</details>}
        {result.eligible&&result.resolved?.length>0&&<p>Resolved: {result.resolved.join(', ')}</p>}
        {result.eligible&&result.newIssues?.length>0&&<p>New issues: {result.newIssues.join(', ')}</p>}
        {result.eligible&&!data.extended&&<p>Growth and higher plans include matched question or check details.</p>}
        <p>{result.methodology} Timing does not prove that an action caused a change.</p>
      </div>}
    </>}
    {tab==='memory' && <>
      <p>Recent measured activity, roadmap completions and your own business decisions. Do not enter passwords, customer contacts or confidential information.</p>
      <label>Decision or learning<textarea rows={3} maxLength={500} value={note} disabled={busy||!data.active} onChange={e=>setNote(e.target.value)} placeholder="What changed, and why?"/></label>
      <div className="gh-between"><small>{note.length}/500 · Latest 30 notes retained</small><button disabled={busy||!data.active||!note.trim()} onClick={()=>update('post','/memory',{text:note.trim()},'Note saved.')}>Save note</button></div>
      {!data.timeline.length?<p>No recorded activity yet.</p>:<div className="gp-timeline">{data.timeline.map(x=><article key={x.id}>
        <small>{date(x.at)} · {x.type}</small><b>{x.title}</b><p>{x.detail}</p>
        {x.type==='Your note'&&<button disabled={busy||!data.active} onClick={()=>{if(confirm('Delete this saved note?'))update('delete','/memory/'+x.id.slice(5),undefined,'Note deleted.')}}>Delete note</button>}
      </article>)}</div>}
      <p>Shows the latest 60 available events. Notes and task completion are user records, not independently verified outcomes.</p>
    </>}
    <p role="status">{notice}</p>
  </section>
}
