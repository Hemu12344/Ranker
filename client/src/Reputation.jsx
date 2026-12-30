import {publicOrigin} from './publicOrigin.mjs'
import PhoneField from './PhoneField'
import {useEffect,useState} from 'react'
import {useParams} from 'react-router-dom'
import {Star,Copy,MessageCircle,RefreshCw,ArrowUpRight} from 'lucide-react'
import {Code} from './Presence'
import {languages,invite,draftReply,metrics} from './reviewTools.mjs'
import api from './src/services/api'
import './reputation.css'

function useData(path){
 const [snapshot,set]=useState(null)
 const [version,refresh]=useState(0)
 useEffect(()=>{
  const ctrl=new AbortController()
  api.get(path,{signal:ctrl.signal}).then(r=>{
   if(!ctrl.signal.aborted)set({path,data:r.data,version})
  }).catch(()=>{if(!ctrl.signal.aborted)set({path,data:false,version})})
  return ()=>ctrl.abort()
 },[path,version])
 return [snapshot?.path===path&&snapshot.version===version?snapshot.data:null,()=>refresh(x=>x+1)]
}
function Language({value,onChange}){
 return <select aria-label="Draft language" value={value} onChange={e=>onChange(e.target.value)}>{languages.map(l=><option key={l}>{l}</option>)}</select>
}
function CopyText({text,label}){
 const [note,say]=useState('')
 return <button disabled={!text.trim()} onClick={async()=>{
  try{await navigator.clipboard.writeText(text);say('Copied')}catch{say('Select text to copy')}
  setTimeout(()=>say(''),2000)
 }}><Copy size={15}/>{note||label}</button>
}
export default function Reputation({b}){
 const path='/reputation/manage/'+b._id
 const [settings,reload]=useData(path)
 const [filter,pick]=useState('All'),[days,range]=useState('30'),[page,go]=useState(1)
 const [box,refresh]=useData(path+'/inbox?days='+days+'&filter='+filter+'&page='+page)
 function select(value){go(1);pick(value)}
 const [tab,show]=useState('Inbox')
 return <div className="rp">
  <div className="gh-between"><div className="rp-row">{['Inbox','Collect feedback'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>show(t)}>{t}</button>)}</div>
  <p>{settings?.enabled?'● Collection enabled':'Collection offline'}</p></div>
  <div hidden={tab!=='Collect feedback'}>
   {settings===false?<button onClick={reload}>Retry loading settings</button>:settings?<Setup key={settings.revision} {...{path,b,settings,reload}}/>:<p>Loading settings…</p>}
  </div>
  <div hidden={tab!=='Inbox'}>
   <section className="gh-panel">
    <div className="gh-between"><h2>Private feedback</h2>
     <div className="rp-row"><select aria-label="Feedback period" value={days} onChange={e=>{go(1);range(e.target.value)}}><option value="30">Last 30 days</option><option value="all">All time</option></select>
      <button aria-label="Refresh inbox" onClick={refresh}><RefreshCw size={16}/></button></div></div>
    {!box?(box===false?<p role="alert">Inbox unavailable. Try refreshing.</p>:<p>Loading feedback…</p>):<>
     <Stats counts={box.counts} select={select}/>
     <p>Private submissions only. Ratings are self-reported. Google reviews are not included.</p>
     <div className="rp-row">{['All','Open','Priority','Resolved'].map(v=><button key={v} aria-pressed={filter===v} onClick={()=>select(v)}>{v}</button>)}</div>
     {!box.items.length&&<div className="rp-empty"><h2>No feedback in this view</h2>
      <p>{filter==='Priority'?'No open one or two star submissions.':'Share a link with customers or display your QR at checkout.'}</p>
      <button onClick={()=>show('Collect feedback')}>Get invite link →</button></div>}
     {box.items.map(item=><Entry key={item._id} {...{item,path,b}} refresh={()=>{if(page>1&&box.items.length===1)go(page-1);else refresh()}}/>)}
     {(box.total>10||page>1)&&<div className="gh-between"><button disabled={page<=1} onClick={()=>go(page-1)}>Previous</button>Page {page} · {box.total} results<button disabled={page*10>=box.total} onClick={()=>go(page+1)}>Next</button></div>}
    </>}
   </section>
  </div>
 </div>
}

function Stats({counts,select}){
 const {avg,bins,open,priority,total,focus}=metrics(counts)
 return <>
  <div className="rp-stats">
   <div><small>AVERAGE RATING</small><strong>{avg} <Star fill="#ffcc64" color="#ffcc64" size={25}/></strong>{total} submissions</div>
   <div>{[5,4,3,2,1].map(i=><div className="rp-bar" key={i}>{i} <progress max={total||1} value={bins[i-1]}/>{bins[i-1]}</div>)}</div>
   <div><small>OPEN CASES</small><strong>{open}</strong>{priority} rated 1–2 stars</div>
  </div>
  {focus&&<button className="rp-focus" onClick={()=>select('Priority')}>Review {focus[0].toLowerCase()} first · {focus[1]} open low ratings <ArrowUpRight size={16}/></button>}
 </>
}
function Entry({item,path,b,refresh}){
 const [status,change]=useState(item.status),[note,edit]=useState(item.note)
 const [language,pick]=useState('English'),[reply,type]=useState(()=>draftReply(b.name,item,'English'))
 const [busy,lock]=useState(false),[error,fail]=useState('')
 const endpoint=path+'/inbox/'+item._id
 async function save(remove){
  if(remove&&!confirm('Delete this feedback, contact details and notes? This changes your statistics.'))return
  lock(true);fail('')
  try{
   if(remove)await api.delete(endpoint+'?revision='+item.revision)
   else await api.patch(endpoint,{status,note,revision:item.revision})
   refresh()
  }catch(e){fail(e.response?.data?.message||'Unable to update. Refresh to retry.');lock(false)}
 }
 return <article className="rp-entry">
  <div className="gh-between"><b><span aria-label={item.rating+' stars'}>{'★'.repeat(item.rating)}{'☆'.repeat(5-item.rating)}</span> · {item.topic}</b>
   <small>{new Date(item.createdAt).toLocaleDateString('en-IN')} · {item.status}</small></div>
  <blockquote>{item.message}</blockquote>
  <details><summary>Manage & prepare reply</summary>
   <fieldset disabled={busy}>
    <div className="gh-between"><label>Case status <select value={status} onChange={e=>change(e.target.value)}>{['New','In progress','Resolved'].map(v=><option key={v}>{v}</option>)}</select></label>
     <button onClick={()=>save(true)}>Delete</button></div>
    <label>Internal note<textarea rows={2} maxLength={500} value={note} onChange={e=>edit(e.target.value)}/></label>
    <button className="rp-main" onClick={()=>save(false)}>Save case</button>
    {error&&<p role="alert">{error}</p>}
    <div className="gh-between"><b>Suggested reply</b><Language value={language} onChange={v=>{if(reply!==draftReply(b.name,item,language)&&!confirm('Replace edited reply?'))return;pick(v);type(draftReply(b.name,item,v))}}/></div>
    <textarea aria-label="Suggested reply" rows={4} maxLength={700} value={reply} onChange={e=>type(e.target.value)}/>
    <div className="rp-row"><CopyText text={reply} label="Copy reply"/>
     {item.phone?<a target="_blank" rel="noreferrer" href={'https://wa.me/'+item.phone.slice(1)+'?text='+encodeURIComponent(reply)}>Reply on WhatsApp ↗</a>:<p>No follow-up requested.</p>}</div>
    <p>Review and send manually. Draft replies are temporary. Save notes before changing views.</p>
   </fieldset>
  </details>
 </article>
}

function Setup({path,b,settings,reload}){
 const [google,type]=useState(settings.google),[error,fail]=useState(''),[busy,lock]=useState(false)
 async function save(enabled){
  lock(true)
  try{
   await api.put(path,{enabled,google:enabled?google.trim():settings.google,revision:settings.revision})
   reload()
  }catch(e){fail(e.response?.data?.message||'Unable to save settings.');lock(false)}
 }
 return <div className="rp-stack">
  <section className="gh-panel"><h2>Review collection</h2>
   <p>Enable a public page for {b.name} and its city. A Google listing is optional. Pausing disables the page and its QR, while existing private feedback stays in your inbox.</p>
   <label>Google review URL · optional<input type="url" placeholder="https://g.page/r/…/review" maxLength={250} value={google} onChange={e=>type(e.target.value)}/></label>
   <p>Use your Google Business Profile review link. Offer the same choices to every customer regardless of rating.</p>
   <div className="rp-row"><button className="rp-main" disabled={busy} onClick={()=>save(true)}>{settings.enabled?'Save link':'Enable feedback page'}</button>
    {settings.enabled&&<button disabled={busy} onClick={()=>save(false)}>Pause collection</button>}</div>
   {error&&<p role="alert">{error}</p>}
  </section>
  {settings.enabled&&<Share {...{b,settings}}/>}
 </div>
}
function Share({b,settings}){
 const [direct,toggle]=useState(false),[language,pick]=useState('English')
 const url=direct?settings.google:publicOrigin(location.origin)+'/feedback/'+settings.code
 const [custom,edit]=useState(null)
 function reset(fn){if(custom!==null&&!confirm('Replace your edited invitation?'))return;edit(null);fn()}
 const text=custom??invite(b.name,url,language)
 return <section className="gh-panel">
  <div className="gh-between"><h2>Invite customers</h2><Language value={language} onChange={v=>reset(()=>pick(v))}/></div>
  {settings.google&&<div className="rp-row"><button aria-pressed={!direct} onClick={()=>reset(()=>toggle(false))}>Feedback page</button><button aria-pressed={direct} onClick={()=>reset(()=>toggle(true))}>Google directly</button></div>}
  <div className="rp-share"><Code key={url} url={url} filename={direct?'google-review.png':'customer-feedback.png'}/>
   <div><a href={url} target="_blank" rel="noreferrer">{url} ↗</a>
    <p>{direct?'Direct Google links stay active even when collection is paused.':/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)?'Local link only. Create the customer QR on your deployed site.':'Customers can send private feedback here.'}</p>
    <CopyText text={url} label="Copy link"/></div>
  </div>
  <label>Invitation<textarea rows={4} value={text} maxLength={900} onChange={e=>edit(e.target.value)}/></label>
  <div className="rp-row"><CopyText text={text} label="Copy invitation"/>
   {text.trim()&&<a className="rp-main" href={'https://wa.me/?text='+encodeURIComponent(text)} target="_blank" rel="noreferrer"><MessageCircle size={16}/>Open WhatsApp</a>}</div>
  <p>Only invite customers who agreed to receive messages. You choose the recipient and send.</p>
 </section>
}

export function PublicFeedback(){
 const {code}=useParams()
 return <Customer key={code} code={code}/>
}
function Customer({code}){
 const path='/reputation/public/'+encodeURIComponent(code)
 const [b,retry]=useData(path)
 const [rating,rate]=useState(0),[contact,ask]=useState(false)
 const [busy,lock]=useState(false),[done,finish]=useState(false),[error,fail]=useState('')
 async function submit(e){
  e.preventDefault()
  if(!rating||busy)return
  const form=new FormData(e.currentTarget)
  lock(true);fail('')
  try{
   await api.post(path,{rating,topic:form.get('topic'),message:form.get('message'),
    contact,phone:contact?form.get('phone').replace(/[\s()-]/g,''):''})
   finish(true)
  }catch(e){fail(e.response?.data?.message||'Could not confirm delivery. Check your connection.')}
  finally{lock(false)}
 }
 return <main className="rp-public"><section>
  {!b?(b===false?<div>Feedback unavailable. <button onClick={retry}>Retry</button></div>:'Loading…'):<>
   <header><small>YOUR EXPERIENCE</small><h1>{b.name}</h1><p>{b.city}</p></header>
   {b.google&&<a target="_blank" rel="noreferrer" href={b.google}>Write a public Google review <ArrowUpRight size={18}/></a>}
   {done?<div role="status"><h2>Thank you for sharing.</h2><p>Your private feedback was sent to {b.name}. It was not posted on Google.</p></div>:
    <form onSubmit={submit}><fieldset disabled={busy}>
     <h2>Send private feedback</h2>
     <p>Only the business team can read your message. Please leave out sensitive information.</p>
     <div className="rp-stars" role="group" aria-label="Rate your experience">{[1,2,3,4,5].map(i=>
      <button key={i} type="button" aria-label={i+' stars'} aria-pressed={rating===i} onClick={()=>rate(i)}>
       <Star fill={rating>=i?'#ffcb62':'none'} color={rating>=i?'#985208':'#64748b'} size={26}/></button>)}</div>
     <small aria-live="polite">{['Choose 1 to 5 stars','1 · Very poor','2 · Poor','3 · Okay','4 · Good','5 · Excellent'][rating]}</small>
     <label>Topic<select name="topic">{['Service','Quality','Pricing','Timing','Other'].map(v=><option key={v}>{v}</option>)}</select></label>
     <label>Your feedback<textarea name="message" rows={4} maxLength={800} required placeholder="What worked well or could be better?"/></label>
     <label className="rp-opt"><input type="checkbox" checked={contact} onChange={e=>ask(e.target.checked)}/>I agree to share my number for a WhatsApp reply about this feedback.</label>
     {contact&&<PhoneField label="WhatsApp number" name="phone" required/>}
     {error&&<p role="alert">{error}</p>}
     <button disabled={!rating} type="submit">{busy?'Sending…':'Send private feedback'}</button>
    </fieldset></form>}
  </>}
 </section></main>
}
