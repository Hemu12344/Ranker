import {useEffect,useState} from 'react'
import api from './src/services/api'
export default function StorePaymentSettings({path}){
 const [connection,setConnection]=useState(undefined),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const url=path+'/payment-connection'
 useEffect(()=>{const c=new AbortController();api.get(url,{signal:c.signal}).then(r=>{if(!c.signal.aborted)setConnection(r.data.data)}).catch(e=>{if(!c.signal.aborted){setConnection(false);if(e.response?.status!==403)setError('Payment settings unavailable.')}});return()=>c.abort()},[url])
 async function connect(e){
  e.preventDefault();if(busy)return
  const form=e.currentTarget,data=new FormData(form)
  setBusy(true);setError('')
  try{const r=await api.post(url,{keyId:data.get('keyId'),keySecret:data.get('keySecret')});setConnection(r.data.data)}
  catch(e){setError(e.response?.data?.message||'Could not verify merchant credentials.')}
  finally{form.reset();setBusy(false)}
 }
 async function webhook(e){
  e.preventDefault();if(busy)return
  const form=e.currentTarget,data=new FormData(form)
  setBusy(true);setError('')
  try{const r=await api.post(path+'/payment-webhook',{secret:data.get('secret')});setConnection(c=>({...c,webhookId:r.data.data.webhookId}))}
  catch(e){setError(e.response?.data?.message||'Webhook setup failed.')}
  finally{form.reset();setBusy(false)}
 }
 if(connection===undefined)return <p>Loading payment settings…</p>
 if(connection===false)return error?<p role="alert">{error}</p>:null
 return <section><h3>Your payment account</h3><p>Connect your own Razorpay test merchant account. This is separate from your Growbhaya subscription. No live payments are collected yet.</p>
 <p role="status">{connection?(connection.checkoutEnabled?'Test checkout enabled':'Test account verified · checkout disabled by operator'):'Not connected'}</p>
 <form onSubmit={connect} autoComplete="off"><fieldset disabled={busy}><label>Test key ID<input name="keyId" required pattern="rzp_test_[A-Za-z0-9]+" maxLength={100} autoComplete="off"/></label><label>Test key secret<input name="keySecret" type="password" required minLength={8} maxLength={200} autoComplete="new-password"/></label><button type="submit">{busy?'Verifying…':connection?'Re-verify this merchant':'Verify and connect'}</button></fieldset></form>
 {connection&&<details><summary>Payment webhook (recommended)</summary><p>Configure only in your own Razorpay TEST dashboard. Subscribe to payment.captured, order.paid and refund.processed. Use the same secret in both places. Real payments remain disabled.</p>
 {connection.webhookId?<label>Webhook URL<input readOnly value={api.defaults.baseURL+'/store-webhook/'+connection.webhookId}/></label>:<form onSubmit={webhook}><fieldset disabled={busy}><label>Webhook secret<input name="secret" type="password" required minLength={24} maxLength={200} autoComplete="new-password"/></label><button type="submit">Create test webhook URL</button></fieldset></form>}
 <p>Payment status can also be checked manually from recent orders. Secret rotation requires support.</p></details>}{error&&<p role="alert">{error}</p>}</section>
}
