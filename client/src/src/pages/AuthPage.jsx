import {registrationDestination} from '../../simple/entryDraft.mjs'
import { useSite } from '../../siteState'
import { useRef, useState } from 'react'
import AuthFeedback from '../../AuthFeedback'
import { authFeedback, formatWait } from '../../authFeedback.mjs'
import { useCooldown } from '../../useCooldown'
import { Link, useNavigate } from 'react-router-dom'
import {ArrowRight,Eye,EyeOff,TrendingUp,ArrowLeft,ScanSearch} from 'lucide-react'
import { Theme } from '../Site'
import GoogleAccess from '../components/GoogleAccess'
import MfaLogin from '../components/MfaLogin'
import './access.css'
import { useAuth } from '../context/authState'

export default function AuthPage() {
const {content}=useSite()
const navigate = useNavigate()
const { login, register } = useAuth()

const [mode, setMode] = useState(new URLSearchParams(window.location.search).get('mode')==='register'?'register':'login')
const [showPassword, setShowPassword] = useState(false)
const [loading, setLoading] = useState(false)
const [error, setError] = useState(null)
const cooldown = useCooldown('auth')
const inFlight = useRef(false)
const showValidation = message => setError({ title: 'Check your details', message, tone: 'error' })
const [challenge,setChallenge]=useState('')

const [form, setForm] = useState({
name: '',
email: '',
password: '',
workspaceName: '',
})

const quickSignup = import.meta.env.VITE_QUICK_SIGNUP === 'true'
const isRegister = !content.pauseSignup && mode === 'register'

const updateField = (event) => {
  const { name, value } = event.target

  setForm((previous) => ({
    ...previous,
    [name]: value,
  }))

  if (error && !cooldown.remaining) setError(null)
}

const handleSubmit = async (event) => {
  event.preventDefault()

  if (inFlight.current || cooldown.remaining) return

  setError(null)

  const email = form.email.trim().toLowerCase()
  const password = form.password
  const name = form.name.trim()
  const workspaceName = form.workspaceName.trim()

  // Registration validation

  if (isRegister && name.length < 2) {
    showValidation('Please enter a valid name.')
    return
  }

  if (isRegister && workspaceName && workspaceName.length < 2) {
    showValidation('Use at least two characters for your workspace name or leave it blank.')
    return
  }

  // Email validation

  if (!email) {
    showValidation('Email address is required.')
    return
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) {
    showValidation('Please enter a valid email address.')
    return
  }

  // Password validation

  if (!password) {
    showValidation('Password is required.')
    return
  }

  if (isRegister && password.length < 8) {
    showValidation(
      'Password must contain at least 8 characters.'
    )
    return
  }

  if (
    isRegister &&
    new TextEncoder().encode(password).length > 72
  ) {
    showValidation('Password must not exceed 72 UTF-8 bytes.')
    return
  }

  inFlight.current = true
  setLoading(true)

  try {
    if (isRegister) {
      const destination=registrationDestination(window.location.search)
      await register({
        name,
        email,
        password,
        ...(workspaceName ? {workspaceName} : {}),
      })

      navigate(destination, {
        replace: true,
      })
    } else {
      const result=await login({email,password})
      if(result.mfaRequired){setChallenge(result.challenge);setForm(f=>({...f,password:''}));return}

      navigate('/dashboard', {
        replace: true,
      })
    }
  } catch (err) {
    const feedback = authFeedback(err, isRegister ? 'register' : 'login')
    setError(feedback)
    if (feedback.retryAfter) cooldown.start(feedback.retryAfter)
  } finally {
    inFlight.current = false
    setLoading(false)
  }
}
const switchMode = () => {
  setMode(isRegister?'login':'register')
  setForm({...form,password:''})
  setShowPassword(false)
  if (!cooldown.remaining) setError(null)
  navigate(isRegister?'/login':'/login?mode=register',{replace:true})
}
return <main className="ga">
  <header><Link to="/" className="ga-logo"><i><TrendingUp/></i>Growbhaya</Link><Theme/></header>
  <div className="ga-grid">
    <aside>
      <span className="ga-tag">Search &amp; AI visibility</span>
      <h1>See what your<br/> customers <em>see.</em></h1>
      <p>Check which questions bring up your business, who else appears and what to improve next.</p>
      <article>
        <div><b><ScanSearch size={17}/> AI mentions</b><small>Sample scan</small></div>
        <strong>12 <small>of 20 answers</small></strong>
        <svg viewBox="0 0 390 105" aria-label="Sample mentions across seven scans" role="img">
          <defs><linearGradient id="gaFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#a889ff" stopOpacity=".45"/><stop offset="1" stopColor="#8555ff" stopOpacity="0"/></linearGradient></defs>
          {[20,55,90].map(y=><path key={y} d={'M0 '+y+'H390'} stroke="currentColor" strokeOpacity=".12" strokeDasharray="4 5"/>)}
          <path d="M5 84L67 52 129 68 193 44 257 28 321 44 385 12V105H5Z" fill="url(#gaFill)"/>
          <path d="M5 84L67 52 129 68 193 44 257 28 321 44 385 12" stroke="#9979ff" strokeWidth="3" strokeLinejoin="round" fill="none"/>
          {[84,52,68,44,28,44,12].map((y,i)=><circle key={i} cy={y} cx={[5,67,129,193,257,321,385][i]} r="4" stroke="#9979ff" strokeWidth="2" fill="var(--paper)"/>)}
        </svg>
        <div><small>First scan</small><small>Latest scan</small></div>
      </article>
    </aside>
    <section>
      <h2>{isRegister?'Create your account':'Welcome back'}</h2>
      <p>{isRegister?'Start your 30-day trial. No card required.':'Sign in to your Growbhaya workspace.'}</p>
      {challenge?<MfaLogin challenge={challenge} onCancel={()=>setChallenge('')}/>:<>
      {isRegister&&<p className="ga-terms">By signing up, you agree to the <Link to="/terms" target="_blank" rel="noopener">Terms</Link> and acknowledge the <Link to="/privacy" target="_blank" rel="noopener">Privacy Policy</Link>.</p>}
      <GoogleAccess key={String(isRegister)} register={isRegister} busy={loading || cooldown.remaining > 0}/>
      <form onSubmit={handleSubmit}>
        {isRegister&&<>
          <label>Full name<input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name" value={form.name} onChange={updateField}/></label>
          <details className="ga-workspace" open={!quickSignup}>
            <summary>Choose a workspace name (optional)</summary>
            <label>Workspace name<input name="workspaceName" minLength={2} maxLength={100} placeholder="Your business or team" value={form.workspaceName} onChange={updateField}/></label>
            <small>Leave blank to use your name. You can set up your business later.</small>
          </details>
        </>}
        <label>Email address<input type="email" required autoComplete="email" name="email" maxLength={254} placeholder="you@company.com" value={form.email} onChange={updateField}/></label>
        <div><div className="ga-between"><label htmlFor="ga-pass">Password</label>{!isRegister&&<Link to="/account/forgot">Forgot password?</Link>}</div>
        <div className="ga-pass"><input id="ga-pass" name="password" required type={showPassword?'text':'password'} autoComplete={isRegister?'new-password':'current-password'} placeholder={isRegister?'At least 8 characters':'Enter your password'} value={form.password} onChange={updateField}/>
        <button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
        <AuthFeedback feedback={error || (cooldown.remaining ? {title: 'Too many attempts', message: 'For your security, please wait before trying again.', tone: 'warning', retryAfter: cooldown.remaining} : null)} remaining={cooldown.remaining}/>
        <button className="ga-submit" disabled={loading || cooldown.remaining > 0}>{loading?'Please wait…':cooldown.remaining?'Try again in '+formatWait(cooldown.remaining):isRegister?'Create account':'Sign in'} <ArrowRight size={17}/></button>
      </form>
      {content.pauseSignup?<p>New registrations are paused.</p>:<footer>{isRegister?'Already have an account?':'New to Growbhaya?'} <button disabled={loading} onClick={switchMode}>{isRegister?'Sign in':'Create account'}</button></footer>}
      </>}
    </section>
  </div>
  <Link className="ga-back" to="/"><ArrowLeft size={15}/> Back to home</Link>
</main>
}


