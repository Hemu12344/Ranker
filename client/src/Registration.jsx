import {useState} from 'react'
import api from './src/services/api'
import './registration.css'

export function GstField({value,onChange,optional=false}){
 return <div className="gst-field">
  <label>GSTIN{optional?' (optional)':''}
   <input autoComplete="off" spellCheck={false} placeholder="15-character GSTIN" maxLength={15} value={value}
    onChange={e=>onChange(e.target.value.toUpperCase().replace(/\s/g,''))}/>
  </label>
  <p>{value?'On submission, Cashfree will check your GSTIN and match the registered legal or trade name with your business name.':
   optional?'You can skip this now. Before creating a website, confirm whether your business is GST registered.':'Use the legal or trade name on your GST registration.'}</p>
 </div>
}

export default function Registration({business,onDone,onHide}){
 const [id,change]=useState('')
 const [declared,declare]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 async function submit(e){
  e.preventDefault()
  setBusy(true);setError('')
  try{
   await api.post('/businesses/'+business._id+'/registration',declared?{unregistered:true}:{gstin:id})
   onDone()
  }catch(err){setError(err.response?.data?.message||'Could not save your details. Please retry.')}
  finally{setBusy(false)}
 }
 return <form className="site-registration" onSubmit={submit}>
  <h2>Confirm your business details</h2>
  <p>Before opening the website editor for <strong>{business.name}</strong>, confirm your GST registration status.</p>
  <fieldset disabled={busy}>
   {!declared&&<GstField value={id} onChange={change}/>}
   <label className="gst-declaration"><input type="checkbox" checked={declared} onChange={e=>{declare(e.target.checked);setError('')}}/>
    I represent this business and confirm it is not registered for GST.</label>
   {declared&&<p>We’ll record your declaration. Your business will remain unverified.</p>}
   {error&&<p role="alert">{error}</p>}
   <button disabled={!declared&&id.length!==15}>{busy?'Saving…':declared?'Continue to editor':'Check GSTIN and continue'}</button>
   {onHide&&<button type="button" onClick={async()=>{
    setBusy(true)
    try{await onHide()}catch{setError('Could not unpublish. Reload and retry.')}finally{setBusy(false)}
   }}>Unpublish current site</button>}
  </fieldset>
 </form>
}
