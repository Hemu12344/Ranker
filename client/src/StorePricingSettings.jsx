import {useEffect,useState} from 'react'
import api from './src/services/api'

const newCoupon=()=>({id:crypto.randomUUID(),code:'',type:'percent',value:'10',minimumMinor:'0',maxUses:'0',endsAt:'',active:true,used:0})
const toForm=data=>({...data,slotText:(data.slots||[]).join(', '),returns:{enabled:false,days:7,...data.returns},delivery:{...data.delivery,feeMinor:String(data.delivery.feeMinor/100),freeAboveMinor:String(data.delivery.freeAboveMinor/100),pins:data.delivery.pins.join(', ')},coupons:data.coupons.map(c=>({...c,id:crypto.randomUUID(),value:String(c.type==='fixed'?c.value/100:c.value),minimumMinor:String(c.minimumMinor/100),maxUses:String(c.maxUses)}))})
export default function StorePricingSettings({path}){
 const [form,setForm]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[reload,setReload]=useState(0)
 useEffect(()=>{
  const c=new AbortController()
  api.get(path+'/pricing',{signal:c.signal}).then(r=>{if(!c.signal.aborted)setForm(toForm(r.data.data))}).catch(()=>{if(!c.signal.aborted)setStatus('Could not load pricing settings.')})
  return()=>c.abort()
 },[path,reload])
 function delivery(key,value){setForm(f=>({...f,delivery:{...f.delivery,[key]:value}}))}
 function returnPolicy(key,value){setForm(f=>({...f,returns:{...f.returns,[key]:value}}))}
 function coupon(id,key,value){setForm(f=>({...f,coupons:f.coupons.map(c=>c.id===id?{...c,[key]:value}:c)}))}
 async function save(e){
  e.preventDefault();if(busy)return
  setBusy(true);setStatus('')
  const minor=value=>Math.round(Number(value)*100)
  try{
   const {data}=await api.put(path+'/pricing',{revision:form.revision,cash:{delivery:!!form.cash?.delivery,pickup:!!form.cash?.pickup},slots:form.slotText.split(',').map(x=>x.trim()).filter(Boolean),delivery:{enabled:!!form.delivery.enabled,feeMinor:minor(form.delivery.feeMinor),freeAboveMinor:minor(form.delivery.freeAboveMinor),pins:form.delivery.pins.split(/[\s,]+/).filter(Boolean)},returns:{enabled:!!form.returns.enabled,days:Number(form.returns.days)},coupons:form.coupons.map(({code,type,value,minimumMinor,minOrders,maxUses,endsAt,active})=>({code,type,value:type==='fixed'?minor(value):Number(value),minimumMinor:minor(minimumMinor),minOrders:Number(minOrders||0),maxUses:Number(maxUses),endsAt,active}))})
   setForm(toForm(data.data));setStatus('Pricing saved. New checkouts use these settings.')
  }catch(e){setStatus(e.response?.data?.message||'Unable to save pricing.')}
  finally{setBusy(false)}
 }
 return <section className="store-pricing-settings"><h3>Offers & delivery charges</h3>
  <p>Set your offers and local delivery fees. The checkout verifies the final amount on the server.</p>
  {!form?<button type="button" onClick={()=>setReload(n=>n+1)}>Reload pricing</button>:<form onSubmit={save}><fieldset disabled={busy}>
   <h3>Local delivery</h3>
   <label><input type="checkbox" checked={!!form.delivery.enabled} onChange={e=>delivery('enabled',e.target.checked)}/> Calculate delivery charges at checkout</label>
   {form.delivery.enabled&&<>
    <label>Delivery fee (₹)<input type="number" min="0" max="1000000" step=".01" required value={form.delivery.feeMinor} onChange={e=>delivery('feeMinor',e.target.value)}/></label>
    <label>Free delivery from (₹, 0 to disable)<input type="number" min="0" max="1000000" step=".01" required value={form.delivery.freeAboveMinor} onChange={e=>delivery('freeAboveMinor',e.target.value)}/></label>
    <label>Serviceable PIN codes (comma-separated; blank means any valid PIN)<textarea value={form.delivery.pins} onChange={e=>delivery('pins',e.target.value)} placeholder="281001, 281004"/></label>
   </>}
   <h3>Cash collection</h3>
    {['delivery','pickup'].map(method=><label key={method}><input type="checkbox" checked={!!form.cash?.[method]} onChange={e=>setForm({...form,cash:{...form.cash,[method]:e.target.checked}})}/>{method==='delivery'?'Cash on delivery · requires delivery pricing':'Pay at pickup'}</label>)}
    <label>Delivery windows (optional, comma-separated)<input placeholder="10 am – noon, 5 – 7 pm" value={form.slotText} onChange={e=>setForm({...form,slotText:e.target.value})}/></label>
    <h3>Returns</h3><label><input type="checkbox" checked={!!form.returns.enabled} onChange={e=>returnPolicy('enabled',e.target.checked)}/> Accept full-order return requests</label>
   {form.returns.enabled&&<label>Days after delivery<input required type="number" min="1" max="30" value={form.returns.days} onChange={e=>returnPolicy('days',e.target.value)}/></label>}
   <p>The return window applies to new orders. You approve requests and decide whether received items can be restocked.</p>
   <h3>Discount coupons</h3>
   <p>Limit uses or set an expiry date. Each successful order uses one redemption; test orders do not use redemptions.</p>
   {form.coupons.map(c=><div className="store-order-card" key={c.id}>
    <label>Code<input required maxLength={24} pattern="[A-Za-z0-9_-]+" value={c.code} onChange={e=>coupon(c.id,'code',e.target.value.toUpperCase())}/></label>
    <label>Discount type<select value={c.type} onChange={e=>coupon(c.id,'type',e.target.value)}><option value="percent">Percentage</option><option value="fixed">Fixed amount (₹)</option></select></label>
    <label>{c.type==='percent'?'Discount (%)':'Discount (₹)'}<input type="number" min="1" max={c.type==='percent'?100:1000000} step={c.type==='percent'?1:'.01'} required value={c.value} onChange={e=>coupon(c.id,'value',e.target.value)}/></label>
    <label>Minimum order (₹)<input type="number" required min="0" step=".01" value={c.minimumMinor} onChange={e=>coupon(c.id,'minimumMinor',e.target.value)}/></label>
    <label>Loyalty · completed orders required (0 = everyone)<input type="number" min="0" max="1000" required value={c.minOrders??0} onChange={e=>coupon(c.id,'minOrders',e.target.value)}/></label>
    <small>Signed-in buyers unlock this offer after enough fulfilled orders. Tests, refunds and open or accepted returns do not count. The redemption limit is shared across the store.</small>
    <label>Maximum redemptions (0 = unlimited)<input type="number" required min="0" max="1000000" value={c.maxUses} onChange={e=>coupon(c.id,'maxUses',e.target.value)}/></label>
    <label>Expiry date (optional)<input type="date" value={c.endsAt} onChange={e=>coupon(c.id,'endsAt',e.target.value)}/></label>
    <label><input type="checkbox" checked={c.active} onChange={e=>coupon(c.id,'active',e.target.checked)}/> Active</label>
    <p>{c.used} redemptions</p>
    {!c.used&&<button type="button" onClick={()=>setForm(f=>({...f,coupons:f.coupons.filter(x=>x.id!==c.id)}))}>Remove coupon</button>}
   </div>)}
   <button type="button" disabled={form.coupons.length>=30} onClick={()=>setForm(f=>({...f,coupons:[...f.coupons,newCoupon()]}))}>Add coupon</button>
   <div className="store-actions"><button type="submit" className="store-primary">{busy?'Saving…':'Save offers & delivery'}</button><button type="button" onClick={()=>{setForm(null);setReload(n=>n+1)}}>Reload saved settings</button></div>
  </fieldset></form>}
  <p role="status">{status}</p>
 </section>
}
