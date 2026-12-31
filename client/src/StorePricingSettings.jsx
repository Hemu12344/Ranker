import {useEffect,useState} from 'react'
import api from './src/services/api'

const newCoupon=()=>({id:crypto.randomUUID(),code:'',type:'percent',value:'10',minimumMinor:'0',maxUses:'0',endsAt:'',active:true,used:0})
const policy=data=>({delivery:!!data.cash?.delivery,pickup:!!data.cash?.pickup,rate:Number(data.earnPercent||0)})
const toForm=data=>({...data,saved:policy(data),zones:(data.zones||[]).map(z=>({...z,fee:String(z.feeMinor/100),pins:z.pins.join(', '),id:crypto.randomUUID()})),slotText:(data.slots||[]).join(', '),returns:{enabled:false,days:7,...data.returns},delivery:{...data.delivery,feeMinor:String(data.delivery.feeMinor/100),freeAboveMinor:String(data.delivery.freeAboveMinor/100),pins:data.delivery.pins.join(', ')},coupons:data.coupons.map(c=>({...c,id:crypto.randomUUID(),value:String(c.type==='fixed'?c.value/100:c.value),minimumMinor:String(c.minimumMinor/100),maxUses:String(c.maxUses)}))})
export default function StorePricingSettings({path}){
 const [form,setForm]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[reload,setReload]=useState(0)
 useEffect(()=>{
  const c=new AbortController()
  api.get(path+'/pricing',{signal:c.signal}).then(r=>{if(!c.signal.aborted)setForm(toForm(r.data.data))}).catch(()=>{if(!c.signal.aborted)setStatus('Could not load pricing settings.')})
  return()=>c.abort()
 },[path,reload])
 function delivery(key,value){setForm(f=>({...f,delivery:{...f.delivery,[key]:value}}))}
 function returnPolicy(key,value){setForm(f=>({...f,returns:{...f.returns,[key]:value}}))}
 function zone(id,key,value){setForm(f=>({...f,zones:f.zones.map(z=>z.id===id?{...z,[key]:value}:z)}))}
 function coupon(id,key,value){setForm(f=>({...f,coupons:f.coupons.map(c=>c.id===id?{...c,[key]:value}:c)}))}
 async function save(e){
  e.preventDefault();if(busy)return
  const next=policy(form)
  if(Object.keys(next).some(k=>next[k]!==form.saved[k])){
   const cash=[next.delivery&&'delivery',next.pickup&&'pickup'].filter(Boolean).join(' and ')||'off'
   if(!window.confirm('Apply to new orders? Cash collection: '+cash+'. Rewards: '+next.rate+' points per ₹100. Existing orders stay unchanged.'))return
  }
  setBusy(true);setStatus('')
  const minor=value=>Math.round(Number(value)*100)
  try{
   const {data}=await api.put(path+'/pricing',{revision:form.revision,zones:form.zones.map(({name,eta,fee,pins})=>({name,eta,feeMinor:minor(fee),pins:pins.split(/[\s,]+/).filter(Boolean)})),seller:form.seller||null,earnPercent:Number(form.earnPercent||0),cash:{delivery:!!form.cash?.delivery,pickup:!!form.cash?.pickup},slots:form.slotText.split(',').map(x=>x.trim()).filter(Boolean),delivery:{enabled:!!form.delivery.enabled,feeMinor:minor(form.delivery.feeMinor),freeAboveMinor:minor(form.delivery.freeAboveMinor),pins:form.delivery.pins.split(/[\s,]+/).filter(Boolean)},returns:{enabled:!!form.returns.enabled,days:Number(form.returns.days)},coupons:form.coupons.map(({code,type,value,minimumMinor,minOrders,maxUses,endsAt,active})=>({code,type,value:type==='fixed'?minor(value):Number(value),minimumMinor:minor(minimumMinor),minOrders:Number(minOrders||0),maxUses:Number(maxUses),endsAt,active}))})
   setForm(toForm(data.data));setStatus('Pricing saved. New checkouts use these settings.')
  }catch(e){setStatus(e.response?.data?.message||'Unable to save pricing.')}
  finally{setBusy(false)}
 }
 return <section className="store-pricing-settings"><h3>Offers & delivery charges</h3>
  <p>Set your offers and local delivery fees. The checkout verifies the final amount on the server.</p>
  {!form&&!status?<p role="status">Loading offers and delivery settings…</p>:!form?<button type="button" onClick={()=>{setStatus('');setReload(n=>n+1)}}>Reload pricing</button>:<form onSubmit={save}><fieldset disabled={busy}>
   <details><summary>Seller GST details · owner</summary>
    <p>New orders only. Generates review drafts, not issued tax documents.</p>
    <label><input type="checkbox" checked={!!form.seller} onChange={e=>setForm({...form,seller:e.target.checked?{legalName:'',address:'',gstin:'',shippingRateBps:0}:null})}/> Prepare GST drafts</label>
    {form.seller&&<>
     {Object.entries({legalName:'Legal name',address:'Registered address',gstin:'GSTIN'}).map(([key,title])=><label key={key}>{title}<input required value={form.seller[key]} onChange={e=>setForm({...form,seller:{...form.seller,[key]:e.target.value}})}/></label>)}
     <label>Delivery GST (%)<input required type="number" min="0" max="100" step=".01" value={form.seller.shippingRateBps/100} onChange={e=>setForm({...form,seller:{...form.seller,shippingRateBps:Math.round(Number(e.target.value)*100)}})}/></label>
    </>}
   </details>
   <h3>Local delivery</h3>
   <label><input type="checkbox" checked={!!form.delivery.enabled} onChange={e=>delivery('enabled',e.target.checked)}/> Calculate delivery charges at checkout</label>
   {form.delivery.enabled&&<>
    <label>Delivery fee (₹)<input type="number" min="0" max="1000000" step=".01" required value={form.delivery.feeMinor} onChange={e=>delivery('feeMinor',e.target.value)}/></label>
    <label>Free delivery from (₹, 0 to disable)<input type="number" min="0" max="1000000" step=".01" required value={form.delivery.freeAboveMinor} onChange={e=>delivery('freeAboveMinor',e.target.value)}/></label>
    <label>Default PIN codes (any valid PIN only when list and zones are empty)<textarea value={form.delivery.pins} onChange={e=>delivery('pins',e.target.value)} placeholder="281001, 281004"/></label>
    {form.zones.map(z=><div key={z.id} className="store-order-card">
     <label>Zone name<input value={z.name} required maxLength={50} onChange={e=>zone(z.id,'name',e.target.value)}/></label>
     <label>PIN codes<input required value={z.pins} onChange={e=>zone(z.id,'pins',e.target.value)}/></label>
     <label>Zone fee (₹)<input required type="number" min="0" step=".01" value={z.fee} onChange={e=>zone(z.id,'fee',e.target.value)}/></label>
     <label>Estimated delivery<input required maxLength={60} placeholder="1–2 days" value={z.eta} onChange={e=>zone(z.id,'eta',e.target.value)}/></label>
     <button type="button" onClick={()=>setForm({...form,zones:form.zones.filter(x=>x.id!==z.id)})}>Remove zone</button></div>)}
    <button type="button" disabled={form.zones.length>=10} onClick={()=>setForm({...form,zones:[...form.zones,{id:crypto.randomUUID(),name:'',pins:'',fee:'0',eta:''}]})}>Add delivery zone</button>
   </>}
   <h3>Cash collection</h3>
    {!form.canChangePolicy&&<p className="store-policy-notice">{form.pilot?'Ask the owner to change cash collection or rewards.':'Cash and rewards are paused for new orders. Contact support about pilot access. Saved settings are shown below.'}</p>}
    {['delivery','pickup'].map(method=><label key={method}><input type="checkbox" disabled={!form.canChangePolicy} checked={!!form.cash?.[method]} onChange={e=>setForm({...form,cash:{...form.cash,[method]:e.target.checked}})}/>{method==='delivery'?'Cash on delivery · requires delivery pricing':'Pay at pickup'}</label>)}
    <label>Delivery windows (optional, comma-separated)<input placeholder="10 am – noon, 5 – 7 pm" value={form.slotText} onChange={e=>setForm({...form,slotText:e.target.value})}/></label>
    <h3>Returns</h3><label><input type="checkbox" checked={!!form.returns.enabled} onChange={e=>returnPolicy('enabled',e.target.checked)}/> Accept full-order return requests</label>
   {form.returns.enabled&&<label>Days after delivery<input required type="number" min="1" max="30" value={form.returns.days} onChange={e=>returnPolicy('days',e.target.value)}/></label>}
   <p>The return window applies to new orders. You approve requests and decide whether received items can be restocked.</p>
   <h3>Reward points</h3>
    <label>Points per ₹100 paid for products (0 disables rewards)<input disabled={!form.canChangePolicy} type="number" min="0" max="25" step="1" value={form.earnPercent??0} onChange={e=>setForm({...form,earnPercent:e.target.value})}/></label>
    <small>One point gives ₹1 off. Eligible buyers opt in at checkout. Shipping earns no points. Returns can reduce the available balance.</small>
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
   <div className="store-actions"><button type="submit" className="store-primary">{busy?'Saving…':'Save offers & delivery'}</button><button type="button" onClick={()=>{setForm(null);setStatus('');setReload(n=>n+1)}}>Reload saved settings</button></div>
  </fieldset></form>}
  <p role="status">{status}</p>
 </section>
}
