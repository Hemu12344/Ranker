import {useEffect,useState} from 'react'
import api from './src/services/api'

export default function ShopperAccount({path,token,onSession,onAddress}){
 const [email,setEmail]=useState('')
 const [challenge,setChallenge]=useState('')
 const [profile,setProfile]=useState(null)
 const [busy,setBusy]=useState(false)
 const [note,setNote]=useState('')
 const base=path+'/buyer'
 useEffect(()=>{
  if(!token)return
  const controller=new AbortController()
  api.get(base,{headers:{'X-Store-Session':token},signal:controller.signal}).then(({data})=>{
   if(!controller.signal.aborted)setProfile(data)
  }).catch(()=>{if(!controller.signal.aborted)setNote('Account unavailable. Sign out to continue as a guest.')})
  return ()=>controller.abort()
 },[base,token])
 async function submit(e){
  e.preventDefault()
  if(busy)return
  const form=new FormData(e.currentTarget)
  const action=e.nativeEvent.submitter?.value
  const config={headers:{'X-Store-Session':token}}
  setBusy(true)
  setNote('')
  try{
   if(action==='logout'){
    try{await api.post(base+'/logout',{},config)}
    catch(err){if(err.response?.status!==403)throw err}
    finally{setProfile(null);onSession('');setEmail('');setChallenge('');onAddress('')}
   }else if(token){
    const {data}=await api.put(base+'/address',{address:form.get('address')},config)
    setProfile(previous=>({...previous,address:data.address}))
    onAddress(data.address)
    setNote(data.address?'Address saved.':'Address removed.')
   }else if(challenge){
    const {data}=await api.post(base+'/verify',{email,challenge,code:form.get('code')})
    setChallenge('')
    onSession(data.token)
   }else{
    const {data}=await api.post(base+'/code',{email,consent:form.has('consent')})
    setChallenge(data.challenge)
    setNote('Check your inbox for a six-digit code. It expires in 10 minutes.')
   }
  }catch(err){setNote(action==='logout'?'Signed out locally. Server logout could not be confirmed.':err.response?.data?.message||'Please try again.')}
  finally{setBusy(false)}
 }
 return <details className="store-pricing-settings">
  <summary>{token?'My account & orders':'Sign in to save orders (optional)'}</summary>
  <form onSubmit={submit}><fieldset disabled={busy}>
   {token?<>{profile&&<>
    <strong>{profile.email}</strong>
    <label>Saved delivery address<textarea name="address" maxLength={500} defaultValue={profile.address}/></label>
    <button type="submit" value="save">Save address</button>
    <h3>Recent orders</h3>
    {!profile.orders.length&&<p>Orders placed while signed in will appear here.</p>}
    {profile.orders.map(order=><div key={order.reference} className="store-order-card">
     <strong>{new Date(order.createdAt).toLocaleDateString('en-IN')} · ₹{(order.totalMinor/100).toFixed(2)} · {order.status}</strong>
     <span className="store-reference">{order.reference}</span>
    </div>)}
   </>}<button type="submit" value="logout" formNoValidate>Sign out</button></>:challenge?<>
    <label>Code sent to {email}<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label>
    <button type="submit">Verify code</button>
    <button type="button" onClick={()=>{setChallenge('');setNote('')}}>Change email or resend</button>
   </>:<>
    <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value.trim())}/></label>
    <label><input type="checkbox" name="consent" required/> Save my order history with this shop.</label>
    <button type="submit">Email me a code</button>
   </>}
   <p role="status">{busy?'Please wait…':note}</p>
  </fieldset></form>
 </details>
}
