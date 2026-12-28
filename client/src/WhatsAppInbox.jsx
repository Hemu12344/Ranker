import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import api from './src/services/api'
import {scheduleEffect} from './scheduleEffect.js'
import './whatsappInbox.css'
import WhatsAppConnect from './WhatsAppConnect.jsx'

const windowMs=24*60*60*1000
const timestamp=value=>new Date(value).toLocaleString()
const labels={received:'Received',pending:'Pending — check before resending',accepted:'Accepted by Meta · delivery not verified',unknown:'Outcome unconfirmed — check business WhatsApp'}
const messagesByPeer=items=>{
 const conversations=new Map()
 for(const message of items) {
   if(!conversations.has(message.peer))conversations.set(message.peer,[])
   conversations.get(message.peer).push(message)
 }
 return conversations
}
export default function WhatsAppInbox({business}) {
 const [status,setStatus]=useState(null),[items,setItems]=useState([]),[peer,setPeer]=useState(''),[draft,setDraft]=useState('')
 const [disconnecting,setDisconnecting]=useState(false)
 const [loading,setLoading]=useState(true),[sending,setSending]=useState(false),[error,setError]=useState(''),[now,setNow]=useState(()=>Date.now())
 const path='/whatsapp/'+business._id
 const refresh=useCallback(async(signal)=>{
  setLoading(true);setError('')
  try {
   const [s,m]=await Promise.all([api.get(path+'/status',{signal}),api.get(path+'/messages',{signal})])
   if(signal?.aborted)return
   setStatus(s.data);setItems(m.data.items||[]);setNow(Date.now())
  } catch {if(!signal?.aborted)setError('Unable to load the WhatsApp inbox. Refresh to try again.')}
  finally{if(!signal?.aborted)setLoading(false)}
 },[path])
 useEffect(()=>{const controller=new AbortController();const stop=scheduleEffect(()=>{refresh(controller.signal)});return()=>{stop();controller.abort()}},[refresh])
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer)},[])
 const groups=messagesByPeer(items),selected=groups.get(peer)||[],ordered=[...selected].reverse()
 const incoming=selected.find(m=>m.direction==='in')
 const remaining=incoming?windowMs-(now-Date.parse(incoming.occurredAt)):0
 const open=Boolean(incoming&&remaining>0&&remaining<=windowMs)
 const allowed=status?.state==='verified'&&status.sending&&open&&!sending&&!loading&&!disconnecting
 const choose=key=>{setPeer(key);setDraft('');setError('')}
 async function reply(event){
  event.preventDefault()
  if(!allowed||!draft.trim())return
  if(!confirm('Send this reply from '+status.displayNumber+' to +'+peer+'?'))return
  setSending(true);setError('')
  let message
  try{
   const r=await api.post(path+'/reply',{inboundId:incoming.id,text:draft.trim(),requestId:crypto.randomUUID()})
   message=r.data.item
   setItems(old=>[message,...old].slice(0,200));setDraft('')
  }catch(e){
   await refresh()
   setError(e.response?.data?.message||'Reply outcome unknown. Check your business WhatsApp before trying again.')
  }finally{setSending(false)}
 }
 async function disconnect(){
  if(!confirm('Disconnect this business from Growbhaya? Existing message records are retained. Revoke app access in Meta separately if needed.'))return
  setDisconnecting(true);setError('')
  try{await api.delete(path+'/connection');setItems([]);setPeer('');setDraft('');await refresh()}catch(e){setError(e.response?.data?.message||'Unable to disconnect. Refresh and try again.')}finally{setDisconnecting(false)}
 }
 return <section className="wa-inbox" aria-label="WhatsApp Business inbox">
  <header><div><span className="wa-kicker"><MessageCircle size={16}/> WhatsApp Business</span><h3>Business conversations</h3><p>Reply through a verified business phone number, not your personal WhatsApp.</p></div>
   <button type="button" disabled={loading||sending} onClick={()=>refresh()}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p className="wa-alert" role="alert">{error}</p>}
  {status?.disconnect&&<button type="button" className="wa-disconnect" disabled={loading||sending||disconnecting} onClick={disconnect}>{disconnecting?'Disconnecting…':'Disconnect business number'}</button>}
  {loading&&!status?<p>Checking business connection…</p>:status?.signup?<WhatsAppConnect path={path} onConnected={refresh}/>:status?.state!=='verified'?<div className="wa-empty">
   <ShieldCheck size={22}/><div><strong>{status?.state==='verification_failed'?'Business verification failed':'Business number not connected'}</strong>
   <p>Self-service onboarding is not enabled for this account, or the connection needs attention. Contact your workspace administrator. No messages are sent automatically.</p></div>
  </div>:<>
   <div className="wa-verified"><ShieldCheck size={17}/><span>Verified business number: <b>{status.displayNumber}</b> {status.verifiedName&&' · '+status.verifiedName}</span></div>
   {!status.sending&&<p>Incoming messages only. Outbound replies are disabled by the operator.</p>}
   {!groups.size?<p className="wa-empty">No WhatsApp texts received. Ask a permitted test contact to message the connected business number first.</p>:<div className="wa-layout">
    <nav aria-label="Conversations">{[...groups.entries()].map(([key,list])=><button type="button" key={key} aria-pressed={peer===key} onClick={()=>choose(key)} disabled={sending}><b>+{key}</b><small>{list[0].text.slice(0,70)}</small></button>)}</nav>
    <div className="wa-thread">
     {!peer?<p>Select a conversation to see its messages.</p>:<>
      <h4>+{peer}</h4>
      <p className="wa-window">{open?'Customer reply window open · '+Math.ceil(remaining/60000)+' min remaining':'Reply window closed. Approved templates are not available yet.'}</p>
      <div className="wa-messages" aria-live="polite">{ordered.map(m=><div key={m.id} className={'wa-message '+(m.direction==='out'?'out':'in')}><small>{m.direction==='out'?'Business':'Customer'} · {timestamp(m.occurredAt)}</small><p>{m.text}</p><small>{labels[m.status]}</small></div>)}</div>
      <form className="wa-compose" onSubmit={reply}><label>Reply<textarea value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} disabled={!allowed} placeholder="Write a reply to this customer…"/></label><button className="gvsave" disabled={!allowed||!draft.trim()}>Send business reply</button></form>
     </>}
    </div>
   </div>}
   <p className="wa-caption">Latest 200 text messages. Incoming customer texts open a 24-hour reply window; website enquiries alone do not. No broadcast or template sending.</p>
  </>}
 </section>
}
