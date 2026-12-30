import ShopperAccount from './ShopperAccount'
import {useEffect,useRef,useState} from 'react'
import api from './src/services/api'
import PhoneField from './PhoneField'
import {Link} from 'react-router-dom'
import {filterStoreProducts,productCategories,productCategory,cleanCart,orderProgress,groupStoreProducts,productDisplayName} from './experienceTools.mjs'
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
function readWishlist(slug){try{const raw=JSON.parse(localStorage.getItem('growbhaya-wishlist:'+slug)||'[]');return Array.isArray(raw)?[...new Set(raw.filter(id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id)))].slice(0,200):[]}catch{return []}}
export default function Storefront(props){
 return <StoreSession key={props.slug} {...props}/>
}
function StoreSession({slug,name,visit,section='shop'}){
 const buyerKey='growbhaya-buyer:'+slug
 const [buyer,setBuyer]=useState(()=>{try{return sessionStorage.getItem(buyerKey)||''}catch{return ''}})
 const [address,setAddress]=useState('')
 function changeBuyer(token){
  setBuyer(token)
  setCoupon("");setQuote(null)
  try{if(token)sessionStorage.setItem(buyerKey,token);else sessionStorage.removeItem(buyerKey)}catch{/* memory only */}
 }
 useEffect(()=>{
  if(!buyer)return
  const controller=new AbortController()
  api.get('/presence/public/'+encodeURIComponent(slug)+'/buyer',{headers:{'X-Store-Session':buyer},signal:controller.signal}).then(({data})=>{
   if(!controller.signal.aborted)setAddress(current=>current||data.address||'')
  }).catch(()=>{})
  return ()=>controller.abort()
 },[buyer,slug])
 const path='/presence/public/'+encodeURIComponent(slug), storageKey='growbhaya-store:'+slug
 const cartKey='growbhaya-cart:'+slug
 const [saved,setSaved]=useState(()=>({slug,ids:readWishlist(slug)})),[savedFilter,setSavedFilter]=useState('')
 if(saved.slug!==slug)setSaved({slug,ids:readWishlist(slug)})
 const savedIds=saved.slug===slug?saved.ids:[]
 const savedOnly=savedFilter===slug
 function setSavedOnly(update){setSavedFilter(previous=>update(previous===slug)?slug:'')}
 function toggleSaved(id){const ids=savedIds.includes(id)?savedIds.filter(x=>x!==id):[...savedIds,id].slice(-200);setSaved({slug,ids});try{localStorage.setItem('growbhaya-wishlist:'+slug,JSON.stringify(ids))}catch{/* optional storage */}}
 const shopUrl='/p/'+encodeURIComponent(slug)+'/shop',cartUrl='/p/'+encodeURIComponent(slug)+'/cart',trackUrl='/p/'+encodeURIComponent(slug)+'/track'
 const [products,setProducts]=useState(null),[cart,setCart]=useState(()=>{try{return cleanCart(JSON.parse(localStorage.getItem(cartKey)||'{}'))}catch{return {}}}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[order,setOrder]=useState(null)
 const [testEnabled,setTestEnabled]=useState(false),[test,setTest]=useState(false),[mode,setMode]=useState('manual'),[onlineCheckout,setOnlineCheckout]=useState(false)
 const [returnWindowDays,setReturnWindowDays]=useState(0)
 const [coupon,setCoupon]=useState(''),[pin,setPin]=useState(''),[deliveryPricing,setDeliveryPricing]=useState(false),[quote,setQuote]=useState(null)
 const [variantChoices,setVariantChoices]=useState({})
 const [query,setQuery]=useState(''),[sort,setSort]=useState('featured'),[category,setCategory]=useState(''),[fulfillmentMethod,setFulfillmentMethod]=useState('arrange')
 useEffect(()=>{try{localStorage.setItem(cartKey,JSON.stringify(cleanCart(cart)))}catch{/* optional storage */}},[cart,cartKey])
 const [reference,setReference]=useState(()=>readReference(storageKey))
 const [pending,setPending]=useState(null),locked=useRef(false)
 useEffect(()=>{const c=new AbortController();api.get(path+'/products',{signal:c.signal}).then(r=>{if(!c.signal.aborted){setProducts(r.data.data);setTestEnabled(r.data.testCheckout===true);setMode(r.data.storeMode||'manual');setOnlineCheckout(r.data.onlineCheckout===true);setDeliveryPricing(r.data.deliveryPricing===true);setReturnWindowDays(Number(r.data.returnWindowDays)||0)}}).catch(e=>{if(!c.signal.aborted){setProducts([]);if(e.response?.status!==404)setError('Store temporarily unavailable.')}});return()=>c.abort()},[path])
 const selected=(products||[]).filter(p=>cart[p._id]>0)
 const shown=filterStoreProducts(savedOnly?(products||[]).filter(p=>savedIds.includes(p._id)):products,query,sort,category)
 const groups=groupStoreProducts(shown)
 const unavailable=selected.some(p=>!p.inStock)
 const count=selected.reduce((n,p)=>n+cart[p._id],0)
 const total=selected.reduce((n,p)=>n+p.priceMinor*cart[p._id],0)
 const quoteInput={items:selected.map(p=>({productId:p._id,quantity:cart[p._id]})),fulfillmentMethod,...(coupon.trim()?{couponCode:coupon.trim().toUpperCase()}:{}),...(fulfillmentMethod==='delivery'&&pin.trim()?{deliveryPin:pin.trim()}:{})}
 const quoteKey=JSON.stringify([quoteInput,buyer])
 const currentQuote=quote?.key===quoteKey?quote.data:null
 const needsQuote=Boolean(coupon.trim()||deliveryPricing&&fulfillmentMethod==='delivery')
 async function reviewTotal(){
  if(!begin())return
  try{const r=await api.post(path+'/quote',quoteInput,buyer?{headers:{'X-Store-Session':buyer}}:{});setQuote({key:quoteKey,data:r.data.data})}
  catch(e){setQuote(null);setError(e.response?.data?.message||'Unable to calculate your total.')}
  finally{end()}
 }
 function reorder(items){
  if(!products||busy||reference)return 'Wait for the shop to finish loading.'
  const next={...cart}
  for(const item of items){
   const product=products.find(p=>p._id===item.productId)
   if(!product?.inStock)return item.name+' unavailable. Cart unchanged.'
   const quantity=(next[item.productId]||0)+item.quantity
   if(quantity>100)return 'Limit of 100 per product. Cart unchanged.'
   next[item.productId]=quantity
  }
  if(Object.keys(next).length>20)return 'Limit of 20 products. Cart unchanged.'
  setCart(next)
  return 'Added to cart. Review current prices and quantities before ordering.'
 }
 function change(id,delta){setCart(c=>{const next=Object.fromEntries(Object.entries(c).filter(([key])=>products?.some(p=>p._id===key)));const quantity=Math.max(0,Math.min(100,(c[id]||0)+delta));if(quantity)next[id]=quantity;else delete next[id];return next})}
 function begin(){if(locked.current)return false;locked.current=true;setBusy(true);setError('');return true}
 function end(){locked.current=false;setBusy(false)}
 function accept(data){setOrder(data);setCart({});setPending(null)}
 async function sendOrder(payload){
  if(!begin())return
  try{const r=await api.post(path+'/orders',payload,buyer?{headers:{'X-Store-Session':buyer}}:{});accept(r.data.data)}
  catch(e){if(e.response?.status===400||e.response?.data?.code==='STORE_STOCK'){setQuote(null);writeReference(storageKey,'');setReference('');setPending(null)}setError(e.response?.data?.message||'Order confirmation unavailable. Retry this same order or check its status.')}
  finally{end()}
 }
 function checkout(e){
  e.preventDefault();if(reference||!selected.length||unavailable||selected.length>20||locked.current||needsQuote&&!currentQuote||(!test&&mode==='online'&&!onlineCheckout))return
  const form=new FormData(e.currentTarget),id=visitId()
  const payload={reference:id,visit,name:form.get('name'),phone:String(form.get('phone')||'').replace(/[\s()-]/g,''),consent:form.has('consent'),testOrder:test,onlinePayment:!test&&mode==='online',...(fulfillmentMethod!=='arrange'?{fulfillmentMethod,deliveryAddress:fulfillmentMethod==='delivery'?String(form.get('deliveryAddress')||'').trim():''}:{}),...quoteInput,expectedTotalMinor:currentQuote?.totalMinor??total}
  setPending(payload);writeReference(storageKey,id);setReference(id);void sendOrder(payload)
 }
 async function checkStatus(){
  if(!reference||!begin())return
  try{
   const {data}=await api.post(path+'/orders/status',{reference})
   accept(data.data)
   if(data.data.paymentMode==='live'||data.data.testOrder){const r=await api.post(path+'/payment/status',{reference});accept(r.data.data)}
  }catch(e){setError(e.response?.data?.message||'Could not confirm status. Try again later.')}
  finally{end()}
 }
 async function pay(){
  if(!order||(!order.testOrder&&order.paymentMode!=='live')||order.paymentStatus!=='unpaid'||order.status==='cancelled'||!begin())return
  try{
   const Razorpay=await loadCheckout()
   const {data}=await api.post(path+'/payment/start',{reference})
   accept(data.data)
   const c=data.checkout
   if(!c){end();return}
   if(!c.keyId?.startsWith(order.testOrder?'rzp_test_':'rzp_live_')||c.amount!==order.totalMinor||c.currency!==order.currency||!c.gatewayOrderId)throw Error('Unexpected payment details.')
   const popup=new Razorpay({key:c.keyId,amount:c.amount,currency:c.currency,order_id:c.gatewayOrderId,name,description:order.testOrder?'TEST payment · No real purchase':'Order '+reference,
    handler:async receipt=>{
     try{
      const r=await api.post(path+'/payment/verify',{reference,gatewayOrderId:receipt.razorpay_order_id,paymentId:receipt.razorpay_payment_id,signature:receipt.razorpay_signature})
      accept(r.data.data)
      if(r.data.data.paymentStatus!=='paid')setError('Payment not confirmed. Check status.')
     }catch(e){setError(e.response?.data?.message||'Payment confirmation unavailable. Check status before paying again.')}
     finally{end()}
    },modal:{ondismiss:()=>{end();setError('Checkout closed. Check payment status before retrying.')}}})
   popup.on('payment.failed',()=>{setError('Payment failed. Close checkout and check status before retrying.')})
   popup.open()
  }catch(e){end();setError(e.response?.data?.message||e.message||'Checkout unavailable.')}
 }
 function next(){writeReference(storageKey,'');setReference('');setOrder(null);setPending(null);setError('')}
 if(!products&&!reference)return <p role="status">Loading shop…</p>
 if(!products?.length&&!error&&!reference&&section!=='cart')return <p>No products are currently available. Contact the business for details.</p>
 return <section className="storefront" aria-label="Shop" id="shop"><div className="store-heading"><div><h2>{section==='cart'?'Your shopping cart':'Shop '+name}</h2><p>{section==='cart'?'Review your items and choose how you receive your order.':'Explore our products and place an order directly with us.'}</p></div><div className="store-actions"><Link className="store-link" to={shopUrl}>Shop</Link><Link className="store-link" to={cartUrl}>Cart ({count})</Link><Link className="store-link" to={trackUrl}>Track order</Link></div></div>
 {!reference&&<ShopperAccount onReorder={reorder} onReward={code=>{
  if(section!=='cart')return 'Open Cart, then choose this reward in My account.'
  setCoupon(code);setQuote(null)
  return 'Code added. Check your total in the cart before ordering.'
 }} path={path} token={buyer} onSession={changeBuyer} onAddress={setAddress}/>}
 {error&&<p className="store-notice" role="alert">{error}</p>}
 {reference?<div className="store-confirmation" role="status">
 <h3>{order?order.testOrder?'Test order':'Order received':'Check order confirmation'}</h3><p>Reference: <strong className="store-reference">{reference}</strong></p><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(reference);setError('Order reference copied.')}catch{setError('Copy your reference from the text above.')}}}>Copy reference</button><p>Keep this reference to track your order later with your original mobile number.</p>
 {order&&<><strong>{money(order.totalMinor)}</strong>{order.discountMinor>0&&<p>Discount: −{money(order.discountMinor)}</p>}{order.shippingMinor>0&&<p>Delivery: {money(order.shippingMinor)}</p>}<ol className="store-timeline">{orderProgress(order).map(step=><li key={step}>{step}</li>)}</ol><p>{order.testOrder?'TEST ONLY · ':''}{order.paymentStatus==='paid'?(order.refundedMinor>0?'Partially refunded':'Payment verified'):order.paymentStatus==='refunded'?'Refund verified':order.status==='cancelled'?'Order cancelled':'Payment pending'}</p>{order.testOrder?<p>No actual sale, inventory movement or real payment takes place in test mode.</p>:<p>{order.paymentMode==='live'?'Save this reference. The business will arrange fulfilment after payment is verified.':'The business will contact you to arrange fulfilment and payment.'}</p>}</>}
 <div className="store-actions"><button disabled={busy} onClick={checkStatus}>Check status</button>{!order&&pending&&<button disabled={busy} onClick={()=>sendOrder(pending)}>Retry same order</button>}
 {order&&(order.testOrder?testEnabled:order.paymentMode==='live'&&onlineCheckout)&&order.paymentStatus==='unpaid'&&order.status!=='cancelled'&&<button className="store-primary" disabled={busy||['creating','review'].includes(order.paymentAttempt)} onClick={pay}>{order.testOrder?'Open test checkout':'Pay securely with Razorpay'}</button>}
 {order&&(order.paymentMode!=='live'||order.paymentStatus!=='unpaid'||order.status==='cancelled')&&<button disabled={busy} onClick={next}>Continue shopping</button>}</div>
 {order&&(order.testOrder||order.paymentMode==='live')&&['creating','review'].includes(order.paymentAttempt)&&<p>Payment setup requires merchant review. Keep this reference and contact the business.</p>}
 </div>:<fieldset disabled={busy}>
 {section!=='cart'&&<><button type="button" aria-pressed={savedOnly} onClick={()=>{setSavedOnly(v=>!v);setQuery('');setCategory('')}}>{savedOnly?'Show all products':'Saved products ('+savedIds.length+')'}</button><p>Saved products stay on this browser.</p>{savedOnly&&<button type="button" disabled={!savedIds.length||!products?.some(p=>savedIds.includes(p._id)&&p.inStock&&!cart[p._id])||selected.length>=20} onClick={()=>setCart(previous=>{const next={...previous};let slots=20-(products||[]).filter(p=>next[p._id]>0).length;for(const p of products||[]){if(slots<=0)break;if(savedIds.includes(p._id)&&p.inStock&&!next[p._id]){next[p._id]=1;slots--}}return next})}>Add available saved items to cart</button>}<div className="store-categories" aria-label="Product categories">{['',...productCategories(products)].map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)}>{c||'All products'}</button>)}</div><div className="store-filters"><label>Find a product<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products…"/></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name A–Z</option></select></label></div><p role="status">{groups.length} {groups.length===1?'product':'products'}{query?' found':''}</p><div className="store-grid">{groups.map(group=>{const p=group.options.find(option=>option._id===variantChoices[group.key])||group.options.find(option=>option.inStock)||group.options[0];return <article key={group.key}>{p.hasPhoto&&<img className="store-photo" src={api.defaults.baseURL+path+'/products/'+encodeURIComponent(p._id)+'/photo'} alt={p.name} loading="lazy"/>}<small>{productCategory(p)} · {p.sku}</small><h3>{group.name}</h3>{p.variantLabel&&<label>Choose option<select aria-label={'Variant for '+group.name} value={p._id} onChange={e=>setVariantChoices(previous=>({...previous,[group.key]:e.target.value}))}>{group.options.map(option=><option key={option._id} value={option._id}>{option.variantLabel} · {money(option.priceMinor)}{option.inStock?'':' · Out of stock'}</option>)}</select></label>}<p>{p.description}</p><strong>{money(p.priceMinor)}</strong><button type="button" aria-pressed={savedIds.includes(p._id)} onClick={()=>toggleSaved(p._id)}>{savedIds.includes(p._id)?'Remove from saved':'Save for later'}</button><button type="button" className="store-primary" disabled={!p.inStock||cart[p._id]>=100||(!cart[p._id]&&selected.length>=20)} onClick={()=>change(p._id,1)}>{p.inStock?(cart[p._id]?'Add another':'Add to cart'):'Out of stock'}</button></article>})}</div>{!shown.length&&<p>No matching products. Try a different category or search.</p>}{selected.length>0&&<div className="store-cart-summary"><span>{count} {count===1?'item':'items'} · {money(total)}</span><Link className="store-link store-primary" to={cartUrl}>View cart →</Link></div>}</>}
 {section==='cart'&&(!selected.length?<div className="store-empty"><h3>Your cart is empty</h3><Link className="store-link" to={shopUrl}>Browse products</Link></div>:<form id="store-cart" onSubmit={checkout}><h3>Your cart</h3>{selected.map(p=><div className="store-line" key={p._id}><span>{productDisplayName(p)}</span><button type="button" aria-label={'Remove one '+productDisplayName(p)} onClick={()=>change(p._id,-1)}>−</button><span>{cart[p._id]}</span><button type="button" aria-label={'Add one '+productDisplayName(p)} onClick={()=>change(p._id,1)}>+</button><strong>{money(p.priceMinor*cart[p._id])}</strong></div>)}<h3>Product subtotal {money(total)}</h3><button type="button" onClick={()=>setCart({})}>Clear cart</button><Link className="store-link" to={shopUrl}>Continue shopping</Link>{unavailable&&<p role="alert">Some items are out of stock. Remove them before checkout.</p>}
 {testEnabled?<label><input type="checkbox" checked={test} onChange={e=>setTest(e.target.checked)}/> Simulate checkout in Razorpay TEST mode. No real payment or fulfilment.</label>:null}
 <p>{test?'Use test payment details only.':mode==='online'?'Pay through this business’s own Razorpay account.':'The business will contact you for payment and fulfilment.'}</p><label>Name<input name="name" required maxLength={100} autoComplete="name"/></label><PhoneField label="Mobile number" name="phone" required/><label>How would you like to receive your order?<select value={fulfillmentMethod} onChange={e=>setFulfillmentMethod(e.target.value)}><option value="arrange">Arrange with the business</option><option value="pickup">Store pickup</option><option value="delivery">Request delivery</option></select></label>{fulfillmentMethod==='delivery'&&<label>Delivery address<textarea value={address} onChange={e=>setAddress(e.target.value)} name="deliveryAddress" required maxLength={500} autoComplete="street-address" rows={3} placeholder="House, street, locality, city and PIN code"/></label>}{fulfillmentMethod==='delivery'&&deliveryPricing?<label>Delivery PIN code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))}/></label>:<p>Delivery availability and any extra charges must be agreed with the business.</p>}
  <label>Coupon code (optional)<input value={coupon} maxLength={24} onChange={e=>setCoupon(e.target.value.toUpperCase())} placeholder="Enter offer code"/></label>
  {needsQuote&&<button type="button" onClick={reviewTotal} disabled={busy||!selected.length||unavailable}>Apply coupon / review total</button>}
  {currentQuote&&<div className="store-order-card"><span>Products {money(currentQuote.subtotalMinor)}</span><span>Discount −{money(currentQuote.discountMinor)}</span><span>Delivery {money(currentQuote.shippingMinor)}</span><strong>Total {money(currentQuote.totalMinor)}</strong></div>}{returnWindowDays>0&&<p>Full-order return requests accepted for {returnWindowDays} days after delivery. Subject to merchant review.</p>}<label><input type="checkbox" name="consent" required/> Share my details with this business to process my order.</label>{!test&&mode==='online'&&!onlineCheckout&&<p role="status">Online checkout is temporarily unavailable. Contact this business.</p>}<button className="store-primary" type="submit" disabled={unavailable||needsQuote&&!currentQuote||(!test&&mode==='online'&&!onlineCheckout)}>{busy?'Submitting…':test?'Create test order':mode==='online'?'Place order and pay':'Place order'}</button></form>)}
 </fieldset>}</section>
}
