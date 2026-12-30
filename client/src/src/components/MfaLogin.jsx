import {useRef,useState} from 'react'
import AuthFeedback from '../../AuthFeedback'
import { authFeedback, formatWait } from '../../authFeedback.mjs'
import { useCooldown } from '../../useCooldown'
import {useNavigate} from 'react-router-dom'
import {useAuth} from '../context/authState'
import api from '../services/api'
export default function MfaLogin({challenge,onCancel}){
  const [code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(null)
  const cooldown=useCooldown('auth'), inFlight=useRef(false)
  const {refreshUser}=useAuth(),navigate=useNavigate()
  async function submit(e){
    e.preventDefault();if(inFlight.current || cooldown.remaining)return
    inFlight.current=true;setBusy(true);setError(null)
    try{
      const {data}=await api.post('/auth/mfa/verify',{challenge,code:code.trim()})
      if(!data?.data?.token)throw Error()
      localStorage.setItem('rankai_token',data.data.token)
      localStorage.removeItem('rankai_onboarding_pending')
      if(!await refreshUser())throw Error()
      navigate('/dashboard',{replace:true})
    }catch(e){const next=authFeedback(e,'mfa');setError(next);if(next.retryAfter)cooldown.start(next.retryAfter)}
    finally{inFlight.current=false;setBusy(false)}
  }
  return <form onSubmit={submit}>
    <h3>Two-step verification</h3>
    <p>Enter a six-digit code from your authenticator app or an unused recovery code.</p>
    <label>Verification code<input autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} required maxLength={32} value={code} onChange={e=>setCode(e.target.value)}/></label>
    <AuthFeedback feedback={error} remaining={cooldown.remaining}/>
    <button className="ga-submit" disabled={busy||cooldown.remaining>0||!code.trim()}>{busy?'Verifying…':cooldown.remaining?'Try again in '+formatWait(cooldown.remaining):'Verify and sign in'}</button>
    <button type="button" disabled={busy} onClick={onCancel}>Back to sign in</button>
  </form>
}
