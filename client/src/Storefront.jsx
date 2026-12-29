import {useEffect,useState} from 'react'
import api from './src/services/api'
import PhoneField from './PhoneField'
import './storefront.css'
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export default function Storefront({slug,name}){
 const path='/presence/public/'+encodeURIComponent(slug)
 const [products,setProducts]=useState(null),[cart,setCart]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[order,setOrder]=useState(null)
 useEffect(()=>{const c=new AbortController();api.get(path+'/products',{signal:c.signal}).then(r=>setProducts(r.data.data)).catch(e=>{if(!c.signal.aborted){setProducts([]);if(e.response?.status!==404)setError('Store temporarily unavailable.')}});return()=>c.abort()},[path])
 const selected=(products||[]).filter(p=>cart[p._id]>0)
 const total=selected.reduce((n,p)=>n+p.priceMinor*cart[p._id],0)
 function change(id,delta){setCart(c=>({...c,[id]:Math.max(0,Math.min(100,(c[id]||0)+delta))}))}
 async function checkout(e){
  e.preventDefault();if(busy||!selected.length||selected.length>20)return
  const form=new FormData(e.currentTarget)
  setBusy(true);setError('')
  try{const r=await api.post(path+'/orders',{name:form.get('name'),phone:String(form.get('phone')||'').replace(/[\s()-]/g,''),consent:form.has('consent'),items:selected.map(p=>({productId:p._id,quantity:cart[p._id]}))});setOrder(r.data.data);setCart({})}
  catch(e){setError(e.response?.data?.message||'Order confirmation unavailable. Contact the business before retrying to avoid duplicate orders.')}
  finally{setBusy(false)}
 }
 if(!products)return null
 if(!products.length&&!error&&!order)return null
 return <section className="storefront" aria-label="Shop"><h2>Shop {name}</h2>
 {error&&<p role="alert">{error}</p>}
 {order?<div role="status"><h3>Order received</h3><p>Reference: {order.reference}</p><p>{money(order.totalMinor)} · Payment pending. Contact the business for fulfilment and payment arrangements.</p><button onClick={()=>setOrder(null)}>Continue shopping</button></div>:<fieldset disabled={busy}>
 <div className="store-grid">{products.map(p=><article key={p._id}><small>{p.sku}</small><h3>{p.name}</h3><p>{p.description}</p><strong>{money(p.priceMinor)}</strong><button type="button" disabled={!p.inStock||cart[p._id]>=100||(!cart[p._id]&&selected.length>=20)} onClick={()=>change(p._id,1)}>{p.inStock?'Add to cart':'Out of stock'}</button></article>)}</div>
 {selected.length>0&&<form onSubmit={checkout}><h3>Your cart</h3>{selected.map(p=><div className="store-line" key={p._id}><span>{p.name}</span><button type="button" aria-label={'Remove one '+p.name} onClick={()=>change(p._id,-1)}>−</button><span>{cart[p._id]}</span><button type="button" aria-label={'Add one '+p.name} onClick={()=>change(p._id,1)}>+</button><strong>{money(p.priceMinor*cart[p._id])}</strong></div>)}<h3>Estimated total {money(total)}</h3><p>Payment is not collected online. The business will contact you to arrange fulfilment.</p><label>Name<input name="name" required maxLength={100} autoComplete="name"/></label><PhoneField label="Mobile number" name="phone" required/><label><input type="checkbox" name="consent" required/> Share my details with this business to process my order.</label><button type="submit">{busy?'Submitting…':'Place unpaid order'}</button></form>}
 </fieldset>}</section>
}
