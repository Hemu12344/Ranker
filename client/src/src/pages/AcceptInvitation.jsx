import { scheduleEffect } from '../../scheduleEffect.js'
import { useEffect,useState } from 'react'
import { Link,useSearchParams,useNavigate } from 'react-router-dom'
import { ShieldCheck,Users,Mail,LoaderCircle } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/authState'
import '../css/AcceptInvitation.css'
export default function AcceptInvitation(){
 const [params]=useSearchParams(),token=params.get('token')
 const navigate=useNavigate(),{user,logout,refreshUser}=useAuth()
 const [invitation,setInvitation]=useState(null),[mode,setMode]=useState('register'),[name,setName]=useState(''),[password,setPassword]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(() => scheduleEffect(()=>{let alive=true;setLoading(true);setError('');setInvitation(null)
 if(!token){setError('Invitation token missing.');setLoading(false);return}
 api.post('/workspaces/invitations/validate',{token}).then(r=>alive&&setInvitation(r.data.data)).catch(e=>alive&&setError(e.response?.data?.message||'Invitation unavailable.')).finally(()=>alive&&setLoading(false))
 return()=>{alive=false}}),[token])
 const same=user?.email?.toLowerCase()===invitation?.email?.toLowerCase()
 const submit=async e=>{e.preventDefault();setBusy(true);setError('')
 try{
  const endpoint=user&&same?'accept':mode==='login'?'accept-login':'register'
  const r=await api.post('/workspaces/invitations/'+endpoint,{token,...(endpoint==='register'?{name,password}:endpoint==='accept-login'?{password}:{})})
  localStorage.setItem('rankai_token',r.data.data.token);localStorage.removeItem('rankai_onboarding_pending')
  const signedIn=await refreshUser();if(!signedIn)throw Error('Invitation accepted, but session could not load. Sign in again.')
  navigate('/dashboard',{replace:true})
 }catch(err){setError(err.response?.data?.message||err.message||'Could not accept invitation.')}finally{setBusy(false)}}
 return <main className="invitation-page"><section className="invitation-card">
 <div className="invitation-brand"><div className="invitation-brand-icon"><ShieldCheck size={22}/></div>Growbhaya</div>
 {loading?<div className="invitation-loading"><LoaderCircle className="invitation-spinner"/>Checking invitation…</div>:!invitation?<><h1>Invitation unavailable</h1><p className="invitation-description">{error}</p><Link className="invitation-back-link" to="/login">Sign in</Link></>:<>
 <div className="invitation-success-icon"><Users size={27}/></div><h1>Join {invitation.workspaceName}</h1><p className="invitation-description">Your invitation grants access to this workspace, without creating a separate workspace.</p>
 <div className="invitation-details"><div><Mail size={17}/>{invitation.email}</div><div><ShieldCheck size={17}/>{invitation.role.replaceAll('_',' ')}</div></div>
 {error&&<div className="invitation-error" role="alert">{error}</div>}
 {user&&!same?<><p className="invitation-description">You are signed in as {user.email}. Switch to the invited account.</p><button className="invitation-submit" onClick={logout}>Sign out and continue</button></>:<form className="invitation-form" onSubmit={submit}>
 {!user&&<><div className="flex gap-3"><button type="button" className="secondary-button" onClick={()=>{setMode('register');setError('')}} aria-pressed={mode==='register'}>New account</button><button type="button" className="secondary-button" onClick={()=>{setMode('login');setError('')}} aria-pressed={mode==='login'}>Existing account</button></div>
 {mode==='register'&&<label>Your name<input required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
 <label>{mode==='register'?'Create password':'Account password'}<input type="password" required minLength={mode==='register'?8:undefined} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='register'?'new-password':'current-password'}/></label></>}
 <button className="invitation-submit" disabled={busy}>{busy?'Joining…':user?'Accept invitation':mode==='login'?'Sign in and join':'Create account and join'}</button></form>}
 <p className="invitation-expiry">Expires {new Date(invitation.expiresAt).toLocaleString('en-IN')}</p></>}
 </section></main>
}
