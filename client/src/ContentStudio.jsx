import {useEffect,useState} from 'react'
import {useNavigate,useOutletContext} from 'react-router-dom'
import {Copy,Download,ArrowUpRight} from 'lucide-react'
import api from './src/services/api'
import {dates,dateKey,channels,languages,topics,offerings,planDay,write,payload,campaign} from './contentPlan.mjs'
import './contentStudio.css'

export default function ContentStudio({b}){
 const [start,setStart]=useState(()=>dateKey())
 const [language,choose]=useState('English')
 const [edited,change]=useState({})
 const [busy,lock]=useState(false)
 const dirty=Object.keys(edited).length>0
 useEffect(()=>{
  if(!dirty)return
  function warn(e){e.preventDefault();e.returnValue=true}
  window.addEventListener('beforeunload',warn)
  return ()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 return <div className="ct">
  <section className="gh-panel gh-between">
   <div><small>30-DAY CALENDAR</small><h2>{b.name}</h2><p>Profile-based templates · 1 post per day · manual publishing</p></div>
   <div className="ct-row">
    <label>Start date<input type="date" min="2000-01-01" max="2099-12-02" disabled={busy} value={start}
     onChange={e=>{if(e.target.value&&e.target.validity.valid&&(!dirty||confirm('Discard unsaved edits and change dates?'))){change({});setStart(e.target.value)}}}/></label>
    <label>New ideas<select disabled={busy} value={language} onChange={e=>choose(e.target.value)}>{languages.map(x=><option key={x}>{x}</option>)}</select></label>
   </div>
  </section>
  <Planner key={start} {...{b,start,language,edited,change,busy,lock}}/>
 </div>
}

function Planner({b,start,language,edited,change,busy,lock}){
 const path='/campaigns/'+b._id+'/content/'
 const {drafts}=useOutletContext()
 const navigate=useNavigate()
 const [saved,set]=useState(null),[index,select]=useState(0)
 const [note,say]=useState(''),[attempt,retry]=useState(0)
 useEffect(()=>{
  let live=true
  api.get(path+'calendar',{params:{start}}).then(({data})=>{
   if(live)set(Object.fromEntries(data.items.map(item=>[item.day,payload(item)])))
  }).catch(()=>{if(live)set(false)})
  return ()=>{live=false}
 },[path,start,attempt])
 if(saved===false)return <button onClick={()=>{set(null);retry(attempt+1)}}>Calendar unavailable · Retry</button>
 if(!saved)return <p>Loading calendar…</p>
 const days=dates(start),day=days[index]
 const items=days.map((key,i)=>edited[key]||saved[key]||planDay(b,i,language))
 const d=items[index]
 const invalid=!d.subject.trim()||!d.headline.trim()||!d.caption.trim()||d.caption.length>650
 function edit(values){change({...edited,[day]:{...d,...values}});say('')}
 function generate(values){
  if((edited[day]||saved[day])&&!confirm('Rewrite this headline and caption? The post will return to Draft.'))return
  edit(write(b,{...d,...values}))
 }
 async function save(){
  lock(true);say('')
  try{
   const {data}=await api.put(path+day,payload(d))
   set({...saved,[day]:payload(data)})
   const next={...edited};delete next[day];change(next)
   say('Saved to your workspace.')
  }catch(e){say(e.response?.data?.message||'Save failed. Your edits are still here.')}
  finally{lock(false)}
 }
 function send(){
  if(drafts.has(b._id)&&!confirm('Replace the existing unsaved campaign draft?'))return
  drafts.set(b._id,{d:campaign(b,d)})
  navigate('/dashboard/marketing?business='+b._id+'#campaign-edit')
 }
 function exportText(){
  const text=items.map((x,i)=>[days[i]+' · '+x.source+' · '+x.language+' · '+(edited[days[i]]?'Unsaved':saved[days[i]]?x.stage:'Idea'),x.headline,x.caption].join('\n')).join('\n\n———\n\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.download='Content-'+start+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 const dirty=Object.keys(edited).length
 return <fieldset disabled={busy}>
  <section className="gh-panel ct-calendar">
   <div className="gh-between"><h2>{Object.keys(saved).length} / 30 saved</h2><button onClick={exportText}><Download size={15}/>Export 30 days</button></div>
   <div className="ct-grid">{days.map((key,i)=><button key={key} title={key+' · '+topics[items[i].topic]} aria-label={key+' '+items[i].source} aria-pressed={i===index} onClick={()=>{select(i);say('')}}>
    <span>{new Date(key+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span>
    <b data-n={channels.indexOf(items[i].source)}>{['Google','Insta','WA'][channels.indexOf(items[i].source)]}</b>
    <span>{edited[key]?'Edited':saved[key]?.stage||'Idea'}</span>
   </button>)}</div>
   <p>{dirty?dirty+' unsaved. Save each edited date before leaving or switching businesses.':'Select a date to prepare a post. Posted status is a manual record.'}</p>
  </section>
  <section className="gh-panel ct-editor">
   <small>{day} · {edited[day]?'UNSAVED':saved[day]?'SAVED':'SUGGESTION'}</small>
   <div className="ct-pair">
    <label>Channel<select value={d.source} onChange={e=>generate({source:e.target.value})}>{channels.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Language<select value={d.language} onChange={e=>generate({language:e.target.value})}>{languages.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Post angle<select value={d.topic} onChange={e=>generate({topic:Number(e.target.value)})}>{topics.map((x,i)=><option key={x} value={i}>{x}</option>)}</select></label>
    <label>Status<select value={d.stage} onChange={e=>edit({stage:e.target.value})}>{['Draft','Ready','Posted'].map(x=><option key={x}>{x}</option>)}</select></label>
   </div>
   <div className="ct-row"><label>Product or service<input list="ct-options" value={d.subject} maxLength={120} onChange={e=>edit({subject:e.target.value})}/></label>
   <datalist id="ct-options">{offerings(b).map(x=><option key={x} value={x}/>)}</datalist>
   <button disabled={!d.subject.trim()} onClick={()=>generate({})}>Rewrite</button></div>
   <label>Poster headline<input value={d.headline} maxLength={64} onChange={e=>edit({headline:e.target.value})}/></label>
   <label>Caption · {d.caption.length} / 650<textarea value={d.caption} rows={6} maxLength={650} onChange={e=>edit({caption:e.target.value})}/></label>
   <p>{d.source==='WhatsApp'?'Share only with people who agreed to receive messages.':'Review your details before publishing.'} {invalid?'Fill all fields and keep the caption under 651 characters.':''}</p>
   <div className="ct-row"><button className="ct-save" disabled={invalid} onClick={save}>{busy?'Saving…':'Save post'}</button>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(d.caption);say('Caption copied.')}catch{say('Select the caption and copy manually.')}}}><Copy size={14}/>Copy</button>
    <button disabled={invalid||!!dirty||!saved[day]} onClick={send}>Create poster <ArrowUpRight size={15}/></button></div>
   <p role="status">{note||((dirty||!saved[day])?'Save your edits and this post to open Marketing Studio.':'Create poster opens a new campaign draft.')}</p>
  </section>
 </fieldset>
}
