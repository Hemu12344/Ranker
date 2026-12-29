import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import api from './src/services/api'
import {Activity,BarChart3,Globe2,Users,ShoppingBag,Target,Package,MessageCircle,RefreshCw} from 'lucide-react'
import './businessPulse.css'
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export default function BusinessPulse({business,linkWebsite=true}){
 const [data,setData]=useState(null),[days,setDays]=useState(30),[refresh,retry]=useState(0)
 const id=business._id
 useEffect(()=>{
  const c=new AbortController()
  api.get('/growth/'+id+'/pulse',{params:{days},signal:c.signal}).then(r=>{if(!c.signal.aborted)setData(r.data.data)}).catch(()=>{if(!c.signal.aborted)setData(false)})
  return()=>c.abort()
 },[id,days,refresh])
 const fmt=n=>n??'Unavailable'
 const vis=data?.intelligence?.visibility
 const metrics=data?[
  [Globe2,'Website visits',fmt(data.traffic?.visits),linkWebsite?'presence':'growth'],
  [Users,'New leads',fmt(data.leads?.total),'leads'],
  [MessageCircle,'Website leads',fmt(data.leads?.website),'leads'],
  [Target,'Leads won',fmt(data.leads?.won),'leads'],
  [BarChart3,'AI mentions',vis?.answers?vis.mentions+' / '+vis.answers:'Not checked','geo'],
  [Activity,'Website issues',fmt(data.intelligence?.websiteIssues),'growth'],
  [Target,'Follow-ups due',fmt(data.intelligence?.dueLeads),'leads'],
  [Activity,'New campaigns',fmt(data.campaigns),'marketing'],
  ...(data.storeIncluded?[
   [ShoppingBag,'Real orders',fmt(data.orders?.total),linkWebsite?'presence':'growth'],
   [ShoppingBag,'Open orders',fmt(data.orders?.open),linkWebsite?'presence':'growth'],
   [ShoppingBag,'Verified paid value',data.orders?money(data.orders.paidMinor):'Unavailable',linkWebsite?'presence':'growth'],
   [Package,'Low-stock products',fmt(data.lowStock),linkWebsite?'presence':'growth'],
   [MessageCircle,'Booking requests awaiting confirmation',fmt(data.bookingRequests),linkWebsite?'presence':'growth']]:[])
 ]:[]
 return <section className="business-pulse surface-card"><div className="bp-head"><div><h2>Business at a glance</h2><p>{business.name} · last {days} days</p></div><div className="bp-controls"><select aria-label="Business performance period" value={days} onChange={e=>{setData(null);setDays(Number(e.target.value))}}><option value={7}>7 days</option><option value={30}>30 days</option></select><button type="button" aria-label="Refresh performance" onClick={()=>{setData(null);retry(v=>v+1)}}><RefreshCw size={16}/></button></div></div>
 {data?<div className="bp-grid">{metrics.map(([Icon,label,value,page])=><Link key={label} to={'/dashboard/'+page+'?business='+id}><Icon size={19}/><small>{label}</small><strong>{value}</strong></Link>)}</div>:<p role="status">{data===false?'Business performance unavailable. Refresh to retry.':'Loading business performance…'}</p>}
 {data&&<p className="bp-note">AI visibility and audit results use latest saved checks, not period totals. Visits are anonymous; payments exclude test orders. Paid value is not total business revenue. Order/lead records can describe the same customer.</p>}
 </section>
}
