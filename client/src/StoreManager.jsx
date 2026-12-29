import {useEffect,useState} from 'react'
import api from './src/services/api'
import './storefront.css'
import {prepareImage} from './siteTools.mjs'
const empty={sku:'',name:'',description:'',price:'',stock:'0',active:false,photo:''}
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export default function StoreManager({path}){
 const [insights,setInsights]=useState(null),[days,setDays]=useState(30)
 const [products,setProducts]=useState([]),[orders,setOrders]=useState([]),[form,setForm]=useState(empty),[editing,setEditing]=useState(null),[version,setVersion]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[revision,refresh]=useState(0),[loading,setLoading]=useState(true)
 useEffect(()=>{const c=new AbortController();Promise.all([api.get(path+'/products',{signal:c.signal}),api.get(path+'/orders',{signal:c.signal})]).then(([p,o])=>{if(!c.signal.aborted){setProducts(p.data.data);setOrders(o.data.data)}}).catch(e=>{if(!c.signal.aborted)setNote(e.response?.data?.message||'Could not load store.')}).finally(()=>{if(!c.signal.aborted)setLoading(false)});return()=>c.abort()},[path,revision])
 useEffect(()=>{const c=new AbortController();api.get(path+'/store-insights',{params:{days},signal:c.signal}).then(r=>{if(!c.signal.aborted)setInsights(r.data.data)}).catch(()=>{});return()=>c.abort()},[path,days,revision])
 async function transition(o,status){
  if(busy||!confirm('Change order status to '+status+'?'))return
  setBusy(true);setNote('')
  try{await api.patch(path+'/orders/'+o._id+'/status',{status});setNote('Order updated.');reload()}
  catch(e){setNote(e.response?.data?.message||'Order update failed.')}
  finally{setBusy(false)}
 }
 function reload(){setLoading(true);setInsights(null);refresh(n=>n+1)}
 function field(k,v){setForm(f=>({...f,[k]:v}))}
 async function reconcile(o){
  if(busy)return
  setBusy(true);setNote('')
  try{const r=await api.post(path+'/orders/'+o._id+'/reconcile');setNote('Verified payment status: '+r.data.data.paymentStatus);reload()}
  catch(e){setNote(e.response?.data?.message||'Reconciliation failed.')}
  finally{setBusy(false)}
 }
 async function editProduct(p){
  if(busy)return
  setBusy(true);setNote('')
  try{const {data}=await api.get(path+'/products/'+p._id);const item=data.data;setEditing(item._id);setVersion(item.updatedAt);setForm({sku:item.sku,name:item.name,description:item.description||'',price:String(item.priceMinor/100),stock:String(item.stock),active:item.active,photo:item.photo||''})}
  catch{setNote('Could not load this product.')}
  finally{setBusy(false)}
 }
 async function upload(e){
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  setBusy(true);setNote('')
  try{field('photo',await prepareImage(file,false))}catch(err){setNote(err.message||'Could not prepare photo.')}
  finally{setBusy(false)}
 }
 async function save(e){
  e.preventDefault();if(busy)return
  const priceMinor=Math.round(Number(form.price)*100),stock=Number(form.stock)
  if(!form.price.trim()||!Number.isSafeInteger(priceMinor)||priceMinor<0||!Number.isSafeInteger(stock)||stock<0)return setNote('Enter valid price and stock.')
  setBusy(true);setNote('')
  try{
   const data={name:form.name,description:form.description,priceMinor,stock,active:form.active,photo:form.photo}
   if(editing)await api.patch(path+'/products/'+editing,{...data,expectedUpdatedAt:version})
   else await api.post(path+'/products',{...data,sku:form.sku})
   setForm(empty);setEditing(null);setVersion(null);setNote('Product saved.');reload()
  }catch(e){setNote(e.response?.data?.message||'Product could not be saved.')}
  finally{setBusy(false)}
 }
 return <section className="gh-panel storefront"><h2>Store management</h2><label>Order reporting period<select value={days} onChange={e=>{setInsights(null);setDays(Number(e.target.value))}}>{[7,30,90].map(d=><option key={d} value={d}>Last {d} days</option>)}</select></label>{insights?<div className="store-grid">{[['Verified paid value',money(insights.orders.paidMinor)],['Unpaid order value',money(insights.orders.unpaidMinor)],['Orders',insights.orders.orders],['Fulfilled',insights.orders.fulfilled],['Active products',insights.inventory.active],['Low stock products',insights.inventory.lowStock]].map(([label,value])=><article key={label}><small>{label}</small><strong>{value}</strong></article>)}</div>:<p>Store insights loading or unavailable.</p>}<p>Active products are visible on your published premium website. Stock changes affect new orders immediately.</p><button disabled={busy||loading} onClick={()=>reload()}>Refresh store</button><p role="status">{loading?'Loading store…':note}</p>
 <form onSubmit={save}><fieldset disabled={busy||loading}><h3>{editing?'Edit product':'Add product'}</h3>
 <label>SKU<input required maxLength={80} disabled={!!editing} value={form.sku} onChange={e=>field('sku',e.target.value)}/></label>
 <label>Product name<input required maxLength={150} value={form.name} onChange={e=>field('name',e.target.value)}/></label>
 <label>Description<textarea maxLength={700} value={form.description} onChange={e=>field('description',e.target.value)}/></label>
 <label>Price (₹)<input type="number" required min="0" max="1000000" step="0.01" value={form.price} onChange={e=>field('price',e.target.value)}/></label>
 <label>Product photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload}/></label>{form.photo&&<><img className="store-manager-photo" src={form.photo} alt="Product preview"/><button type="button" onClick={()=>field('photo','')}>Remove photo</button></>}
 <label>Available stock<input type="number" required min="0" max="1000000" step="1" value={form.stock} onChange={e=>field('stock',e.target.value)}/></label>
 <label><input type="checkbox" checked={form.active} onChange={e=>field('active',e.target.checked)}/> Active in public store</label>
 <button type="submit">{busy?'Saving…':'Save product'}</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setForm(empty)}}>Cancel edit</button>}</fieldset></form>
 <h3>Inventory</h3><div className="store-grid">{products.map(p=><article key={p._id}><small>{p.sku}</small><strong>{p.name}</strong><span>{money(p.priceMinor)} · {p.stock} in stock</span><span>{p.active?'Active':'Inactive'}</span><button disabled={busy||loading} onClick={()=>editProduct(p)}>Edit</button></article>)}</div>{!loading&&!products.length&&<p>No products yet.</p>}
 <h3>Recent orders</h3><p>Latest 100 orders. Test transactions are excluded from real sales and inventory. Refund gateway payments in your own Razorpay dashboard, then reconcile here. Online orders must be verified paid before fulfilment; stock remains reserved if a gateway attempt is unresolved.</p><div className="store-grid">{orders.map(o=><article key={o._id}><small>{o.reference}</small>{o.testOrder&&<span className="store-test">TEST ORDER · no fulfilment</span>}<strong>{o.customerName}</strong><span>{o.customerPhone}</span><span>{money(o.totalMinor)} · {o.status} · {o.paymentStatus}</span>{o.items.map(i=><span key={i.productId}>{i.name} × {i.quantity}</span>)}{(o.testOrder||o.paymentMode==='live')?<><span>{o.paymentAttempt||'Not initiated'}</span>{o.refundedMinor>0&&<span>Refunded: {money(o.refundedMinor)}</span>}<button disabled={busy||!o.gatewayOrderId} onClick={()=>reconcile(o)}>Check payment / refund</button></>:null}{!o.testOrder&&o.status==='pending'&&(o.paymentMode!=='live'||o.paymentStatus==='paid'&&!o.refundedMinor)&&<button disabled={busy} onClick={()=>transition(o,'confirmed')}>Confirm order</button>}{!o.testOrder&&o.status==='confirmed'&&(o.paymentMode!=='live'||o.paymentStatus==='paid'&&!o.refundedMinor)&&<button disabled={busy} onClick={()=>transition(o,'fulfilled')}>Mark fulfilled</button>}{!o.testOrder&&['pending','confirmed'].includes(o.status)&&o.paymentStatus!=='paid'&&(o.paymentMode!=='live'||o.paymentStatus==='refunded'||o.status==='pending'&&!o.paymentAttempt&&!o.gatewayOrderId)&&<button disabled={busy} onClick={()=>transition(o,'cancelled')}>Cancel and restore stock</button>}</article>)}</div>{!loading&&!orders.length&&<p>No orders yet.</p>}
 </section>
}
