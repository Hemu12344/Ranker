import { useSite } from '../../siteState'
import { useState } from 'react'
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
const [error, setError] = useState('')
const [challenge,setChallenge]=useState('')

const [form, setForm] = useState({
name: '',
email: '',
password: '',
workspaceName: '',
})

const isRegister = !content.pauseSignup && mode === 'register'

const updateField = (event) => {
  const { name, value } = event.target

  setForm((previous) => ({
    ...previous,
    [name]: value,
  }))

  if (error) {
    setError('')
  }
}

const handleSubmit = async (event) => {
  event.preventDefault()

  if (loading) return

  setError('')

  const email = form.email.trim().toLowerCase()
  const password = form.password
  const name = form.name.trim()
  const workspaceName = form.workspaceName.trim()

  // Registration validation

  if (isRegister && name.length < 2) {
    setError('Please enter a valid name.')
    return
  }

  if (isRegister && !workspaceName) {
    setError('Workspace name is required.')
    return
  }

  // Email validation

  if (!email) {
    setError('Email address is required.')
    return
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) {
    setError('Please enter a valid email address.')
    return
  }

  // Password validation

  if (!password) {
    setError('Password is required.')
    return
  }

  if (isRegister && password.length < 8) {
    setError(
      'Password must contain at least 8 characters.'
    )
    return
  }

  if (
    isRegister &&
    new TextEncoder().encode(password).length > 72
  ) {
    setError('Password must not exceed 72 UTF-8 bytes.')
    return
  }

  setLoading(true)

  try {
    if (isRegister) {
      await register({
        name,
        email,
        password,
        workspaceName,
      })

      navigate('/onboarding', {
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
    const status = err.response?.status
    const serverMessage = err.response?.data?.message

    if (
      err.code === 'ECONNABORTED' ||
      err.code === 'ETIMEDOUT'
    ) {
      setError(
        'Request timed out. Please try again.'
      )
    } else if (status === 401) {
      setError('Invalid email or password.')
    } else if (status === 403) {
      setError(
        serverMessage ||
        'Access denied. Please contact support.'
      )
    } else if (status === 409) {
      setError(
        serverMessage ||
        'An account with this email already exists.'
      )
    } else if (status === 429) {
      setError(
        'Too many attempts. Please try again later.'
      )
    } else if (status >= 500) {
      setError(
        'Server is temporarily unavailable. Please try again.'
      )
    } else if (err.request && !err.response) {
      setError(
        'Unable to connect to Growbhaya. Check your connection.'
      )
    } else {
      setError(
        serverMessage ||
        err.message ||
        'Something went wrong. Please try again.'
      )
    }
  } finally {
    setLoading(false)
  }
}
const switchMode = () => {
  setMode(isRegister?'login':'register')
  setForm({...form,password:''})
  setShowPassword(false)
  setError('')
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
      <GoogleAccess key={String(isRegister)} register={isRegister} busy={loading}/>
      <form onSubmit={handleSubmit}>
        {isRegister&&<>
          <label>Full name<input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name" value={form.name} onChange={updateField}/></label>
          <label>Workspace name<input name="workspaceName" required maxLength={100} placeholder="Your business or team" value={form.workspaceName} onChange={updateField}/></label>
        </>}
        <label>Email address<input type="email" required autoComplete="email" name="email" maxLength={254} placeholder="you@company.com" value={form.email} onChange={updateField}/></label>
        <div><div className="ga-between"><label htmlFor="ga-pass">Password</label>{!isRegister&&<Link to="/account/forgot">Forgot password?</Link>}</div>
        <div className="ga-pass"><input id="ga-pass" name="password" required type={showPassword?'text':'password'} autoComplete={isRegister?'new-password':'current-password'} placeholder={isRegister?'At least 8 characters':'Enter your password'} value={form.password} onChange={updateField}/>
        <button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
        {error&&<p role="alert">{error}</p>}
        <button className="ga-submit" disabled={loading}>{loading?'Please wait…':isRegister?'Create account':'Sign in'} <ArrowRight size={17}/></button>
      </form>
      {content.pauseSignup?<p>New registrations are paused.</p>:<footer>{isRegister?'Already have an account?':'New to Growbhaya?'} <button disabled={loading} onClick={switchMode}>{isRegister?'Sign in':'Create account'}</button></footer>}
      </>}
    </section>
  </div>
  <Link className="ga-back" to="/"><ArrowLeft size={15}/> Back to home</Link>
</main>
}


