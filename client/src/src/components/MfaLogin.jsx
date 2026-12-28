import {useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {useAuth} from '../context/authState'
import api from '../services/api'
export default function MfaLogin({challenge,onCancel}){
  const [code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const {refreshUser}=useAuth(),navigate=useNavigate()
  async function submit(e){
    e.preventDefault();if(busy)return
    setBusy(true);setError('')
    try{
      const {data}=await api.post('/auth/mfa/verify',{challenge,code:code.trim()})
      if(!data?.data?.token)throw Error()
      localStorage.setItem('rankai_token',data.data.token)
      localStorage.removeItem('rankai_onboarding_pending')
      if(!await refreshUser())throw Error()
      navigate('/dashboard',{replace:true})
    }catch(e){setError(e.response?.data?.message||'Could not complete sign-in. Try again.');setCode('')}
    finally{setBusy(false)}
  }
  return <form onSubmit={submit}>
    <h3>Two-step verification</h3>
    <p>Enter a six-digit code from your authenticator app or an unused recovery code.</p>
    <label>Verification code<input autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} required maxLength={32} value={code} onChange={e=>setCode(e.target.value)}/></label>
    {error&&<p role="alert">{error}</p>}
    <button className="ga-submit" disabled={busy||!code.trim()}>{busy?'Verifying…':'Verify and sign in'}</button>
    <button type="button" disabled={busy} onClick={onCancel}>Back to sign in</button>
  </form>
}
