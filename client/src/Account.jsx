import {useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import { useAuth } from './src/context/authState'
import api from './src/services/api'
import {Theme} from './src/Site'
export function VerifyEmail(){
 const {user}=useAuth(),[message,set]=useState('')
 if(user.emailVerified)return <p className="announcement">Email verified</p>
 return <section className="surfaceV"><div className="spread"><span>Confirm {user.email}</span><button className="secondary-button" disabled={!!message} onClick={async()=>{set('Sending…');try{set((await api.post('/account/verify')).data.message)}catch{set('Unable to send verification. Refresh to retry.')}}}>Send verification</button></div><small role="status">{message}</small></section>
}
export default function Account(){
 const {kind}=useParams(),{logout}=useAuth(),[msg,M]=useState(''),[busy,B]=useState(false),[done,D]=useState(false)
 const title={forgot:'Forgot password?',reset:'Choose a new password'}[kind]
 async function submit(e){
 e.preventDefault();B(true)
 const {email,password,confirm}=Object.fromEntries(new FormData(e.currentTarget))
 if(password!==confirm){M('Passwords must match.');B(false);return}
 try{
 const r=kind==='forgot'?await api.post('/account/forgot',{email}):await api.post('/account/confirm',{kind,password,token:window.location.hash.slice(1)})
 if(kind==='reset')logout()
 history.replaceState(history.state,'',window.location.pathname)
 M(r.data.message);D(true)
 }catch(err){M(err.response?.data?.message||'Could not process request. Please retry later.')}finally{B(false)}
 }
 return <main style={{maxWidth:510,margin:'10vh auto',padding:16}}><div className="spread"><Link to="/">Growbhaya</Link><Theme/></div><form className="surfaceV" onSubmit={submit}><h2>{title||'Unknown link'}</h2>{!done&&title&&<>{kind==='forgot'&&<label>Account email<input required name="email" type="email"/></label>}{kind==='reset'&&['password','confirm'].map(k=><label key={k}>{k==='password'?'New password':'Repeat password'}<input type="password" required name={k} minLength={8} autoComplete="new-password"/></label>)}<button disabled={busy} className="primary-button">{kind==='forgot'?'Send reset link':kind==='reset'?'Save password':'Confirm verification'}</button></>}<p role="status">{msg}</p></form><Link to="/login">← Return to sign in</Link></main>
}
