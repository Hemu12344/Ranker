import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import api from '../src/services/api'
import './operations.css'
const money=n=>'₹'+(n/100).toFixed(2)
const message=e=>e.response?.data?.message||({402:'An active Growth or higher plan is required.',403:'Access is unavailable. Check your role with the owner.',409:'Something changed. Refresh and check before retrying.'}[e.response?.status]||'Unable to complete this request. Check your connection and settings.')
function useRead(url,session,revision){
 const [result,set]=useState({})
 useEffect(()=>{
  if(!url)return
  const controller=new AbortController()
  api.get(url,{signal:controller.signal,expectedSession:session}).then(({data})=>{
   if(!controller.signal.aborted)set({url,revision,data})
  }).catch(e=>{if(!controller.signal.aborted)set({url,revision,error:message(e)})})
  return ()=>controller.abort()
 },[url,revision,session])
 return result.url===url&&result.revision===revision?result:{}
}
export default function Operations(){
 const [session]=useState(()=>localStorage.getItem('rankai_token'))
 const [active,choose]=useState('')
 const {data,error}=useRead('/operations',session,0)
 if(!data)return <div className="ops"><p role="status">{error||'Loading…'}</p>{error&&<Link to="/dashboard">Return home</Link>}</div>
 const id=active||data.businesses[0]?._id
 return <main className="ops">
  <label>Business<select value={id||''} onChange={e=>choose(e.target.value)}>{data.businesses.map(b=><option key={b._id} value={b._id}>{b.name}</option>)}</select></label>
  {id?<Desk key={id} path={'/operations/'+id} session={session}/>:<p>No assigned businesses. Ask your workspace owner to grant access.</p>}
 </main>
}
function Desk({path,session}){
 const [rev,reload]=useState(0),[status,say]=useState(''),[busy,wait]=useState(false)
 const [section,pick]=useState('')
 const {data,error}=useRead(path,session,rev)
 const refresh=()=>reload(v=>v+1)
 async function run(task,success='Saved'){
  if(busy)return
  say('');wait(true)
  try{await task();say(success);refresh()}
  catch(e){say(message(e));refresh()}finally{wait(false)}
 }
 const request=(method,url,data)=>api({method,url:path+url,data,expectedSession:session})
 const action=(method,url,data)=>run(()=>request(method,url,data))
 if(!data)return <p role="status">{error||'Checking access…'}</p>
 const tabs=data.website?['Domain']:data.role==='owner'?['Delivery','Team','Accounts','Alerts','Domain']:data.role==='courier'?['Delivery']:['Accounts']
 const tab=tabs.includes(section)?section:tabs[0]
 return <>
  <header><h1>{data.website?'Your domain':'Business operations'}</h1><button disabled={busy} onClick={()=>{say('');refresh()}}>Refresh</button></header>
  <fieldset disabled={busy}>
   {tabs.length>1&&<nav>{tabs.map(item=><button aria-pressed={tab===item} key={item} onClick={()=>{pick(item);say('')}}>{item}</button>)}</nav>}
   <p role="status">{busy?'Working…':status}</p>
   {tab==='Team'&&<>
    <h2>Staff access</h2><p>Grant one role per member. Changing access clears their current assignments. Existing workspace administrators keep their own permissions.</p>
    {!data.team.length&&<p>Invite a workspace member first.</p>}
    {data.team.map(m=><form key={m.member} onSubmit={e=>{
     e.preventDefault()
     const f=new FormData(e.currentTarget)
     if(window.confirm('Update permissions and clear current deliveries for '+m.name+'?'))action('put','/team',{member:m.member,version:m.version,role:f.get('role'),days:Number(f.get('days'))})
    }}><h3>{m.name}</h3><p>{m.role}{m.role!=='none'&&' · until '+new Date(m.expires).toLocaleDateString()}</p>
     <label>Access<select name="role" defaultValue={m.role}><option value="none">No access</option><option value="courier">Assigned deliveries</option><option value="accounts">Payment register</option></select></label>
     <label>Days<input type="number" name="days" required min="1" max="90" defaultValue="7"/></label>
     <button>Update access</button></form>)}
   </>}
   {tab==='Delivery'&&<><h2>Confirmed deliveries</h2>
    {!data.orders.length&&<p>{data.role==='courier'?'No dispatched orders assigned to you.':'Confirmed deliveries appear here. Confirm incoming orders in your store.'}</p>}
    {data.orders.map(o=><article key={o.id}>
     <header><b>#{o.id.slice(-8)}</b><span>{{preparing:'Preparing',dispatched:'Dispatched',outForDelivery:'Out for delivery'}[o.progress]}</span></header>
     {o.phone&&<><p>{o.address}</p><a href={'tel:'+o.phone}>{o.phone}</a><p>{o.due?'Collect '+money(o.due):'No cash collection requested'}</p></>}
     {data.team&&<label>Delivery partner<select value={o.assigned||''} onChange={e=>action('post','/delivery/'+o.id,{updated:o.updated,action:'assign',member:e.target.value||null})}>
      <option value="">Unassigned</option>{data.team.filter(m=>m.role==='courier').map(m=><option key={m.member} value={m.member}>{m.name}</option>)}
     </select></label>}
     {o.progress!=='outForDelivery'&&<button onClick={()=>action('post','/delivery/'+o.id,{updated:o.updated,action:o.progress==='preparing'?'dispatched':'outForDelivery'})}>{o.progress==='preparing'?'Mark dispatched':'Start delivery'}</button>}
     {o.handoff?<p>Partner reported handoff · {new Date(o.handoff).toLocaleString()}. The owner must verify delivery and any cash received.</p>:
      o.progress==='outForDelivery'&&data.role==='courier'&&<button onClick={()=>{if(window.confirm('Report handoff to the owner? This leaves payment and final order status unchanged.'))action('post','/delivery/'+o.id,{action:'handoff',updated:o.updated})}}>Report handoff</button>}
     {o.tracking&&o.progress!=='preparing'&&<Carrier {...{path,session}} id={o.id}/>}
    </article>)}
   </>}
   {tab==='Accounts'&&<Books {...{path,session}}/>}
   {tab==='Domain'&&<Domain {...{path,session,action}}/>}
   {tab==='Alerts'&&<Alerts {...{path,session,request,run}}/>}
  </fieldset>
 </>
}
function Carrier({path,id,session}){
 const [rev,change]=useState(0)
 const {data,error}=useRead(rev?path+'/tracking/'+id:null,session,rev)
 return <><button onClick={()=>change(v=>v+1)}>Check Shiprocket</button><p>{data?.status||error}</p></>
}
function Domain({path,session,action}){
 const {data:d,error}=useRead(path+'/domain',session,0)
 if(!d)return <p>{error||'Checking connection…'}</p>
 const post=(actionName,fields)=>action('post','/domain',{action:actionName,revision:d.revision,...fields})
 return <article>
  <h2>Connect a subdomain</h2><p>Use a domain you own for your published page. Keep the verification record in DNS.</p>
  {(!d.host||d.state==='verify')&&<form onSubmit={e=>{e.preventDefault();post('start',{host:new FormData(e.currentTarget).get('host').trim()})}}>
   <label>Hostname<input name="host" defaultValue={d.host} placeholder="www.example.com" required/></label>
   <button>{d.host?'Replace ownership check':'Get ownership check'}</button>
  </form>}
  {d.host&&<><h3>{d.host} · {d.state}</h3>
   <p>TXT · _growbhaya.{d.host}</p><code>{d.proof}</code>
   {d.available&&<><p>{d.auto?'Create a missing CNAME automatically':'CNAME target'} · {d.target}</p>
    <button onClick={()=>{if(window.confirm('Verify ownership and request DNS and TLS setup for '+d.host+'? Provider charges may apply.'))post('connect',{approved:true})}}>Verify & connect</button></>}
   {d.state==='active'&&<button onClick={()=>post('pause',{approved:true})}>Pause domain</button>}
  </>}
  {!d.available&&<p>DNS and certificate provider setup is pending. No external changes will be made.</p>}
 </article>
}
function Books({path,session}){
 const [cursor,move]=useState(''),[order,select]=useState(''),[state,type]=useState(''),[error,say]=useState('')
 const url=path+'/books?before='+cursor
 const list=useRead(url,session,0)
 const detail=useRead(order?path+'/books/'+order+'?state='+state:null,session,0)
 const doc=detail.data
 async function download(){
  try{
   const {data}=await api.get(url+'&format=csv',{expectedSession:session,responseType:'blob'})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(data);a.download='payment-register.csv';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),4000)
  }catch(e){say(message(e))}
 }
 return <><h2>Payment register</h2>
  <p>Paid and fulfilled orders, including refunds. Each export covers the current page. Match posting keys before importing.</p>
  {list.data&&<p>Accounting connector · {list.data.sync?'configured':'off'} · {list.data.issues} postings to review</p>}
  {list.data?.rows.length>0&&<button onClick={download}>Download journal CSV</button>}
  <p role="status">{error||list.error||detail.error||(!list.data?.rows.length?'No entries to show.':'')}</p>
  {order&&<article>
   <label>Place of supply · state code for GST estimate<input value={state} inputMode="numeric" maxLength="2" onChange={e=>type(e.target.value.replace(/\D/g,''))}/></label>
   {doc&&<section className="gb-invoice">
    <h2>Invoice draft · {doc.draft||doc.id}</h2>
    <p>{doc.date&&new Date(doc.date).toLocaleDateString()} · For review only. Not valid for tax filing.</p>
    {doc.seller&&<p>{doc.seller.legalName} · {doc.seller.gstin} · {doc.seller.address}</p>}
    {doc.details.map((i,k)=><p key={k}>{i.name} {i.variant} × {i.quantity} · {money(i.quantity*i.price)}</p>)}
    <p>Discount {money(doc.discount)} · Delivery {money(doc.shipping)} · Points {doc.points}</p>
    {doc.lines?.map((l,k)=><p key={k}>HSN {l.hsn} · CGST {money(l.cgst)} · SGST {money(l.sgst)} · IGST {money(l.igst)}</p>)}
    {!doc.lines&&<p>Tax breakdown unavailable. Check seller, product and destination details.</p>}
    <b>Total {money(doc.total)} · Refunded {money(doc.refund)} · Net {money(doc.net)}</b>
   </section>}
   <button disabled={!doc} onClick={()=>window.print()}>Print draft</button>
   <button onClick={()=>select('')}>Close</button>
  </article>}
  {list.data?.rows.map(r=><article key={r.id}><header><span>#{r.id.slice(-8)} · {money(r.net)}</span>
   <button onClick={()=>{select(r.id);type('')}}>View draft</button></header></article>)}
  {cursor&&<button onClick={()=>{move('');select('')}}>First page</button>}
  {list.data?.next&&<button onClick={()=>{move(list.data.next);select('')}}>Next page</button>}
 </>
}
function Alerts({path,session,request,run}){
 const {data,error}=useRead(path+'/alerts',session,0)
 if(!data)return <p>{error||'Loading…'}</p>
 async function subscribe(on){
  const sw=await navigator.serviceWorker.register('/order-alerts.js',{scope:'/order-alerts/'})
  if(!sw.active)await new Promise((resolve,reject)=>{
   const worker=sw.installing||sw.waiting
   const timeout=setTimeout(()=>reject(Error('timeout')),12000)
   worker?.addEventListener('statechange',()=>{if(worker.state==='activated'){clearTimeout(timeout);resolve()}})
  })
  const old=await sw.pushManager.getSubscription()
  if(!on){
   if(old){await request('delete','/device',{endpoint:old.endpoint});await old.unsubscribe()}
   return
  }
  const key=Uint8Array.from(atob(data.publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
  const sub=old||await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
  await request('put','/device',sub.toJSON())
 }
 return <><article><h2>New order alerts</h2><p>Private order details stay in your dashboard. Enable for 30 days on your own phone.</p>
  {data.publicKey&&'serviceWorker' in navigator&&'PushManager' in window?<button onClick={()=>run(()=>subscribe(true),'Alerts enabled on this device')}>Enable alerts</button>:<p>Push setup or browser support unavailable.</p>}
  {'serviceWorker' in navigator&&'PushManager' in window&&<button onClick={()=>run(()=>subscribe(false),'Alerts off')}>Turn off on this device</button>}
 </article><article><h2>WhatsApp</h2><p>{data.whatsapp?'Buyers can message START from their checkout number to receive order updates and one pickup reminder. STOP ends updates.':'Awaiting approved sender and utility template.'}</p>
  {data.attempts.map((a,i)=><p key={i}>{new Date(a.created).toLocaleString()} · {a.state}</p>)}
 </article></>
}
