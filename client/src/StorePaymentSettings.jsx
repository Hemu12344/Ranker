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
 if(connection===undefined)return <p>Loading payment settings…</p>
 if(connection===false)return error?<p role="alert">{error}</p>:null
 return <section><h3>Your payment account</h3><p>Connect your own Razorpay test merchant account. This is separate from your Growbhaya subscription. No live payments are collected yet.</p>
 <p role="status">{connection?'Test account verified':'Not connected'}</p>
 <form onSubmit={connect} autoComplete="off"><fieldset disabled={busy}><label>Test key ID<input name="keyId" required pattern="rzp_test_[A-Za-z0-9]+" maxLength={100} autoComplete="off"/></label><label>Test key secret<input name="keySecret" type="password" required minLength={8} maxLength={200} autoComplete="new-password"/></label><button type="submit">{busy?'Verifying…':connection?'Replace test connection':'Verify and connect'}</button></fieldset></form>{error&&<p role="alert">{error}</p>}</section>
}
