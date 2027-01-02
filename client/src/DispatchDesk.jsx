import {useRef,useState} from 'react'
import {AlertCircle,ArrowUpRight,PackageCheck,HandCoins,ShoppingBag,Truck,Undo2,CheckCircle2} from 'lucide-react'
import {nextAction,workGroup,deliveryEligible} from './dispatch.mjs'
import api from './src/services/api'
import './dispatch.css'
const labels=[
 ['attention',AlertCircle,'Check first','पहले जाँचें','Pehle check'],
 ['accept',ShoppingBag,'New orders','नए ऑर्डर','Naye order'],
 ['pack',PackageCheck,'Pack','पैक करें','Pack karein'],
 ['handoff',Truck,'Handover','सुपुर्दगी','Delivery'],
 ['returns',Undo2,'Returns','वापसी','Returns'],
 ['settle',HandCoins,'Cash due','बाकी हिसाब','Hisaab']
]
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export function DispatchDesk({orders,dupes,group,choose}){
 const [lang,language]=useState('en')
 const pick=lang==='hi'?3:lang==='mix'?4:2
 const work=orders.filter(o=>!['done','test'].includes(nextAction(o)[0]))
 const due=work.filter(o=>o.remittance==='pending').reduce((a,o)=>a+o.totalMinor,0)
 return <section className="dispatch-desk" lang={lang==='hi'?'hi':'en'}>
  <header><div><small>{['','', 'OPEN · LOADED ORDERS','खुले हुए ऑर्डर','Khule orders'][pick]}</small>
    <strong>{work.length} {['','','to handle','बाकी','baaki'][pick]}</strong></div>
    <select aria-label="Order summary language" value={lang} onChange={e=>language(e.target.value)}>
     <option value="en">English</option><option value="hi">हिन्दी</option><option value="mix">Hinglish</option>
    </select>
  </header>
  <div>{labels.map(row=>{
   const [id,Icon]=row
   return <button type="button" key={id} aria-pressed={group===id} onClick={()=>choose(group===id?'':id)}>
    <Icon size={20}/><b>{work.filter(o=>workGroup(o,dupes)===id).length}</b><span>{row[pick]}</span>
   </button>
  })}</div>
  <footer><span>{due>0?['','','Pending COD · gross ','बाकी COD · कुल ','Pending COD · total '][pick]+money(due):
    ['','','Tap a group to filter','छाँटने के लिए चुनें','Filter ke liye chunein'][pick]}</span>
   <button type="button" onClick={()=>choose('')}>{['','','Show all','सभी देखें','Sab dekhein'][pick]}</button></footer>
 </section>
}
export function OrderGuide({order,possibleDuplicate}){
 const [group,task]=nextAction(order)
 return <div className="dispatch-guide" data-state={possibleDuplicate?'attention':group}>
   {group==='done'?<CheckCircle2 size={18}/>:<ArrowUpRight size={18}/>}<b>{task}</b>
   {possibleDuplicate&&<small>Similar order in 15 minutes. Confirm with the buyer before sending two parcels.</small>}
 </div>
}
const actions={release:'Verify carrier cancellation',create:'Create Shiprocket order',assign:'Assign AWB · charges wallet',pickup:'Request real pickup',manifest:'Generate manifest',label:'Get shipping label'}
export function ParcelPanel({order:o,path,reload,enabled}){
 const [busy,setBusy]=useState(false),[note,notify]=useState(''),[file,documentLink]=useState(null)
 const lock=useRef(false)
 const job=o.parcel
 const stopped=!!(job?.lock||job?.review)
 if(!enabled||o.parcelCancellation||(!job&&(!deliveryEligible(o)||o.shipment))||o.deliveryProgress!=='preparing'||o.status!=='confirmed')return null
 const step=job?.step
 const action=step?{created:'assign',assigned:'pickup',pickup:'manifest'}[step]:'create'
 async function send(kind,extra={}){
  if(lock.current||(stopped&&kind!=='release')||!confirm(actions[kind]+'?\n'+o.reference+' · '+money(o.totalMinor)+'\n'+
   ({release:'Read carrier status. Release for manual handling only if cancelled. Verify any charges separately.',create:'Share buyer details, delivery address and order items with Shiprocket. Confirm the buyer has agreed.',
    assign:'This books a real shipment and charges the merchant wallet. Verify the courier ID and price in Shiprocket before proceeding.',
    pickup:'This schedules an actual courier visit. This action cannot be undone here.'}[kind]||'This document contains private shipping details.')))return
  lock.current=true;setBusy(true);notify('');documentLink(null)
  try{
   const {data}=await api.post(path+'/orders/'+o._id+'/parcel',{action:kind,...extra,approved:true,
    amountMinor:o.totalMinor,revision:o.updatedAt},{timeout:25000})
   if(data.document)documentLink({url:data.document,label:kind})
   notify('Saved · Review the next step before dispatch.')
  }catch{notify('Verify in Shiprocket before continuing. No automatic retry.')}
  finally{setBusy(false);lock.current=false;reload()}
 }
 function submit(event){
  event.preventDefault()
  const fields=Object.fromEntries(new FormData(event.currentTarget))
  for(const key of ['courierId','weight','length','breadth','height'])if(fields[key])fields[key]=Number(fields[key])
  if(action==='assign')fields.acceptCharge=true
  send(action,fields)
 }
 return <details className="parcel-panel"><summary>Shiprocket · {stopped?'Check dashboard':step||'Book delivery'}</summary>
  <p>GB-{o._id} · {o.cash?'COD':'Prepaid'} {money(o.totalMinor)}</p>
  {job?.remoteId&&<p>Order {job.remoteId} · Shipment {job.shipmentId}</p>}
  {stopped||!deliveryEligible(o)?<p>Hold dispatch. Check the carrier and payment records before continuing.</p>:<>
   {action&&<form onSubmit={submit}>
    {action==='create'&&<>
     <p>India · Same billing and delivery address. Review customer details before sharing.</p>
     <label>Buyer email<input name="email" type="email" required maxLength="150"/></label>
     <label>City<input name="city" required maxLength="30"/></label>
     <label>State<input name="state" required maxLength="30"/></label>
     {['length','breadth','height','weight'].map(k=><label key={k}>{k} ({k==='weight'?'kg':'cm'})<input type="number" name={k} min={k==='weight'?.01:.5} step=".01" required max={k==='weight'?50:200}/></label>)}
    </>}
    {action==='assign'&&<><label>Courier ID from Shiprocket<input name="courierId" required type="number" min="1" step="1"/></label>
     <label><input type="checkbox" required/> I checked the current rate and approve the wallet charge.</label></>}
    <button disabled={busy}>{actions[action]}</button>
   </form>}
   {o.shipment?.awb&&<button type="button" disabled={busy} onClick={()=>send('label')}>{actions.label}</button>}
  </>}
  {job&&<details><summary>Already cancelled in Shiprocket?</summary>
   <p>Cancel there first. Check wallet charges separately. After a timeout wait 90 seconds. Verification allows manual handling only.</p>
   <form onSubmit={event=>{event.preventDefault();send('release',{remoteId:Number(new FormData(event.currentTarget).get('remoteId'))})}}>
    <label>Shiprocket order ID<input required name="remoteId" type="number" min="1" defaultValue={job.remoteId} readOnly={!!job.remoteId}/></label>
    <button disabled={busy}>{actions.release}</button>
   </form>
  </details>}
  {note&&<p role="status">{note}</p>}
  {file&&<a href={file.url} target="_blank" rel="noopener noreferrer">Open {file.label} PDF ↗</a>}
 </details>
}
