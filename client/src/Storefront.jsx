import {useEffect,useRef,useState} from 'react'
import api from './src/services/api'
import PhoneField from './PhoneField'
import {visitId} from './siteTools.mjs'
import './storefront.css'
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
let checkoutLoader
function loadCheckout(){
 if(window.Razorpay)return Promise.resolve(window.Razorpay)
 if(!checkoutLoader)checkoutLoader=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://checkout.razorpay.com/v1/checkout.js'
  const timer=setTimeout(()=>{script.remove();reject(Error('Checkout could not load.'))},15000)
  script.onload=()=>{clearTimeout(timer);if(window.Razorpay)resolve(window.Razorpay);else{script.remove();reject(Error('Checkout could not initialize.'))}}
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Checkout could not load.'))}
  document.head.appendChild(script)
 }).catch(e=>{checkoutLoader=null;throw e})
 return checkoutLoader
}
function readReference(key){try{const r=sessionStorage.getItem(key);return /^[a-f0-9]{32}$/.test(r||'')?r:''}catch{return ''}}
function writeReference(key,value){try{if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key)}catch{/* Storage optional */}}
export default function Storefront({slug,name,visit}){
 const path='/presence/public/'+encodeURIComponent(slug), storageKey='growbhaya-store:'+slug
 const [products,setProducts]=useState(null),[cart,setCart]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[order,setOrder]=useState(null)
 const [testEnabled,setTestEnabled]=useState(false),[test,setTest]=useState(false)
 const [reference,setReference]=useState(()=>readReference(storageKey))
 const [pending,setPending]=useState(null),locked=useRef(false)
 useEffect(()=>{const c=new AbortController();api.get(path+'/products',{signal:c.signal}).then(r=>{if(!c.signal.aborted){setProducts(r.data.data);setTestEnabled(r.data.testCheckout===true)}}).catch(e=>{if(!c.signal.aborted){setProducts([]);if(e.response?.status!==404)setError('Store temporarily unavailable.')}});return()=>c.abort()},[path])
 const selected=(products||[]).filter(p=>cart[p._id]>0)
 const total=selected.reduce((n,p)=>n+p.priceMinor*cart[p._id],0)
 function change(id,delta){setCart(c=>({...c,[id]:Math.max(0,Math.min(100,(c[id]||0)+delta))}))}
 function begin(){if(locked.current)return false;locked.current=true;setBusy(true);setError('');return true}
 function end(){locked.current=false;setBusy(false)}
 function accept(data){setOrder(data);setCart({});setPending(null)}
 async function sendOrder(payload){
  if(!begin())return
  try{const r=await api.post(path+'/orders',payload);accept(r.data.data)}
  catch(e){if(e.response?.status===400||e.response?.data?.code==='STORE_STOCK'){writeReference(storageKey,'');setReference('');setPending(null)}setError(e.response?.data?.message||'Order confirmation unavailable. Retry this same order or check its status.')}
  finally{end()}
 }
 function checkout(e){
  e.preventDefault();if(reference||!selected.length||selected.length>20||locked.current)return
  const form=new FormData(e.currentTarget),id=visitId()
  const payload={reference:id,visit,name:form.get('name'),phone:String(form.get('phone')||'').replace(/[\s()-]/g,''),consent:form.has('consent'),testOrder:test,items:selected.map(p=>({productId:p._id,quantity:cart[p._id]}))}
  setPending(payload);writeReference(storageKey,id);setReference(id);void sendOrder(payload)
 }
 async function checkStatus(){
  if(!reference||!begin())return
  try{
   const {data}=await api.post(path+(order?.testOrder?'/payment/status':'/orders/status'),{reference})
   accept(data.data)
  }catch(e){setError(e.response?.data?.message||'Could not confirm status. Try again later.')}
  finally{end()}
 }
 async function pay(){
  if(!order?.testOrder||order.paymentStatus!=='unpaid'||!begin())return
  try{
   const Razorpay=await loadCheckout()
   const {data}=await api.post(path+'/payment/start',{reference})
   accept(data.data)
   const c=data.checkout
   if(!c){end();return}
   if(!c.keyId?.startsWith('rzp_test_')||c.amount!==order.totalMinor||c.currency!==order.currency||!c.gatewayOrderId)throw Error('Unexpected payment details.')
   const popup=new Razorpay({key:c.keyId,amount:c.amount,currency:c.currency,order_id:c.gatewayOrderId,name,description:'TEST payment · No real purchase',
    handler:async receipt=>{
     try{
      const r=await api.post(path+'/payment/verify',{reference,gatewayOrderId:receipt.razorpay_order_id,paymentId:receipt.razorpay_payment_id,signature:receipt.razorpay_signature})
      accept(r.data.data)
      if(r.data.data.paymentStatus!=='paid')setError('Payment not confirmed. Check status.')
     }catch(e){setError(e.response?.data?.message||'Payment confirmation unavailable. Check status before paying again.')}
     finally{end()}
    },modal:{ondismiss:()=>{end();setError('Checkout closed. Check payment status before retrying.')}}})
   popup.on('payment.failed',()=>{setError('Test payment failed. Close checkout and check status before retrying.')})
   popup.open()
  }catch(e){end();setError(e.response?.data?.message||e.message||'Checkout unavailable.')}
 }
 function next(){writeReference(storageKey,'');setReference('');setOrder(null);setPending(null);setError('')}
 if(!products&&!reference)return null
 if(!products?.length&&!error&&!reference)return null
 return <section className="storefront" aria-label="Shop" id="shop"><div className="store-heading"><div><h2>Shop {name}</h2><p>Explore our products and place an order directly with us.</p></div></div>
 {error&&<p className="store-notice" role="alert">{error}</p>}
 {reference?<div className="store-confirmation" role="status">
 <h3>{order?order.testOrder?'Test order':'Order received':'Check order confirmation'}</h3><p>Reference: {reference}</p>
 {order&&<><strong>{money(order.totalMinor)}</strong><p>{order.testOrder?'TEST ONLY · ':''}{order.paymentStatus==='paid'?'Payment verified':order.paymentStatus==='refunded'?'Refund verified':order.status==='cancelled'?'Order cancelled':'Payment pending'}</p>{order.testOrder?<p>No actual sale, inventory movement or real payment takes place in test mode.</p>:<p>The business will contact you to arrange fulfilment and payment.</p>}</>}
 <div className="store-actions"><button disabled={busy} onClick={checkStatus}>Check status</button>{!order&&pending&&<button disabled={busy} onClick={()=>sendOrder(pending)}>Retry same order</button>}
 {order?.testOrder&&order.paymentStatus==='unpaid'&&testEnabled&&<button className="store-primary" disabled={busy||['creating','review'].includes(order.paymentAttempt)} onClick={pay}>Open test checkout</button>}
 {order&&<button disabled={busy} onClick={next}>Continue shopping</button>}</div>
 {order?.testOrder&&['creating','review'].includes(order.paymentAttempt)&&<p>Payment setup requires merchant review. Keep this reference and contact the business.</p>}
 </div>:<fieldset disabled={busy}>
 <div className="store-grid">{(products||[]).map(p=><article key={p._id}>{p.hasPhoto&&<img className="store-photo" src={api.defaults.baseURL+path+'/products/'+encodeURIComponent(p._id)+'/photo'} alt={p.name} loading="lazy"/>}<small>{p.sku}</small><h3>{p.name}</h3><p>{p.description}</p><strong>{money(p.priceMinor)}</strong><button type="button" className="store-primary" disabled={!p.inStock||cart[p._id]>=100||(!cart[p._id]&&selected.length>=20)} onClick={()=>change(p._id,1)}>{p.inStock?(cart[p._id]?'Add another':'Add to cart'):'Out of stock'}</button></article>)}</div>
 {selected.length>0&&<form onSubmit={checkout}><h3>Your cart</h3>{selected.map(p=><div className="store-line" key={p._id}><span>{p.name}</span><button type="button" aria-label={'Remove one '+p.name} onClick={()=>change(p._id,-1)}>−</button><span>{cart[p._id]}</span><button type="button" aria-label={'Add one '+p.name} onClick={()=>change(p._id,1)}>+</button><strong>{money(p.priceMinor*cart[p._id])}</strong></div>)}<h3>Estimated total {money(total)}</h3>
 {testEnabled?<label><input type="checkbox" checked={test} onChange={e=>setTest(e.target.checked)}/> Simulate checkout in Razorpay TEST mode. No real payment or fulfilment.</label>:null}
 <p>{test?'Use test payment details only.':'The business will contact you for payment and fulfilment.'}</p><label>Name<input name="name" required maxLength={100} autoComplete="name"/></label><PhoneField label="Mobile number" name="phone" required/><label><input type="checkbox" name="consent" required/> Share my details with this business to process my order.</label><button className="store-primary" type="submit">{busy?'Submitting…':test?'Create test order':'Place order'}</button></form>}
 </fieldset>}</section>
}
