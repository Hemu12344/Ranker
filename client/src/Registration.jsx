import {useState} from 'react'
import api from './src/services/api'
import {useAuth} from './src/context/authState'
import './registration.css'

// Only shown by the API for a selected test workspace. Saving never publishes.
export default function Registration({business,onDone}){
 const {user}=useAuth()
 const [declared,declare]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 async function submit(){
  if(!declared||busy)return
  setBusy(true)
  setError('')
  try{
   await api.post('/businesses/'+business._id+'/registration',{unregistered:true})
   onDone()
  }catch(err){setError(err.response?.data?.message||'Could not save your declaration. Please retry.')}
  finally{setBusy(false)}
 }
 return <section className="site-registration" aria-label="Test publishing check">
  <h3>Before you publish this test site</h3>
  <p>You can preview and save a private draft now. Only the owner can confirm registration.</p>
  {user?.workspaceRole==='owner'&&<>
   <p>GST verification is unavailable. If registered, keep your draft and contact support. A declaration does not verify a business.</p>
   <label className="gst-declaration"><input type="checkbox" checked={declared} disabled={busy} onChange={e=>{declare(e.target.checked);setError('')}}/>
    I confirm that {business.name} is not registered for GST.</label>
   {error&&<p role="alert">{error}</p>}
   <button type="button" disabled={!declared||busy} onClick={submit}>{busy?'Saving…':'Save declaration'}</button>
  </>}
 </section>
}
