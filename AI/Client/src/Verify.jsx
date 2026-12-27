import {useState,useEffect,useRef} from 'react'
import {MailCheck} from 'lucide-react'
import api from './src/services/api.js'
import { useAuth } from './src/context/authState'
import {Theme} from './src/Site'
export default function Verify(){
 const {user,logout,refreshUser}=useAuth()
 const [code,C]=useState(''),[busy,B]=useState(false),[message,M]=useState(''),[wait,W]=useState(0)
 const started=useRef(false)
 async function send(){
  B(true);M('Sending a six-digit code…')
  try{const r=await api.post('/account/verify');M(r.data.message);W(60);C('')}
  catch(e){if(e.response?.status===429)W(60);M(e.response?.data?.message||'Delivery failed. Try again.')}
  finally{B(false)}
 }
 useEffect(()=>{if(!started.current){started.current=true;send()}},[])
 useEffect(()=>{if(wait){const id=setTimeout(()=>W(wait-1),1000);return()=>clearTimeout(id)}},[wait])
 async function check(e){
  e.preventDefault();B(true)
  try{const r=await api.post('/account/otp',{code});localStorage.setItem('rankai_token',r.data.token);await refreshUser()}
  catch(e){M(e.response?.data?.message||'Could not verify. Try again.')}
  finally{B(false)}
 }
 return <main className="verifyV"><form onSubmit={check} className="surfaceV rankForm"><div className="spread"><MailCheck size={32}/><Theme/></div>
 <h1>Verify your email</h1><p>Enter the code for <b>{user.email}</b>. It expires in 10 minutes.</p>
 <input autoFocus required inputMode="numeric" autoComplete="one-time-code" aria-label="Verification code" placeholder="000000" value={code} onChange={e=>C(e.target.value.replace(/\D/g,'').slice(0,6))}/>
 <span role="status">{message}</span><button className="primary-button" disabled={busy||code.length!==6}>Verify and continue</button>
 <div className="spread"><button type="button" disabled={busy||wait>0} onClick={send}>Resend {wait?wait+'s':''}</button><button type="button" onClick={logout}>Sign out</button></div></form></main>
}
