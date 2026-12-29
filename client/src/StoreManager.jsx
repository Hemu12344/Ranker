import {useEffect,useState} from 'react'
import api from './src/services/api'
import './storefront.css'
const empty={sku:'',name:'',description:'',price:'',stock:'0',active:false}
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export default function StoreManager({path}){
 const [products,setProducts]=useState([]),[orders,setOrders]=useState([]),[form,setForm]=useState(empty),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[revision,refresh]=useState(0),[loading,setLoading]=useState(true)
 useEffect(()=>{const c=new AbortController();setLoading(true);Promise.all([api.get(path+'/products',{signal:c.signal}),api.get(path+'/orders',{signal:c.signal})]).then(([p,o])=>{if(!c.signal.aborted){setProducts(p.data.data);setOrders(o.data.data)}}).catch(e=>{if(!c.signal.aborted)setNote(e.response?.data?.message||'Could not load store.')}).finally(()=>{if(!c.signal.aborted)setLoading(false)});return()=>c.abort()},[path,revision])
 function field(k,v){setForm(f=>({...f,[k]:v}))}
 async function save(e){
  e.preventDefault();if(busy)return
  const priceMinor=Math.round(Number(form.price)*100),stock=Number(form.stock)
  if(!form.price.trim()||!Number.isSafeInteger(priceMinor)||priceMinor<0||!Number.isSafeInteger(stock)||stock<0)return setNote('Enter valid price and stock.')
  setBusy(true);setNote('')
  try{
   const data={name:form.name,description:form.description,priceMinor,stock,active:form.active}
   if(editing)await api.patch(path+'/products/'+editing,data)
   else await api.post(path+'/products',{...data,sku:form.sku})
   setForm(empty);setEditing(null);setNote('Product saved.');refresh(n=>n+1)
  }catch(e){setNote(e.response?.data?.message||'Product could not be saved.')}
  finally{setBusy(false)}
 }
 return <section className="gh-panel storefront"><h2>Store management</h2><p>Active products are visible on your published premium website. Stock changes affect new orders immediately.</p><button disabled={busy||loading} onClick={()=>refresh(n=>n+1)}>Refresh store</button><p role="status">{loading?'Loading store…':note}</p>
 <form onSubmit={save}><fieldset disabled={busy||loading}><h3>{editing?'Edit product':'Add product'}</h3>
 <label>SKU<input required maxLength={80} disabled={!!editing} value={form.sku} onChange={e=>field('sku',e.target.value)}/></label>
 <label>Product name<input required maxLength={150} value={form.name} onChange={e=>field('name',e.target.value)}/></label>
 <label>Description<textarea maxLength={700} value={form.description} onChange={e=>field('description',e.target.value)}/></label>
 <label>Price (₹)<input type="number" required min="0" max="1000000" step="0.01" value={form.price} onChange={e=>field('price',e.target.value)}/></label>
 <label>Available stock<input type="number" required min="0" max="1000000" step="1" value={form.stock} onChange={e=>field('stock',e.target.value)}/></label>
 <label><input type="checkbox" checked={form.active} onChange={e=>field('active',e.target.checked)}/> Active in public store</label>
 <button type="submit">{busy?'Saving…':'Save product'}</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setForm(empty)}}>Cancel edit</button>}</fieldset></form>
 <h3>Inventory</h3><div className="store-grid">{products.map(p=><article key={p._id}><small>{p.sku}</small><strong>{p.name}</strong><span>{money(p.priceMinor)} · {p.stock} in stock</span><span>{p.active?'Active':'Inactive'}</span><button disabled={busy||loading} onClick={()=>{setEditing(p._id);setForm({sku:p.sku,name:p.name,description:p.description||'',price:String(p.priceMinor/100),stock:String(p.stock),active:p.active})}}>Edit</button></article>)}</div>{!loading&&!products.length&&<p>No products yet.</p>}
 <h3>Recent orders</h3><p>Latest 100 orders. Payment and fulfilment are arranged manually.</p><div className="store-grid">{orders.map(o=><article key={o._id}><small>{o.reference}</small><strong>{o.customerName}</strong><span>{o.customerPhone}</span><span>{money(o.totalMinor)} · {o.status} · {o.paymentStatus}</span>{o.items.map(i=><span key={i.productId}>{i.name} × {i.quantity}</span>)}</article>)}</div>{!loading&&!orders.length&&<p>No orders yet.</p>}
 </section>
}
