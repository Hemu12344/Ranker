import {useEffect,useState} from 'react'
import api from './src/services/api'
import {prepareImage,maps} from './siteTools.mjs'
import './siteExtras.css'
import './siteAnalytics.css'

const layouts={Classic:'Local business',Restaurant:'Food & dining',Studio:'Creative portfolio',Consultancy:'Professional services'}
export function Layouts({p,edit}){
 return <div className="wb-layouts">{Object.entries(layouts).map(([name,about])=>
  <button key={name} type="button" aria-pressed={(p.layout||'Classic')===name} onClick={()=>edit({layout:name})}>
   <i data-view={name} aria-hidden="true"/><b>{name}</b><small>{about}</small>
  </button>)}</div>
}

export function SiteExtras({p,edit,lock}){
 const photos=p.photos||[],reviews=p.reviews||[]
 const [info,message]=useState('')
 async function upload(e,logo){
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  lock(true);message('Preparing photo…')
  try{
   const src=await prepareImage(file,logo)
   edit(logo?{logo:src}:{photos:[...photos,{src,alt:''}]})
   message('')
  }catch(err){message(err.name==='Error'?err.message:'Could not read this image. Choose another file.')}
  finally{lock(false)}
 }
 function review(i,values){edit({reviews:reviews.map((x,n)=>i===n?{...x,...values}:x)})}
 return <>
  <details className="wb-fold" open><summary>Logo & photos · {photos.length}/5</summary>
   <p>JPG, PNG or WebP up to 6 MB each. The first photo is the cover. Transparent areas become white.</p>
   <label>Business logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e,true)}/></label>
   {p.logo&&<button onClick={()=>edit({logo:''})}>Remove logo</button>}
   {photos.length<5&&<label>Add a photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e,false)}/></label>}
   <p role="status">{info}</p>
   {photos.map((photo,i)=><div key={i} className="wb-entry">
    <img alt="" src={photo.src}/>
    <label>Describe photo {i+1}<input maxLength={90} value={photo.alt} onChange={e=>edit({photos:photos.map((x,n)=>n===i?{...x,alt:e.target.value}:x)})}/></label>
    <div className="pb-row">{i>0&&<button onClick={()=>edit({photos:[photo,...photos.filter((_,n)=>n!==i)]})}>Make cover</button>}
     <button onClick={()=>edit({photos:photos.filter((_,n)=>n!==i)})}>Remove</button></div>
   </div>)}
  </details>
  <details className="wb-fold"><summary>Customer testimonials · {reviews.length}/3</summary>
   <p>Only publish genuine quotes with permission. Visitors will see these as business-provided testimonials.</p>
   {reviews.map((r,i)=><div className="wb-entry" key={i}>
    <label>Display name<input maxLength={60} value={r.author} onChange={e=>review(i,{author:e.target.value})}/></label>
    <label>Customer quote<textarea maxLength={300} value={r.quote} onChange={e=>review(i,{quote:e.target.value})}/></label>
    <button onClick={()=>edit({reviews:reviews.filter((_,n)=>n!==i)})}>Remove quote</button>
   </div>)}
   {reviews.length<3&&<button onClick={()=>edit({reviews:[...reviews,{author:'',quote:''}]})}>Add testimonial</button>}
  </details>
  <label>Google Maps search · optional<input maxLength={200} placeholder="Public address or landmark" value={p.map||''} onChange={e=>edit({map:e.target.value})}/></label>
  {p.map?.trim()&&<a target="_blank" rel="noreferrer" href={maps(p.map)}>Check map result ↗</a>}
 </>
}
export function Prices({p,edit}){
 if(!p.catalogue.length)return null
 return <details className="wb-fold"><summary>Prices & units · optional</summary>
  <p>Include currency and unit. Renaming an item clears its price.</p>
  {p.catalogue.slice(0,20).map((name,i)=><label key={i}>{name}
   <input placeholder="e.g. ₹450 per person" maxLength={40} value={p.prices?.[i]||''}
    onChange={e=>edit({prices:p.catalogue.map((_,n)=>i===n?e.target.value:p.prices?.[n]||'')})}/>
  </label>)}</details>
}

export function SocialProof({p}){
 return <>
  {p.photos?.length>1&&<section className="wb-gallery">{p.photos.slice(1).map((photo,i)=>
   <figure key={i}><img src={photo.src} alt={photo.alt||p.name+' photo '+(i+2)}/>{photo.alt&&<figcaption>{photo.alt}</figcaption>}</figure>)}</section>}
  {!!p.reviews?.length&&<section className="wb-reviews"><h2>Customer stories</h2>
   {p.reviews.map((x,i)=><blockquote key={i}>“{x.quote}”<footer>— {x.author}</footer></blockquote>)}
   <small>Testimonials supplied by {p.name}</small></section>}
 </>
}

export function SiteStats({path}){
 const [days,range]=useState(7),[stats,set]=useState(null),[version,retry]=useState(0)
 useEffect(()=>{
  let live=true
  api.get(path+'/stats',{params:{days,detail:'1'}}).then(r=>{
   if(live)set(Number.isInteger(r.data.visits)?r.data:false)
  }).catch(()=>{if(live)set(false)})
  return ()=>{live=false}
 },[days,path,version])
 const rate=stats?.visits?(100*stats.converted/stats.visits).toFixed(1)+'%':'—'
 const max=Math.max(1,...(stats?.daily||[]).map(d=>d.visits))
 return <section className="gh-panel">
  <div className="gh-between"><h2>Website performance</h2><div className="pb-row">
   <select aria-label="Analytics period" value={days} onChange={e=>{set(null);range(+e.target.value)}}><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
   <button onClick={()=>{set(null);retry(v=>v+1)}}>Refresh</button></div></div>
  {stats?<><div className="wb-stats">{[['Visits',stats.visits],['Visits with enquiries',stats.converted],['Enquiry conversion',rate],['Visits with orders',stats.ordered??0]].map(([name,num])=>
   <div key={name}><strong>{num}</strong>{name}</div>)}</div>
   <div className="site-analytics-grid"><section><h3>Traffic sources</h3>{stats.sources?.length?stats.sources.map(s=><div className="site-analytics-row" key={s._id}><span>{s._id}</span><meter min={0} max={Math.max(1,stats.visits)} value={s.visits}/><strong>{s.visits}</strong></div>):<p>No visits yet.</p>}</section>
    <section><h3>Pages visited</h3>{stats.sections?.length?stats.sections.map(s=><div className="site-analytics-row" key={s._id}><span>{s._id}</span><meter min={0} max={Math.max(1,stats.visits)} value={s.visits}/><strong>{s.visits}</strong></div>):<p>No page activity yet.</p>}</section>
    <section><h3>Daily visits (UTC)</h3>{stats.daily?.length?stats.daily.map(s=><div className="site-analytics-row" key={s._id}><span>{s._id}</span><meter min={0} max={max} value={s.visits}/><strong>{s.visits}</strong></div>):<p>No daily activity yet.</p>}</section></div></>:<p>{stats===null?'Loading visits…':'Statistics unavailable. Try refreshing.'}</p>}
  <p>Anonymous visits, not unique people. Reloads count as new visits; each page and conversion counts once per visit. Traffic sources are approximate. Test orders are excluded.</p>
 </section>
}
