import { scheduleEffect } from '../../scheduleEffect.js'
import { useSite } from '../../siteState'
import { useCallback,useEffect,useState,useRef } from 'react'
import { CreditCard, Check, RefreshCw, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { prepaidRefundNotice } from '../../legal/content'
import { useAuth } from '../context/authState'
import api from '../services/api'
import { Empty } from './Intelligence'
import { fmtDate, errorText } from './intelligenceData'
import '../css/Intelligence.css'
function receipt(o){
 const lines=['Growbhaya · payment record',o.mode==='test'?'TEST ONLY — no real payment':'Prepaid access', 'Plan: '+o.plan+' · '+(o.cycle||'monthly'),'Amount: '+money(o.amount),'Paid: '+fmtDate(o.paidAt),'Access through: '+fmtDate(o.accessEndsAt),'Payment: '+o.providerPaymentId,'Order: '+o.providerOrderId,'This record is not a tax invoice.']
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/plain;charset=utf-8'}))
 a.download='Growbhaya-payment-'+o.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const names={website_audit:'Website audit',evidence_gap:'Opportunity explorer',scan_compare:'Comparable scan lab',action_impact:'Action impact',local_prompts:'Local language studio',portfolio:'Agency portfolio'}
let checkoutPromise
const loadCheckout=()=>{
  if(window.Razorpay)return Promise.resolve(window.Razorpay)
  if(!checkoutPromise)checkoutPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://checkout.razorpay.com/v1/checkout.js'
    script.onload=()=>window.Razorpay?resolve(window.Razorpay):reject(Error('Checkout could not initialize.'))
    script.onerror=()=>reject(Error('Unable to load payment checkout.'))
    document.head.appendChild(script)
  }).catch(error=>{checkoutPromise=null;throw error})
  return checkoutPromise
}
const money=amount=>amount==null?'Custom':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount/100)
export default function Subscription(){
 const {user,refreshUser}=useAuth()
 const [cycle,setCycle]=useState('monthly')
 const [selection,select]=useState(null)
 const lock=useRef(false)
 const duration=cycle==='yearly'?365:30
 const price=plan=>plan.amount==null?null:plan.amount*(cycle==='yearly'?12:1)
 const owner=user?.workspaceRole==='owner'
 const [data,setData]=useState(null),[orders,setOrders]=useState([]),[events,setEvents]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const load=useCallback(async()=>{
   setLoading(true)
   try{
    const responses=await Promise.all([api.get('/subscriptions/current'),api.get('/subscriptions/usage'),...(owner?[api.get('/subscriptions/orders')]:[])])
    setData(responses[0].data.data);setEvents(responses[1].data.data.events||[]);setOrders(owner?responses[2].data.data:[])
   }catch(e){setError(errorText(e))}finally{setLoading(false)}
 },[owner])
 useEffect(() => scheduleEffect(()=>{load()}),[load])
 const tiers=['starter','growth','agency']
 const upgradeTo=id=>data.upgradesEnabled===true && data.subscriptionStatus==='active' && tiers.includes(data.plan) && tiers.indexOf(id)>tiers.indexOf(data.plan) && data.plans[id].amount>data.plans[data.plan].amount
 const [activated,setActivated]=useState(null)
 useEffect(()=>scheduleEffect(()=>{
   const latest=orders[0]
   if(!owner || latest?.status!=='paid' || latest.mode!==data?.billingMode || latest.plan!==data?.plan || data?.subscriptionStatus!=='active')return
   try{if(localStorage.getItem('billing-dismissed-'+latest.id))return}catch{ /* Private browsing may disable storage. */ }
   setActivated(latest)
 }),[orders,data,owner])
 const confirmAccess=async order=>{
   if(order?.status!=='paid'){setError('Payment needs review. Please contact support before paying again.');await load();return}
   setActivated(order)
   setNotice('Payment verified. Refreshing access…')
   await refreshUser()
   await load()
   setNotice('')
 }
 const cancel=async()=>{
   if(lock.current||!open)return
   lock.current=true
   setBusy(true);setError('');setNotice('')
   try{
     await api.post('/subscriptions/orders/'+open.id+'/cancel')
     setNotice('Unpaid checkout closed. Choose any available plan.')
   }catch(e){setError(errorText(e))}
   finally{await load();lock.current=false;setBusy(false)}
 }
 const checkout=async plan=>{
   if(lock.current)return
   lock.current=true
   select(null);setBusy(true);setError('');setNotice('')
   let finished=false
   const finish=async()=>{
     await load()
     lock.current=false
     setBusy(false)
   }
   try{
     const amount=price(data.plans[plan])
     const Razorpay=await loadCheckout()
     if(open?.status==='open' && (open.plan!==plan || open.cycle!==cycle || open.amount!==amount)){
       await api.post('/subscriptions/orders/'+open.id+'/cancel')
     }
     const r=await api.post('/subscriptions/orders',{plan,cycle,amount,fromPlan:data.plan,policy:'time-v1'})
     const o=r.data.data
     if(o.amount!==amount||o.plan!==plan||(o.cycle||'monthly')!==cycle||!o.keyId||!o.providerOrderId)throw Error('Refresh billing to review this order.')
     const popup=new Razorpay({
       key:o.keyId,amount:o.amount,currency:o.currency,order_id:o.providerOrderId,name:'Growbhaya',
       description:data.plans[plan].name+' · '+duration+' days prepaid',
       prefill:{name:user?.name,email:user?.email},retry:{enabled:false},
       theme:{color:'#7c3aed'},
       modal:{ondismiss:()=>{
         if(finished)return
         finished=true
         setNotice('Checkout closed. Retry or choose another plan. If money was debited, check payment status first.')
         void finish()
       }},
       handler:async receipt=>{
         if(finished)return
         finished=true
         try{await confirmAccess((await api.post('/subscriptions/verify',receipt)).data.data)}
         catch{setError('Payment confirmation is pending. Check payment status before paying again.')}
         finally{await finish()}
       },
     })
     popup.on('payment.failed',()=>{
       if(finished)return
       finished=true
       setError('Payment failed. Retry this checkout or choose another plan. If debited, check payment status first.')
       popup.close?.()
       void finish()
     })
     popup.open()
   }catch(e){setError(errorText(e));await finish()}
 }
 const reconcile=async id=>{
   setBusy(true);setError('')
   try{await confirmAccess((await api.post('/subscriptions/orders/'+id+'/reconcile')).data.data)}catch(e){setError(errorText(e))}finally{setBusy(false)}
 }
 const open=orders.find(o=>o.mode===data?.checkoutMode&&['creating','open','review'].includes(o.status))
 const {content}=useSite()
 const usage=data?.usage||{}
 return <div className="ri-page">
   <header className="ri-header"><div><p className="ri-kicker">Workspace billing</p><h1>Plans & usage</h1><p>Monthly or yearly prepaid access. No automatic renewal or stored payment details.</p></div><button className="secondary-button" disabled={loading||busy} onClick={load}><RefreshCw size={16}/>Refresh</button></header>
   {error&&<div className="error-banner" role="alert">{error}</div>}{notice&&<div className="success-banner" role="status">{notice}</div>}
   <section className="ri-panel" aria-label="Purchase policy"><p>{prepaidRefundNotice}</p><div className="ri-row"><Link to="/refund-policy">Refund Policy</Link><Link to="/terms">Terms of Service</Link></div></section>
   {!data?<Empty>{loading?'Loading subscription…':'Unable to load your subscription.'}</Empty>:<>
    {activated && orders.some(o=>o.id===activated.id&&o.status==='paid') && data.plan===activated.plan && data.subscriptionStatus==='active' && <section className="ri-panel" role="status" style={{border:'1px solid #16a34a',background:'linear-gradient(115deg,#16a34a20,#7c3aed12)'}}>
      <h2><Check size={20}/> {activated.mode==='test'?'Test payment · ':''}{data.plans[data.plan].name} active</h2>
      <p>{money(activated.amount)} paid · Access through {fmtDate(data.paidEndsAt)}</p>
      <p>{data.usage.scansRemaining} scans and {data.usage.responsesRemaining} AI responses remaining this month.</p>
      <p>Included tools · {(data.tools||[]).map(t=>names[t]||t).join(', ')||'Core intelligence and reports'}</p>
      <div className="ri-row"><Link className="primary-button" to="/dashboard/tools">Explore tools</Link><button className="secondary-button" onClick={()=>receipt(activated)}>Download record</button><button className="secondary-button" onClick={()=>{try{localStorage.setItem('billing-dismissed-'+activated.id,'1')}catch{ /* Private browsing may disable storage. */ }setActivated(null)}}>Dismiss</button></div>
    </section>}
    <section className="ri-panel"><div className="ri-panel-heading"><div><h2>{data.plans?.[data.plan]?.name||data.plan}</h2><p>{data.subscriptionStatus.replaceAll('_',' ')} · Access ends {fmtDate(data.plan==='trial'?data.trialEndsAt:data.paidEndsAt)}{data.billingMode==='test'?' · Test payment access':''}</p></div><Link className="secondary-button" to="/dashboard/tools">Growth tools</Link></div>
    <div className="ri-grid">{[['Scans',usage.scansUsed,data.limits.scans],['AI responses',usage.responsesUsed,data.limits.responses]].map(([label,used,max])=><div className="ri-stat" key={label}><span>{label} · {usage.period} UTC</span><strong>{used||0} / {max}</strong><div className="ri-progress"><span style={{width:Math.min(100,100*(used||0)/max)+'%'}}/></div></div>)}</div><p>Quota is shared by the workspace; reserved responses count towards usage. No data is deleted when access expires.</p></section>
    <section className="ri-panel"><h2>Free trial vs paid access</h2><p>{data.trialDays||30} days free · {data.plans.trial.scans} scans · {data.plans.trial.responses} responses · {data.plans.trial.searches} live searches per UTC month. Paid plans add more checks and the tools listed below. Search requires a configured provider.</p>{data.legacyLimits&&<p>Your existing usage allowance is protected; the cards below show new launch-plan allowances.</p>}{data.checkoutMode==='test'&&<strong>TEST CHECKOUT · Use test payment details only.</strong>}</section>
    {content.pauseCheckout&&<div className="announcement">New purchases are temporarily paused.</div>}{!data.checkoutEnabled&&<div className="ri-panel"><LockKeyhole size={18}/><h3>Checkout not configured</h3><p>These are proposed prices. A workspace owner can buy access after the operator enables and tests the payment gateway.</p></div>}
    <section className="ri-panel">
      <div className="ri-row" role="group" aria-label="Billing period">
        {['monthly','yearly'].map(term=><button key={term} type="button" aria-pressed={cycle===term} className={cycle===term?'primary-button':'secondary-button'} disabled={busy||loading} onClick={()=>{setCycle(term);select(null)}}>{term==='monthly'?'Monthly · 30 days':'Yearly · 365 days'}</button>)}
      </div>
      <p>Pay once for {duration} days. Usage limits reset each UTC month.</p>
      {open?.status==='open'&&<><p>Unfinished checkout · {data.plans[open.plan]?.name} · {open.cycle||'monthly'} · {money(open.amount)}</p>
        <div className="ri-row"><button className="secondary-button" disabled={busy||loading} onClick={()=>reconcile(open.id)}>Check payment status</button>
        <button className="secondary-button" disabled={busy||loading} onClick={cancel}>Cancel unpaid checkout</button></div></>}
      {open?.status==='review'&&<p role="alert">A payment arrived after checkout closed. Contact support with the payment ID before paying again.</p>}
      {open?.status==='creating'&&<p>Preparing checkout. If interrupted, try again after two minutes.</p>}
    </section>
    {selection&&<dialog ref={node=>{if(node&&!node.open)node.showModal()}} onCancel={()=>select(null)} className="ri-panel" style={{margin:'auto',width:'min(92vw,440px)',background:'var(--paper)',color:'var(--ink)',padding:24}} aria-label="Review purchase">
      <h2>{data.checkoutMode==='test'?'Test payment · ':''}{data.plans[selection].name}</h2>
      <p>{money(price(data.plans[selection]))} for {duration} days · No automatic renewal</p>
      {upgradeTo(selection)&&<p>Remaining access converts at the current plan price ratio at activation.</p>}
      {open?.status==='open'&&(open.plan!==selection||open.cycle!==cycle||open.amount!==price(data.plans[selection]))&&<p>Continuing closes your previous unpaid checkout after checking its payment status.</p>}
      <p>{prepaidRefundNotice}</p>
      <div className="ri-row"><button className="secondary-button" onClick={()=>select(null)}>Back</button><button className="primary-button" disabled={busy||loading||content.pauseCheckout} onClick={()=>checkout(selection)}>Continue to Razorpay</button></div>
    </dialog>}
    <div className="ri-grid">{['starter','growth','agency','enterprise'].map(id=>{
      const plan=data.plans[id],resume=open?.plan===id&&(open.cycle||'monthly')===cycle&&open.amount===price(plan),current=data.plan===id&&data.subscriptionStatus==='active',otherActive=!upgradeTo(id)&&data.plan!=='trial'&&data.subscriptionStatus==='active'&&data.plan!==id
      return <section className="ri-panel" key={id}><div className="ri-panel-heading"><h2>{plan.name}</h2>{current&&<span className="ri-pill good">Current</span>}</div><h2>{money(price(plan))}{plan.amount!=null&&<small className="ri-muted"> / {duration} days</small>}</h2><p>{plan.scans.toLocaleString()} scans · {plan.responses.toLocaleString()} response units · {plan.searches} live searches / UTC month</p><div className="ri-row"><Check size={15}/> Core intelligence and reports</div>{plan.tools.map(tool=><div className="ri-row" key={tool}><Check size={15}/>{names[tool]||tool}</div>)}{id==='enterprise'?<p>Contact your Growbhaya operator for custom activation.</p>:<button className="primary-button" disabled={content.pauseCheckout||busy||!owner||!data.checkoutEnabled||otherActive||loading||open?.status==='review'} onClick={()=>select(id)}><CreditCard size={15}/>{resume?'Retry checkout':upgradeTo(id)?'Upgrade to '+plan.name:current?'Renew '+duration+' days':'Choose '+plan.name}</button>}{otherActive&&<p>Change tier after expiry or contact support.</p>}</section>
    })}</div>
    {owner&&<section className="ri-panel"><h2>Payment records</h2><p>Confirmed payments only activate access; refresh or reconcile after a delayed capture.</p>{orders.length?<div className="ri-table-wrap"><table className="ri-table"><thead><tr><th>Plan</th><th>Amount</th><th>Status</th><th>Payment ID</th><th>Access ends</th><th>Action</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td>{o.plan} · {o.cycle||'monthly'} ({o.mode})</td><td>{money(o.amount)}</td><td>{o.status}</td><td>{o.providerPaymentId||'—'}</td><td>{fmtDate(o.accessEndsAt)}</td><td>{o.status==='paid'&&<button className="secondary-button" onClick={()=>receipt(o)}>Download record</button>}{o.status==='open'&&<button className="secondary-button" disabled={busy} onClick={()=>reconcile(o.id)}>Check status</button>}{o.status==='creating'&&'Contact support'}</td></tr>)}</tbody></table></div>:<Empty>No payment records yet.</Empty>}<p>Payment records are not tax invoices. Automatic renewals are not enabled.</p></section>}
    {!owner&&<p className="ri-muted">Only the workspace owner can initiate payments.</p>}
    <section className="ri-panel"><h2>Recent scan usage</h2>{events.length?<div className="ri-table-wrap"><table className="ri-table"><thead><tr><th>Business</th><th>Reserved responses</th><th>Status</th><th>Created</th></tr></thead><tbody>{events.map(e=><tr key={e._id}><td>{e.businessId?.name||'Business'}</td><td>{e.responseUnits}</td><td>{e.status}</td><td>{fmtDate(e.createdAt)}</td></tr>)}</tbody></table></div>:<Empty>No scan usage recorded.</Empty>}</section>
   </>}
 </div>
}
