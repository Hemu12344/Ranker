import {useEffect,useState} from 'react'
import {Link,useOutletContext,useSearchParams} from 'react-router-dom'
import {ArrowLeft,Globe2,Sparkles,Store} from 'lucide-react'
import api from '../src/services/api'
import {businessLink} from '../experienceTools.mjs'
import {labels} from './copy.mjs'
import {scheduleEffect} from '../scheduleEffect'
import './shop.css'

export default function Reach(){
  const [params]=useSearchParams()
  const {businessId,language}=useOutletContext()
  const id=params.get('business') || businessId
  return /^[a-f0-9]{24}$/i.test(id)?<Results key={id} id={id} t={labels(language)}/>:<Link to="/dashboard">{labels(language).dashboard}</Link>
}

function Results({id,t}) {
  const [data,setData]=useState(null)
  const [version,reload]=useState(0)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState('')
  const [name,setName]=useState('')
  const [session]=useState(()=>localStorage.getItem('rankai_token'))
  useEffect(()=>scheduleEffect(()=>{
    const controller=new AbortController()
    setError('')
    setData(null)
    api.get('/tools/simple-reach/'+id,{signal:controller.signal,expectedSession:session})
      .then(r=>{if(!controller.signal.aborted)setData(r.data.data)})
      .catch(()=>{if(!controller.signal.aborted)setError(t.requestFailed)})
    return ()=>controller.abort()
  }),[id,version,t.requestFailed,session])
  async function run(kind) {
    if (busy || !confirm(kind==='audit'?t.auditAsk:t.addAsk+' '+name.trim()+'?')) return
    setBusy(kind)
    setError('')
    try {
      if (kind==='audit') await api.post('/tools/website/'+id,{}, {expectedSession:session,timeout:90000})
      else {
        await api.post('/competitors/business/'+id,{name:name.trim()},{expectedSession:session})
        setName('')
      }
      reload(n=>n+1)
    } catch (err) {setError(err.response?.status===409?t.duplicate:t.requestFailed)}
    finally {setBusy('')}
  }
  return <section className="gs-reach">
    <div><Link to={businessLink('overview',id)}><ArrowLeft size={16}/>{t.back}</Link>
      <button type="button" disabled={!!busy} onClick={()=>reload(n=>n+1)}>{t.refresh}</button></div>
    <h1>{t.reach}</h1>
    {error&&<p role="alert">{error}</p>}
    {!data&&!error&&<p role="status">{t.loading}</p>}
    {data&&<>
      <p>{data.name}</p>
      <article className="surfaceV">
        <h2><Globe2/>{t.searchTitle}</h2>
        <p>{t.profile} <strong>{data.profile.passed} / {data.profile.totalChecks}</strong></p>
        <p>{t[data.next] || t.profileDone}</p>
        {data.website?<p>{data.website}</p>:<Link to={businessLink('presence',id)}>{t.website}</Link>}
        {data.published&&<div className="gs-live">
          <strong>{t.published} · {data.published.passed} / {data.published.total}</strong>
          {data.published.next&&<p>{t[data.published.next]}</p>}
          <Link to={businessLink('presence',id)}>{t.editPage}</Link>
        </div>}
        {data.audit&&<p>{new Date(data.audit.date).toLocaleDateString('en-IN')} · {data.audit.checks?data.audit.issues+' / '+data.audit.checks+' '+t.issues:t.partial}</p>}
        {data.website&&data.allowed&&<button type="button" disabled={!!busy} onClick={()=>run('audit')}>{busy==='audit'?t.loading:t.audit}</button>}
        {data.website&&!data.allowed&&<p>{t.planCheck}</p>}
        <Link to={businessLink('businesses',id)}>{t.editInfo}</Link>
      </article>
      <article className="surfaceV">
        <h2><Sparkles/>{t.aiTitle}</h2>
        {data.ai.total?<><p><strong>{data.ai.hits} / {data.ai.total}</strong> {t.hits}</p>
          {data.ai.providers.map(row=><small key={row.provider}>{{gemini:'Gemini',openai:'OpenAI',claude:'Claude',perplexity:'Perplexity'}[row.provider]||row.provider} · {row.hits} / {row.total}</small>)}
          {data.ai.citations!=null&&<p>{t.citations} · {data.ai.citations}</p>}
          {data.ai.latestScan&&<p>{t.last} · {new Date(data.ai.latestScan).toLocaleDateString('en-IN')}</p>}</>:<p>{t.noAnswers}</p>}
        <Link to={businessLink('scans',id)}>{t.scan}</Link>
      </article>
      <article className="surfaceV">
        <h2><Store/>{t.competitors}</h2>
        {data.competitors.length?<><p>{t.approvedOnly}</p>
          {data.competitors.map(item=><div className="gs-rival" key={item.name}>
            <strong>{item.name}</strong><span>{item.mentions==null?t.tracked:t.mentions+' · '+item.mentions}</span>
          </div>)}</>:<p>{t.noRivals}</p>}
        <form onSubmit={e=>{e.preventDefault();run('rival')}}>
          <label>{t.rivalName}<input minLength={2} maxLength={200} required disabled={!!busy} value={name} onChange={e=>setName(e.target.value)}/></label>
          <button disabled={!!busy||name.trim().length<2}>{busy==='rival'?t.loading:t.addRival}</button>
        </form>
      </article>
    </>}
  </section>
}
