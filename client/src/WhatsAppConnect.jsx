import {useEffect,useRef,useState} from 'react'
import {Link2,ShieldCheck,ArrowUpRight,LoaderCircle} from 'lucide-react'
import api from './src/services/api'
import {loadMetaSDK,parseSignupMessage} from './whatsappSignup.js'

export default function WhatsAppConnect({path,onConnected}){
 const [phase,setPhase]=useState('idle'),[pin,setPin]=useState(''),[error,setError]=useState('')
 const pending=useRef(null),mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pending.current?.cleanup?.();pending.current=null}},[])
 const reset=message=>{pending.current?.cleanup?.();pending.current=null;if(mounted.current){setPin('');setPhase('idle');setError(message||'')}}
 async function prepare(){
  setPhase('preparing');setError('')
  try{const {data}=await api.post(path+'/signup/start');const fb=await loadMetaSDK(data.appId,data.version);if(!mounted.current)return;pending.current={...data,fb,started:Date.now()};setPhase('ready')}
  catch(e){reset(e.response?.data?.message||'Unable to start Meta signup. Try again.')}
 }
 function launch(){
  const p=pending.current;if(!p||!/^\d{6}$/.test(pin))return
  if(Date.now()-p.started>14*60000){reset('Signup expired. Start again.');return}
  setPhase('connecting');setError('');const registrationPin=pin;setPin('')
  let code,ids,done=false,timer
  const cleanup=()=>{window.removeEventListener('message',listener);clearTimeout(timer)}
  p.cleanup=()=>{done=true;cleanup()}
  const stop=message=>{if(done)return;done=true;reset(message)}
  async function finish(){
   if(done||!code||!ids)return
   done=true;cleanup();setPhase('saving')
   try{await api.post(path+'/signup/complete',{state:p.state,code,...ids,pin:registrationPin},{timeout:65000});if(mounted.current){reset('');await onConnected()}}
   catch(e){reset(e.response?.data?.message||'Connection outcome unconfirmed. Refresh before trying again.')}
  }
  function listener(event){const result=parseSignupMessage(event.origin,event.data);if(!result||done)return
   if(result.event==='FINISH'){ids={wabaId:result.wabaId,phoneNumberId:result.phoneNumberId};void finish()}
   else stop(result.event==='UNSUPPORTED'?'This connection type is not supported yet. Use standard new-number onboarding.':'Meta signup did not complete. Try again.')
  }
  window.addEventListener('message',listener);timer=setTimeout(()=>stop('Signup expired. Start again.'),14*60000)
  try{p.fb.login(response=>{if(done||!mounted.current)return;code=response?.authResponse?.code;if(!code){stop('Meta sign-in was cancelled or did not grant access.');return}void finish()},{config_id:p.configId,response_type:'code',override_default_response_type:true,extras:{setup:{}}})}
  catch{stop('Meta sign-in could not open. Allow popups and try again.')}
 }
 return <div className="wa-connect">
  <div className="wa-connect-icon"><Link2 size={24}/></div>
  <div className="wa-connect-copy"><strong>Connect your WhatsApp Business number</strong><p>Authorise your own business account in Meta. Growbhaya never uses the operator’s number.</p></div>
  {error&&<p role="alert" className="wa-alert wa-connect-wide">{error}</p>}
  {phase==='idle'?<button type="button" className="wa-connect-action" onClick={prepare}>Connect WhatsApp <ArrowUpRight size={17}/></button>:phase==='ready'?<div className="wa-connect-wide wa-connect-form"><p><ShieldCheck size={16}/> Standard Cloud API onboarding for a new number. Do not use an existing WhatsApp Business App number; coexistence is not supported yet. Choose and retain your own six-digit registration PIN. It is sent to Meta to register this number and is not stored by Growbhaya.</p><label>Registration PIN<input type="password" inputMode="numeric" autoComplete="new-password" value={pin} maxLength={6} onChange={e=>setPin(e.target.value.replace(/\D/g,''))}/></label><div><button type="button" onClick={()=>reset()}>Cancel</button><button type="button" className="wa-connect-action" disabled={!/^\d{6}$/.test(pin)} onClick={launch}>Continue with Meta <ArrowUpRight size={16}/></button></div></div>:<p className="wa-connect-wide wa-connect-wait" role="status"><LoaderCircle size={18}/> {phase==='preparing'?'Preparing secure signup…':phase==='saving'?'Verifying account and configuring webhook…':'Complete signup in the Meta window.'} {phase==='connecting'&&<button type="button" onClick={()=>reset('Signup cancelled.')}>Cancel</button>}</p>}
 </div>
}
