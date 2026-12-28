import {useEffect,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import api from '../services/api'
import {useAuth} from '../context/authState'
import {scheduleEffect} from '../../scheduleEffect'

let loading
function loadGoogle(){
  if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id)
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    script.async=true
    script.onload=()=>window.google?.accounts?.id?resolve(window.google.accounts.id):reject(Error())
    script.onerror=()=>reject(Error())
    document.head.appendChild(script)
  }).catch(e=>{loading=null;throw e})
  return loading
}

export default function GoogleAccess({register,busy}){
  const target=useRef(null)
  const navigate=useNavigate()
  const {refreshUser}=useAuth()
  const [status,setStatus]=useState('waiting')
  const [error,setError]=useState('')
  const [attempt,retry]=useState(0)
  const [pending,setPending]=useState(null)
  const [working,setWorking]=useState(false)
  const run=useRef(null)
  const reset=()=>{setPending(null);setError('');setStatus('waiting');retry(v=>v+1)}
  async function submit(credential,password){
    if(busy||working)return
    setWorking(true)
    setError('')
    try{
      const {data}=await api.post('/auth/google/'+(register?'register':'login'),{credential,password})
      if(!data?.data?.token)throw Error()
      localStorage.setItem('rankai_token',data.data.token)
      if(data.data.created)localStorage.setItem('rankai_onboarding_pending','true')
      else localStorage.removeItem('rankai_onboarding_pending')
      if(!await refreshUser())throw Error()
      navigate(data.data.created?'/onboarding':'/dashboard',{replace:true})
    }catch(e){
      const result=e.response?.data
      if(result?.code==='CONFIRM_LINK')setPending(credential)
      else reset()
      setError(result?.message||'Google sign-in failed. Try again or use email.')
    }finally{setWorking(false)}
  }
  useEffect(()=>{run.current=submit})
  useEffect(()=>scheduleEffect(()=>{
    let live=true
    const el=target.current
    api.post('/auth/google/challenge').then(async({data})=>{
      if(!live)return
      if(!data.enabled){setStatus('off');return}
      const id=await loadGoogle()
      if(!live)return
      id.initialize({client_id:data.clientId,nonce:data.nonce,auto_select:false,
        callback:r=>{if(live)run.current(r.credential)}})
      el.replaceChildren()
      id.renderButton(el,{type:'standard',theme:'outline',size:'large',shape:'pill',
        text:register?'signup_with':'signin_with',width:Math.min(380,el.clientWidth||275)})
      setStatus('ready')
    }).catch(()=>{if(live)setStatus('failed')})
    return ()=>{live=false;el?.replaceChildren()}
  }),[register,attempt])
  return <div className="ga-google">
    <div ref={target} inert={working||busy} hidden={Boolean(pending)}/>
    {status==='failed'&&<small>Google is unavailable. <button type="button" onClick={reset}>Retry</button></small>}
    {working&&<small role="status">Verifying your account…</small>}
    {error&&<p role="alert">{error}</p>}
    {pending&&<form onSubmit={e=>{e.preventDefault();submit(pending,e.currentTarget.elements.confirm.value)}}>
      <label>Existing Grovaya password<input type="password" name="confirm" required autoComplete="current-password"/></label>
      <button className="ga-submit" disabled={working||busy}>Link Google and sign in</button>
      <button type="button" disabled={working} onClick={reset}>Cancel</button>
    </form>}
    {(status==='ready'||pending)&&<div className="ga-or">or use email</div>}
  </div>
}
