import {useEffect,useState} from 'react'
import api from '../src/services/api'

function Reply({row,onDone}){
 const [text,edit]=useState(''),[error,fail]=useState(false),[busy,lock]=useState(false)
 const [session]=useState(()=>localStorage.getItem('rankai_token'))
 async function send(){
  if(!confirm('Send this reply to the requesting workspace in Growbhaya?'))return
  lock(true)
  try{
   await api.patch('/platform/plan-questions/'+row._id,{answer:text.trim(),revision:row.revision},{expectedSession:session})
   onDone()
  }catch{fail(true);lock(false)}
 }
 return <article className="surfaceV"><h3>{row.planName} · {row.topic} · {row.language}</h3>
 <p>From {row.from} · {new Date(row.requestedAt).toLocaleString('en-IN')} · {row.paidSince?'Later verified payment':'No later verified payment'}</p>
 {row.answer?<p>{row.answer}</p>:<>
 <label>In-app reply<textarea rows={3} value={text} maxLength={380} onChange={e=>edit(e.target.value)}/></label>
 <p>8–380 characters. Keep contact, payment details and links out.</p>
 <button disabled={busy||text.trim().length<8} onClick={send}>Send in-app reply</button>
 {error&&<p role="alert">Reply unconfirmed. Check your text and refresh requests.</p>}</>}</article>
}
export default function PlanHelp(){
 const [page,go]=useState(1),[tick,refresh]=useState(0),[data,set]=useState(),[failed,fail]=useState(false)
 useEffect(()=>{
  const ctrl=new AbortController()
  api.get('/platform/plan-questions',{params:{page},signal:ctrl.signal}).then(r=>{
   if(!ctrl.signal.aborted){set(r.data);fail(false)}
  }).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
  return ()=>ctrl.abort()
 },[page,tick])
 function reload(n){set(null);go(n);refresh(t=>t+1)}
 return <section><div className="spread"><h2>Plan help</h2><button onClick={()=>reload(1)}>Refresh requests</button></div>
 {failed?<p role="alert">Unable to load requests.</p>:!data?<p>Loading requests…</p>:<>
 <p>{data.stats.waiting} waiting · {data.stats.requests} active requests · {data.stats.paidSince} with a later verified payment</p>
 <p>Active requests last 30 days unless withdrawn. A later payment does not prove this conversation led to a sale.</p>
 {data.rows.map(row=><Reply key={row._id+':'+row.revision} row={row} onDone={()=>reload(1)}/>)}
 {page>1&&<button onClick={()=>reload(page-1)}>Previous</button>}
 {data.stats.requests>20*page&&<button onClick={()=>reload(page+1)}>Next</button>}</>}</section>
}
