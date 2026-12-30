import {useEffect, useRef, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Building2, CheckCheck, ChevronRight, Compass, Eye,
  Globe2, Languages, LockKeyhole, MapPin, Sparkles, Store, TrendingUp,
} from 'lucide-react'
import api from '../src/services/api'
import {Theme} from '../src/Site'
import {useAuth} from '../src/context/authState'
import {readExperiencePreference, rememberPreference} from '../src/services/experience'
import {sameSession} from '../sessionPolicy.mjs'
import {labels} from './copy.mjs'
import {draftKey, emptyDraft, readDraft, validDetails} from './draft.mjs'
import './shop.css'

const options = [
  ['local',Store], ['web',Globe2], ['team',Building2],
]

function loadDraft(key,language) {
  const fallback=emptyDraft(language,navigator.language)
  try {
    const raw=key && localStorage.getItem(key)
    const draft=readDraft(raw,fallback)
    if (raw && draft===fallback) localStorage.removeItem(key)
    return draft
  } catch { return fallback }
}

export default function GuidedSetup({FullSetup}) {
  const {user,workspace,refreshUser}=useAuth()
  const navigate=useNavigate()
  const key=draftKey(user.id || user._id,workspace.id)
  const [draft,setDraft]=useState(()=>loadDraft(key,readExperiencePreference(user,workspace).language))
  const [alternate,setAlternate]=useState('')
  const [preview,setPreview]=useState(false)
  const [saving,setSaving]=useState('')
  const [warning,setWarning]=useState('')
  const [suggestions,setSuggestions]=useState([])
  const [proposed,setProposed]=useState('')
  const [about,setAbout]=useState('')
  const [storage,setStorage]=useState(draft.step==='intent'?null:true)
  const [session]=useState(()=>localStorage.getItem('rankai_token'))
  const current=()=>sameSession(session,localStorage.getItem('rankai_token'))
  const flight=useRef(null)
  const heading=useRef(null)
  const {step,name,city,offer,category,language}=draft
  const t=labels(language)
  const title=preview?'sample':step==='intent'?'title':step==='details'?'shop':'review'
  const index=['intent','details','review'].indexOf(step)
  useEffect(()=>()=>flight.current?.abort(),[])
  useEffect(()=>{heading.current?.focus()},[title])

  function update(changes) {
    if (flight.current) return
    const next={...draft,...changes}
    setDraft(next)
    setWarning('')
    if (changes.step || changes.language) {
      setSuggestions([])
      setProposed('')
      setAbout('')
    }
    try {
      if (!key) throw Error()
      localStorage.setItem(key,JSON.stringify({...next,until:Date.now()+7*86400000}))
      setStorage(true)
    } catch { setStorage(false) }
  }
  function clear() {
    if (!confirm(t.clearAsk)) return
    try {localStorage.removeItem(key)} catch {setStorage(false);return}
    setDraft(emptyDraft(language))
    setSuggestions([])
    setWarning('')
    setStorage(null)
  }
  function choose(choice) {
    if (choice==='local') update({step:'details'})
    else setAlternate(choice==='web'?'medium':'agency')
  }
  function review(e) {
    e.preventDefault()
    if (!validDetails(draft)) return setWarning('invalid')
    update({step:'review',category:category.trim() || offer.trim()})
  }
  function dashboard(id) {
    if (!current()) return setWarning('expired')
    localStorage.removeItem('rankai_onboarding_pending')
    navigate('/dashboard'+(id?'?business='+encodeURIComponent(id):''),{replace:true})
  }
  async function submit(action) {
    if (flight.current) return
    if (!current()) return setWarning('expired')
    if (!validDetails(draft) || (action==='save'&&!category.trim())) return setWarning('invalid')
    const controller=new AbortController()
    flight.current=controller
    setSaving(action)
    setWarning('')
    const config={signal:controller.signal,expectedSession:session}
    try {
      if (action==='suggest') {
        const {data}=await api.post('/businesses/setup-suggestions',{name,city,country:'India',services:offer,language},config)
        if (!current() || controller.signal.aborted) return setWarning('expired')
        const choices=data.data?.categories || []
        setSuggestions(choices)
        const description=data.data?.description || ''
        setProposed(description)
        if (!choices.length && !description) setWarning('unavailable')
      } else {
        const {data}=await api.post('/experience/simple/confirm',{name,city,offer,category,language,...(about.trim()?{about:about.trim()}:{}),approved:true},config)
        if (!current() || controller.signal.aborted) return setWarning('expired')
        if (!data.businessId) throw Error()
        if (!data.replayed) rememberPreference(user,workspace,{mode:'simple',language,goal:'sales',businessType:'small'})
        try {localStorage.removeItem(key)} catch { /* profile saved on server */ }
        dashboard(data.businessId)
        void refreshUser()
      }
    } catch (err) {
      if (!controller.signal.aborted) setWarning(!current()?'expired':action==='suggest'?'unavailable':
        err.response?.status===409?'existing':'failed')
    } finally {
      flight.current=null
      if (!controller.signal.aborted) setSaving('')
    }
  }
  if (alternate) return <FullSetup initialType={alternate} initialLanguage={language} onBack={()=>setAlternate('')}/>
  const busy=Boolean(saving)
  const back=()=>preview?setPreview(false):update({step:index===2?'details':'intent'})
  return <main className="gs-shell" lang={language==='hi'?'hi':'en'}>
    <header>
      <div className="gs-brand"><span><TrendingUp size={21}/></span>Growbhaya</div>
      <div className="gs-choices"><label className="gs-language"><Languages size={17}/>
        <select aria-label={t.language} value={language} disabled={busy} onChange={e=>update({language:e.target.value})}>
          <option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
        </select>
      </label><Theme/></div>
    </header>
    <div className="gs-panel">
      <aside aria-hidden="true">
        <div className="gs-badge"><Sparkles size={16}/>{t.assistant}</div>
        <img src="/growth/merchant.webp" alt=""/>
        <div className="gs-stamp"><Store size={20}/><div><strong>{name || t.local}</strong><small>{city||'India'}</small></div></div>
      </aside>
      <section className="gs-content">
        <div className="gs-progress">
          {(preview||index>0)&&<button type="button" disabled={busy} onClick={back}><ArrowLeft size={17}/>{t.back}</button>}
          {!preview&&<div aria-hidden="true">{[0,1,2].map(n=><i key={n} data-done={index>=n}/>)}</div>}
        </div>
        <h1 ref={heading} tabIndex={-1}>{t[title]}</h1>
        {preview?<div className="gs-preview">
          <p>{t.sampleNote}</p>
          <div className="gs-proof"><strong>Sharma Kirana</strong><span><MapPin size={15}/>Mathura</span><p>{t.example}</p></div>
          <h2>{t.today}</h2>
          <button type="button" className="gs-primary" onClick={()=>{setPreview(false);choose('local')}}>{t.resume}<ArrowRight size={18}/></button>
        </div>:step==='intent'?<>
          <p>{t.note}</p>
          <div className="gs-options">{options.map(([id,Icon])=>
            <button key={id} type="button" onClick={()=>choose(id)}>
              <span className="gs-icon"><Icon size={22}/></span>
              <span><strong>{t[id]}</strong><small>{t[id+'Hint']}</small></span>
              <ChevronRight size={18}/>
            </button>)}</div>
          <div className="gs-footer">
            <button type="button" onClick={()=>choose('local')}><Compass size={17}/>{t.unsure}</button>
            <button type="button" onClick={()=>setPreview(true)}><Eye size={17}/>{t.peek}</button>
          </div>
        </>:step==='details'?<>
          <p>{t.intro}</p>
          <form onSubmit={review} noValidate>
            <label>{t.name}<input value={name} maxLength={120} autoComplete="organization" placeholder="Sharma Kirana" onChange={e=>update({name:e.target.value,category:''})}/></label>
            <label>{t.city}<input value={city} maxLength={100} autoComplete="address-level2" placeholder="Mathura" onChange={e=>update({city:e.target.value,category:''})}/></label>
            <label>{t.offer}<textarea rows={2} maxLength={180} value={offer} placeholder={t.example} onChange={e=>update({offer:e.target.value,category:''})}/></label>
            <button className="gs-primary">{t.next}<ArrowRight size={18}/></button>
          </form>
        </>:<>
          <div className="gs-proof"><strong>{name}</strong><span><MapPin size={15}/>{city}, India</span><p>{offer}</p></div>
          <label>{t.category}<input value={category} disabled={busy} maxLength={180} onChange={e=>update({category:e.target.value})}/></label>
          {workspace.simpleSetup.ai&&<div className="gs-suggest">
            <button type="button" disabled={busy} onClick={()=>submit('suggest')}><Sparkles size={16}/>{saving==='suggest'?t.loading:t.help}</button>
            <small>{t.consent}</small>
            <div>{suggestions.map(value=><button key={value} type="button" aria-pressed={category===value} disabled={busy} onClick={()=>update({category:value})}>{value}</button>)}</div>
            {proposed&&!about&&<section className="gs-proof"><small>{t.check}</small><p>{proposed}</p>
              <button type="button" disabled={busy} onClick={()=>setAbout(proposed)}>{t.use}</button>
            </section>}
            {about&&<label>{t.about}<textarea disabled={busy} maxLength={500} rows={3} value={about} onChange={e=>setAbout(e.target.value)}/></label>}
          </div>}
          <p className="gs-private"><LockKeyhole size={16}/>{t.privacy}</p>
          <button type="button" className="gs-primary" disabled={busy} onClick={()=>submit('save')}>{saving==='save'?t.loading:t.confirm}<ArrowRight size={18}/></button>
        </>}
        {warning&&<p role="alert">{t[warning]}</p>}
        {!preview&&index>0&&<div className="gs-footer">
          <button type="button" disabled={busy} onClick={()=>dashboard()}>{warning==='existing'?t.dashboard:t.later}</button>
          <button type="button" disabled={busy} onClick={clear}>{t.clear}</button>
        </div>}
        {storage!==null&&!preview&&index>0&&<small role="status"><CheckCheck size={15}/>{storage?t.saved:t.storage}</small>}
      </section>
    </div>
  </main>
}
