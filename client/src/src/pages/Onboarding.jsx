import { mockOnly, defaultProviders } from '../../siteState'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
ArrowLeft,
ArrowRight,
Building2,
Check,
CheckCircle2,
ChevronRight,
Globe2,
MapPin,
Sparkles,
Target,
Zap,
Bot,
Rocket,
LoaderCircle,
} from 'lucide-react'

import api from '../services/api'
import {useAuth} from '../context/authState'
import {saveExperiencePreference} from '../services/experience'
import {DraftPanel} from './SmartProfile'
import {useDrafts,splitItems} from './useDrafts'
import SetupSuggestions from './SetupSuggestions'
import '../css/Onboarding.css'
import './setupLayout.css'

const steps = [
'Welcome',
'Business',
'Services',
'AI providers',
'Complete',
]

function Onboarding() {
const navigate = useNavigate()
const {user,workspace}=useAuth()

const [step, setStep] = useState(0)
const [businessType, setBusinessType] = useState('small')
const [language, setLanguage] = useState('en')
const [goal, setGoal] = useState('customers')
const simple = businessType === 'small'
const saveExperience = () => saveExperiencePreference(user,workspace,{businessType,language,goal,mode:simple?'simple':'advanced'})
const [saving, setSaving] = useState(false)
const [error, setError] = useState('')

const [business, setBusiness] = useState({
name: '',
category: '',
website: '',
country: '',
state: '',
presence: '',
city: '',
area: '',
description: '',
products: '',
targetAudience: '',
services: '',
keywords: '',
})

const ai=useDrafts(business)
const [providers, setProviders] = useState(defaultProviders)

const updateBusiness = (event) => {
const { name, value } = event.target

setBusiness((current) => ({
...current,
[name]: value,
}))

setError('')
}

const toggleProvider = (provider) => {
setProviders((current) =>
current.includes(provider)
? current.filter((item) => item !== provider)
: [...current, provider],
)

setError('')
}

const nextStep = () => {
setError('')

if (step === 1) {
if (
!business.name.trim() ||
!business.category.trim() ||
!business.country.trim() ||
!business.city.trim()
) {
setError(
'Business name, category, country and district / city are required.',
)
return
}
}

if (step === 3 && providers.length === 0) {
setError('Please select at least one AI provider.')
return
}

setStep((current) => simple && current === 1 ? 4 : Math.min(current + 1, 4))
}

const previousStep = () => {
setError('')
setStep((current) => simple && current === 4 ? 1 : Math.max(current - 1, 0))
}

const finishSetup = async () => {
if (saving) return

setError('')

if (
!business.name.trim() ||
!business.category.trim() ||
!business.country.trim() ||
!business.city.trim()
) {
setError(
'Business name, category, country and district / city are required.',
)
setStep(1)
return
}

if (providers.length === 0) {
setError('Please select at least one AI provider.')
setStep(3)
return
}

const toArray = splitItems

setSaving(true)

try {
await api.post('/businesses', {
name: business.name.trim(),
category: business.category.trim(),
website: business.website.trim(),
city: business.city.trim(),
area: business.area.trim(),
description: business.description.trim(),
services: toArray(business.services),
products: toArray(business.products),
targetAudience: business.targetAudience.trim(),
keywords: toArray(business.keywords),
country: business.country.trim(),
state: business.state.trim(),
})

if(!mockOnly)localStorage.setItem('rankai_providers',providers.join(','))
await saveExperience().catch(()=>{})
localStorage.removeItem('rankai_onboarding_pending')

navigate('/dashboard', { replace: true })
} catch (err) {
console.error(
'Onboarding business save failed:',
err.response?.data || err.message,
)

setError(
err.response?.data?.message ||
'Unable to save your business. Please try again.',
)
} finally {
setSaving(false)
}
}

const skipSetup = async () => {
if (saving) return
setSaving(true)
await saveExperience().catch(()=>{})
localStorage.removeItem('rankai_onboarding_pending')
navigate('/dashboard', { replace: true })
}

const displayedSteps = simple ? [0,1,4] : [0,1,2,3,4]
const displayIndex=displayedSteps.indexOf(step)
const progress = ((displayIndex + 1) / displayedSteps.length) * 100

return (
<main className="onboarding-page gv-setup">
<div className="onboarding-ambient onboarding-ambient-one" />
<div className="onboarding-ambient onboarding-ambient-two" />

<header className="onboarding-header">
<div className="onboarding-brand">
<div className="onboarding-brand-icon">
<Sparkles size={22} />
</div>

<span>
Grow<span>bhaya</span>
</span>
</div>

<div className="onboarding-header-label">
ACCOUNT SETUP
</div>
</header>

<div className="onboarding-container">
<div className="onboarding-progress">
<div className="onboarding-progress-top">
<span>Getting started</span>
<span>
Step {displayIndex + 1} of {displayedSteps.length}
</span>
</div>

<div className="onboarding-progress-track">
<div
className="onboarding-progress-fill"
style={{ width: `${progress}%` }}
/>
</div>

<div className="onboarding-step-labels">
{displayedSteps.map(index => (

<span
key={steps[index]}
className={index <= step ? 'completed' : ''}
>
{steps[index]}
</span>
))}
</div>
</div>

<section className="onboarding-card">
{step === 0 && (
<div className="onboarding-welcome">
<div className="onboarding-hero-icon">
<Sparkles size={35} />
</div>

<div className="onboarding-eyebrow">
YOUR AI VISIBILITY JOURNEY STARTS HERE
</div>

<h1>
Welcome to <span>Growbhaya.</span>
</h1>

<p className="onboarding-description">
Let's set up your workspace so you can understand
how AI assistants discover, describe and recommend
your business.
</p>

<div className="onboarding-form-grid single" style={{textAlign:"left"}}>
<label className="onboarding-field full"><span>Business type</span><select value={businessType} onChange={e=>setBusinessType(e.target.value)}><option value="small">Small / local business</option><option value="medium">Growing business</option><option value="large">Large company</option><option value="agency">Marketing agency</option></select></label>
<label className="onboarding-field full"><span>Preferred language</span><select value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option></select></label>
<label className="onboarding-field full"><span>Main goal</span><select value={goal} onChange={e=>setGoal(e.target.value)}><option value="customers">Get more customers</option><option value="sales">Increase sales</option><option value="visibility">Improve online visibility</option><option value="marketing">Automate marketing</option></select></label>
<p>{simple ? "Quick setup · Simple experience" : "Detailed setup · Advanced experience"}</p>
</div>
<div className="onboarding-benefits">
<div>
<Target size={19} />
<span>
<strong>Track AI visibility</strong>
<small>
Understand when your business gets mentioned.
</small>
</span>
</div>

<div>
<Building2 size={19} />
<span>
<strong>Discover competitors</strong>
<small>
See which businesses appear alongside yours.
</small>
</span>
</div>

<div>
<Zap size={19} />
<span>
<strong>Find growth opportunities</strong>
<small>
Turn insights into actionable improvements.
</small>
</span>
</div>
</div>
</div>
)}

{step === 1 && (
<div className="onboarding-form-step">
<div className="onboarding-step-icon">
<Building2 size={23} />
</div>

<div className="onboarding-eyebrow">
BUSINESS PROFILE
</div>

<h1>Tell us about your business.</h1>

<p className="onboarding-description">
Enter the name and location your customers know.
</p>


<div className="onboarding-form-grid">
<label className="onboarding-field full">
<span>Business name *</span>
<input
name="name"
value={business.name}
onChange={updateBusiness}
placeholder="Enter your business name"
required
/>
</label>

<div className="gv-field-group">
<label className="onboarding-field full">
<span>Business category *</span>
<input
name="category"
value={business.category}
onChange={updateBusiness}
placeholder="Enter your business category"
required
/>
</label>
<DraftPanel field="category" business={business} setBusiness={setBusiness} ai={ai} />
</div>

<label className="onboarding-field full">
<span>Website (optional)</span>
<input
name="website"
value={business.website}
onChange={updateBusiness}
placeholder="https://example.com"
/>
</label>

<SetupSuggestions business={business} setBusiness={setBusiness} />
{business.name.trim()&&business.city.trim()&&<div className="gv-lookup"><span>Already online? Check your business name and location.</span><a target="_blank" rel="noreferrer" href={'https://www.google.com/search?q='+encodeURIComponent([business.name,business.city,business.state,business.country].filter(Boolean).join(' '))}>Search on Google ↗</a></div>}


<div className="gv-field-group">
<label className="onboarding-field full">
<span>Business description</span>
<textarea
name="description"
value={business.description}
onChange={updateBusiness}
placeholder="Describe your business and what makes it useful to customers..."
rows={3}
/>
</label>
<DraftPanel field="description" business={business} setBusiness={setBusiness} ai={ai} />
</div>
</div>
</div>
)}

{step === 2 && (
<div className="onboarding-form-step">
<div className="onboarding-step-icon">
<Target size={23} />
</div>

<div className="onboarding-eyebrow">
STEP 03 · SERVICES & KEYWORDS
</div>

<h1>What do you offer?</h1>

<p className="onboarding-description">
Help Growbhaya understand what customers might ask AI
assistants when searching for your services.
</p>

<div className="onboarding-form-grid single">

<div className="gv-field-group">
<label className="onboarding-field full">
<span>Products (optional)</span>
<textarea name="products" value={business.products} onChange={updateBusiness} rows={2} placeholder="Separate products with commas" />
</label>
<DraftPanel field="products" business={business} setBusiness={setBusiness} ai={ai} />
</div>
<div className="gv-field-group">
<label className="onboarding-field full">
<span>Target audience (optional)</span>
<input name="targetAudience" value={business.targetAudience} onChange={updateBusiness} placeholder="Who do you serve?" />
</label>
<DraftPanel field="targetAudience" business={business} setBusiness={setBusiness} ai={ai} />
</div>
<div className="gv-field-group">
<label className="onboarding-field full">
<span>Services offered</span>
<textarea
name="services"
value={business.services}
onChange={updateBusiness}
placeholder="Enter services separated by commas"
rows={4}
/>

</label>
<DraftPanel field="services" business={business} setBusiness={setBusiness} ai={ai} />
</div>

<div className="gv-field-group">
<label className="onboarding-field full">
<span>Target keywords</span>
<textarea
name="keywords"
value={business.keywords}
onChange={updateBusiness}
placeholder="Enter keywords separated by commas"
rows={4}
/>

</label>
<DraftPanel field="keywords" business={business} setBusiness={setBusiness} ai={ai} />
</div>
</div>

<div className="onboarding-tip">
<Sparkles size={17} />
<span>
More relevant business information can help generate
better customer-intent prompts.
</span>
</div>
</div>
)}

{step === 3 && (
<div className="onboarding-form-step">
<div className="onboarding-step-icon">
<Bot size={23} />
</div>

<div className="onboarding-eyebrow">
STEP 04 · AI CONFIGURATION
</div>

<h1>Choose your AI providers.</h1>

<p className="onboarding-description">
Select the providers you want to use for your AI
visibility scans.
</p>

{mockOnly?<div>Mock AI · simulated development data</div>:<div className="onboarding-provider-list">
<button
type="button"
className={`onboarding-provider ${
providers.includes('gemini') ? 'selected' : ''
}`}
onClick={() => toggleProvider('gemini')}
>
<div className="onboarding-provider-logo gemini-logo">
G
</div>

<div>
<strong>Google Gemini</strong>
<small>
AI-powered business discovery analysis
</small>
</div>

<span className="onboarding-provider-check">
{providers.includes('gemini') && (
<Check size={16} />
)}
</span>
</button>

<button
type="button"
className={`onboarding-provider ${
providers.includes('openai') ? 'selected' : ''
}`}
onClick={() => toggleProvider('openai')}
>
<div className="onboarding-provider-logo openai-logo">
<Bot size={21} />
</div>

<div>
<strong>OpenAI</strong>
<small>
AI-powered search response analysis
</small>
</div>

<span className="onboarding-provider-check">
{providers.includes('openai') && (
<Check size={16} />
)}
</span>
</button>
</div>}

<div className="onboarding-tip">
<Globe2 size={17} />
<span>
Actual provider availability depends on backend
configuration and valid API credentials.
</span>
</div>
</div>
)}

{step === 4 && (
<div className="onboarding-complete">
<div className="onboarding-complete-icon">
<CheckCircle2 size={42} />
</div>

<div className="onboarding-eyebrow">
SETUP READY
</div>

<h1>You're ready to explore Growbhaya.</h1>

<p className="onboarding-description">
Review your business information and complete setup.
Your business profile will be saved to your workspace.
</p>

<div className="onboarding-summary">
<div>
<Building2 size={17} />
<span>Business</span>
<strong>{business.name || 'Not entered'}</strong>
</div>

<div>
<MapPin size={17} />
<span>Location</span>
<strong>
{[business.area, business.city, business.state, business.country]
.filter(Boolean)
.join(', ') || 'Not entered'}
</strong>
</div>

<div>
<Bot size={17} />
<span>Selected providers</span>
<strong>
{simple ? 'Automatic configuration' : providers.length ? providers.join(', ') : 'None selected'}
</strong>
</div>
</div>

<div className="onboarding-tip">
<Rocket size={17} />
<span>
Your business profile will be saved before opening
the dashboard. Provider preferences and automatic
scan launch will be integrated separately.
</span>
</div>
</div>
)}

{error && (
<div
className="onboarding-error"
role="alert"
style={{
marginTop: '16px',
padding: '12px 14px',
borderRadius: '10px',
color: '#fca5a5',
background: 'rgba(239, 68, 68, 0.10)',
border: '1px solid rgba(239, 68, 68, 0.25)',
fontSize: '14px',
}}
>
{error}
</div>
)}

<div className="onboarding-actions">
{step > 0 ? (
<button
type="button"
className="onboarding-back-button"
onClick={previousStep}
disabled={saving}
>
<ArrowLeft size={17} />
Back
</button>
) : (
<button
type="button"
className="onboarding-back-button"
onClick={skipSetup}
disabled={saving}
>
Skip setup
</button>
)}

{step < 4 ? (
<button
type="button"
className="onboarding-next-button"
onClick={nextStep}
disabled={
(step === 1 &&
(!business.name.trim() ||
!business.category.trim() ||
!business.country.trim() ||
!business.city.trim())) ||
(step === 3 && providers.length === 0) ||
saving
}
>
{step === 0 ? "Let's begin" : 'Continue'}
<ArrowRight size={17} />
</button>
) : (
<button
type="button"
className="onboarding-next-button"
onClick={finishSetup}
disabled={saving}
>
{saving ? 'Saving business...' : 'Complete Setup'}

{saving ? (
<LoaderCircle
size={18}
className="animate-spin"
/>
) : (
<ChevronRight size={17} />
)}
</button>
)}
</div>
</section>

<p className="onboarding-footer">
Growbhaya · AI SEO + GEO Complete Platform
</p>
</div>
</main>
)
}

export default Onboarding