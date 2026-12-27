import { useSite } from '../../siteState'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
ArrowRight,
BrainCircuit,
Eye,
EyeOff,
LoaderCircle,
LockKeyhole,
Mail,
UserRound,
Building2,
Sparkles,
AlertCircle,
} from 'lucide-react'
import { useAuth } from '../context/authState'

export default function AuthPage() {
const {content}=useSite()
const navigate = useNavigate()
const { login, register } = useAuth()

const [mode, setMode] = useState(new URLSearchParams(window.location.search).get('mode')==='register'?'register':'login')
const [showPassword, setShowPassword] = useState(false)
const [loading, setLoading] = useState(false)
const [error, setError] = useState('')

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
      await login({
        email,
        password,
      })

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
        'Unable to connect to RankAI. Check your connection.'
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

return (
<main className="min-h-screen bg-[#080b14] text-white">
<div className="grid min-h-screen lg:grid-cols-2">

<section className="relative hidden overflow-hidden border-r border-white/10 bg-[#0c1220] p-12 lg:flex lg:flex-col lg:justify-between">
<div className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
<div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />

<Link to="/" className="relative flex items-center gap-3">
<div className="rounded-xl bg-blue-500 p-2.5">
<BrainCircuit size={25} />
</div>
<span className="text-2xl font-bold tracking-tight">
Rank<span className="text-blue-400">AI</span>
</span>
</Link>

<div className="relative max-w-xl">
<div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-sm text-blue-300">
<Sparkles size={15} />
AI SEO + GEO Intelligence
</div>

<h1 className="text-5xl font-bold leading-tight">
Understand your visibility in the
<span className="text-blue-400"> AI-powered world.</span>
</h1>

<p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
Track how AI platforms discover, mention and recommend your
business. Find opportunities and turn insights into growth.
</p>

<div className="mt-10 grid grid-cols-2 gap-4">
<div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
<BrainCircuit className="mb-3 text-blue-400" size={24} />
<p className="font-semibold">AI Visibility</p>
<p className="mt-1 text-sm text-slate-400">
Understand AI mentions and recommendations.
</p>
</div>

<div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
<ArrowRight className="mb-3 text-violet-400" size={24} />
<p className="font-semibold">Growth Insights</p>
<p className="mt-1 text-sm text-slate-400">
Discover what to improve next.
</p>
</div>
</div>
</div>

<p className="relative text-sm text-slate-500">
© {new Date().getFullYear()} RankAI. All rights reserved.
</p>
</section>

<section className="flex items-center justify-center px-5 py-12 sm:px-10">
<div className="w-full max-w-md">

<Link to="/" className="mb-12 flex items-center gap-3 lg:hidden">
<div className="rounded-xl bg-blue-500 p-2.5">
<BrainCircuit size={23} />
</div>
<span className="text-2xl font-bold">
Rank<span className="text-blue-400">AI</span>
</span>
</Link>

<div className="mb-8">
<p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-400">
{isRegister ? 'Get started' : 'Welcome back'}
</p>

<h2 className="text-3xl font-bold tracking-tight">
{isRegister ? 'Create your account' : 'Sign in to RankAI'}
</h2>

<p className="mt-3 text-sm leading-6 text-slate-400">
{isRegister
? 'Create your workspace and start understanding your AI visibility.'
: 'Access your workspace and continue growing your visibility.'}
</p>
</div>

<div className="mb-7 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
<button
type="button"
onClick={() => {
setMode('login')
setError('')
}}
className={`rounded-lg py-2.5 text-sm font-semibold transition ${
!isRegister
? 'bg-blue-600 text-white'
: 'text-slate-400 hover:text-white'
}`}
>
Sign in
</button>

<button
type="button"
disabled={content.pauseSignup}
onClick={() => {
setMode('register')
setError('')
}}
className={`rounded-lg py-2.5 text-sm font-semibold transition ${
isRegister
? 'bg-blue-600 text-white'
: 'text-slate-400 hover:text-white'
}`}
>
{content.pauseSignup?'Signups paused':'Create account'}
</button>
</div>

<form onSubmit={handleSubmit} noValidate className="space-y-5">

{isRegister && (
<>
<div>
<label className="mb-2 block text-sm font-medium text-slate-300">
Your name
</label>
<div className="relative">
<UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
<input
required
name="name"
value={form.name}
onChange={updateField}
placeholder="Enter your name"
autoComplete="name"
className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3.5 pl-11 pr-4 outline-none transition focus:border-blue-500"
/>
</div>
</div>

<div>
<label className="mb-2 block text-sm font-medium text-slate-300">
Workspace name
</label>
<div className="relative">
<Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
<input
required
name="workspaceName"
value={form.workspaceName}
onChange={updateField}
placeholder="Your company or workspace"
autoComplete="organization"
className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3.5 pl-11 pr-4 outline-none transition focus:border-blue-500"
/>
</div>
</div>
</>
)}

<div>
<label className="mb-2 block text-sm font-medium text-slate-300">
Email address
</label>
<div className="relative">
<Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
<input
required
type="email"
name="email"
value={form.email}
onChange={updateField}
placeholder="you@example.com"
autoComplete="email"
className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3.5 pl-11 pr-4 outline-none transition focus:border-blue-500"
/>
</div>
</div>

<div>
<label className="mb-2 block text-sm font-medium text-slate-300">
Password
</label>
<div className="relative">
<LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
<input
required
type={showPassword ? 'text' : 'password'}
name="password"
value={form.password}
onChange={updateField}
placeholder="Enter your password"
autoComplete={isRegister ? 'new-password' : 'current-password'}
minLength={isRegister ? 8 : undefined}
className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3.5 pl-11 pr-12 outline-none transition focus:border-blue-500"
/>
<button
type="button"
onClick={() => setShowPassword((value) => !value)}
className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
aria-label={showPassword ? 'Hide password' : 'Show password'}
>
{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
</button>
</div>
{isRegister && (
<p className="mt-2 text-xs text-slate-500">
Use at least 8 characters.
</p>
)}
</div>

{error && (
  <div
    role="alert"
    aria-live="assertive"
    className="flex items-start gap-3 rounded-xl
    border border-red-500/30 bg-red-500/10
    px-4 py-3 text-sm text-red-300"
  >
    <AlertCircle
      size={19}
      className="mt-0.5 shrink-0 text-red-400"
    />

    <div>
      <p className="font-semibold">
        {isRegister
          ? 'Registration unsuccessful'
          : 'Sign in unsuccessful'}
      </p>

      <p className="mt-1">
        {error}
      </p>
    </div>
  </div>
)}

<button
type="submit"
disabled={loading}
className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
>
{loading ? (
<>
<LoaderCircle className="animate-spin" size={19} />
Please wait...
</>
) : (
<>
{isRegister ? 'Create account' : 'Sign in'}
<ArrowRight size={18} />
</>
)}
</button>
</form>
{!isRegister&&<Link className="mt-4 block text-center text-sm text-blue-400" to="/account/forgot">Forgot password?</Link>}

<p className="mt-8 text-center text-sm text-slate-500">
By continuing, you agree to use RankAI responsibly.
</p>

<Link
to="/"
className="mt-6 block text-center text-sm text-slate-400 transition hover:text-white"
>
← Back to home
</Link>
</div>
</section>
</div>
</main>
)
}
