import { scheduleEffect } from './scheduleEffect.js'
import Verify from './Verify'
import './upgrade.css'
const Rankings=lazy(()=>import('./Rankings'))
import Account,{VerifyEmail} from './Account'
import Landing, { Theme } from './src/Site'
import { useSite, mockOnly, defaultProviders } from './siteState'
const Owner=lazy(()=>import('./Owner'))
import WorkspaceSwitcher from './src/components/WorkspaceSwitcher'
import { useEffect, useState, lazy, Suspense } from 'react'

import {
Navigate,
Routes,
Route,
Link,
useLocation,
Outlet,
useNavigate,
} from 'react-router-dom'

import {
Activity,
ArrowUpRight,
BrainCircuit,
Building2,
Check,
ChevronRight,
CircleHelp,
Command,
Gauge,
LayoutDashboard,
LoaderCircle,
Plus,
Search,
Sparkles,
Zap,
Menu,
X,
Globe2,
ScanSearch,
Bot,
RefreshCw,
LogOut,
BarChart3,
ListChecks,
FileText,
Settings,
Users,
Bell,
Workflow,
} from 'lucide-react'

import AuthPage from './src/pages/AuthPage'
import AuthGuard from './src/components/AuthGaurd'
import { useAuth } from './src/context/authState'

import api from './src/services/api'

const Intelligence=lazy(()=>import('./src/pages/Intelligence'))
const AdvancedTools=lazy(()=>import('./src/pages/AdvancedTools'))
const Recommendation=lazy(()=>import('./src/pages/Recommendations'))
const Analytics=lazy(()=>import('./src/pages/Analytics'))
const ScanDetails=lazy(()=>import('./src/pages/scanDetails'))
const Reports=lazy(()=>import('./src/pages/Reports'))
const SettingsPage=lazy(()=>import('./src/pages/Settings'))
const TeamMembers=lazy(()=>import('./src/pages/TeamMembers'))
const Subscription=lazy(()=>import('./src/pages/Subscription'))
const Notifications=lazy(()=>import('./src/pages/Notifications'))
const Onboarding=lazy(()=>import('./src/pages/Onboarding'))
const AcceptInvitation=lazy(()=>import('./src/pages/AcceptInvitation'))
const WorkspaceManagement=lazy(()=>import('./src/pages/WorkspaceManagement'))

const cn = (...classes) => classes.filter(Boolean).join(' ')

// BRAND

function Brand({ large = false }) {
return (
<Link to="/" className="flex items-center gap-3">
<div className="brand-mark">
<BrainCircuit size={large ? 25 : 21} />
</div>

<span
className={cn(
'font-bold tracking-tight',
large ? 'text-2xl' : 'text-xl',
)}
>
Rank<span className="text-violet-400">AI</span>
</span>
</Link>
)
}

// LANDING PAGE

// DASHBOARD NAVIGATION

const navItems = [
{label:'Search rankings',path:'/dashboard/search',icon:Globe2},
{label:'Owner dashboard',path:'/dashboard/platform',icon:Settings},
{label:'Research workspace',path:'/dashboard/intelligence',icon:ScanSearch},
{label:'Growth tools',path:'/dashboard/tools',icon:Sparkles},
{
label: 'Overview',
path: '/dashboard',
icon: LayoutDashboard,
},
{
label: 'Businesses',
path: '/dashboard/businesses',
icon: Building2,
},
{
label: 'AI scans',
path: '/dashboard/scans',
icon: ScanSearch,
},
{
label: 'Analytics',
path: '/dashboard/analytics',
icon:BarChart3,
},
{
label: 'Recommendations',
path: '/dashboard/recommendations',
icon:ListChecks,
},
{
label: 'Reports',
path: '/dashboard/reports',
icon:FileText,
},
{
label: 'Settings',
path: '/dashboard/settings',
icon:Settings,
},
{
label: 'Team Members',
path: '/dashboard/team',
icon:Users,
},
{
label: 'Subscription & Billing',
path: '/dashboard/subscription',
icon:Users,
},
{
label: 'Notifications',
path: '/dashboard/notifications',
icon:Bell,
},
{
label: 'Workspace',
path: '/dashboard/workspace',
icon:Workflow,
},
]

function Sidebar({ mobileOpen, setMobileOpen }) {
const location = useLocation()
const navigate = useNavigate()

const { user, workspace, logout } = useAuth()

const {content}=useSite()
const displayName =
user?.name || user?.email || 'Account'

const workspaceName =
workspace?.name ||
workspace?.workspaceName ||
'My Workspace'

const handleLogout = () => {
logout()
navigate('/login', { replace: true })
}

return (
<>
{mobileOpen && (
<button
className="mobile-backdrop"
onClick={() => setMobileOpen(false)}
aria-label="Close navigation"
/>
)}

<aside className={cn('sidebar', mobileOpen && 'sidebar-open')}>
<div className="sidebar-brand">
<Brand />

<button
className="mobile-close"
onClick={() => setMobileOpen(false)}
aria-label="Close menu"
>
<X />
</button>
</div>

<div className="workspace-label">WORKSPACE</div>
<WorkspaceSwitcher/>

<nav className="sidebar-nav">
{navItems.filter(({path})=>{
 if(path==='/dashboard/platform')return user?.platformRole==='super_admin'
 if(content.pages[path.split('/')[2]]?.hidden && user?.platformRole!=='super_admin')return false
 if(user?.workspaceRole==='client_viewer')return ['/dashboard','/dashboard/reports','/dashboard/analytics','/dashboard/settings','/dashboard/workspace'].includes(path)
 if(path==='/dashboard/team')return ['owner','admin'].includes(user?.workspaceRole)
 return true
}).map(({ label, path, icon: Icon }) => (
<Link
key={path}
to={path==='/dashboard/platform'?'/owner':path}
onClick={() => setMobileOpen(false)}
className={cn(
'sidebar-link',
(location.pathname===path||(path!=='/dashboard'&&location.pathname.startsWith(path+'/')))&&'active',
)}
>
<Icon size={18} />
{content.pages[path.split('/')[2]||'overview']?.title||label}

{location.pathname === path && (
<span className="active-indicator" />
)}
</Link>
))}
</nav>

<div className="sidebar-bottom">
<div className="sidebar-help">
<div className="help-icon">
<CircleHelp size={18} />
</div>

<b>Need a hand?</b>
<span>Explore your AI visibility workspace.</span>
</div>

<Link to="/" className="sidebar-link">
<Globe2 size={18} />
Visit website
</Link>

<div className="profile-row">
<div className="avatar">
{displayName.charAt(0).toUpperCase()}
</div>

<div className="min-w-0 flex-1">
<b className="block truncate">{workspaceName}</b>
<small className="block truncate">{displayName}</small>
</div>

<button
type="button"
onClick={handleLogout}
title="Logout"
aria-label="Logout"
className="text-slate-400 transition hover:text-red-400"
>
<LogOut size={18} />
</button>
</div>
</div>
</aside>
</>
)
}

// DASHBOARD LAYOUT

function DashboardLayout() {
const [mobileOpen, setMobileOpen] = useState(false)
const location = useLocation()
const { user, workspace } = useAuth()

const {content}=useSite()
const key=location.pathname.includes('/scans/')?'scanDetails':location.pathname.split('/')[2]?.toLowerCase()||'overview'
const cfg=content.pages[key]||{}
const blocked=(content.maintenance||cfg.hidden)&&user?.platformRole!=='super_admin'
const title = cfg.title||
navItems.find((item) => item.path === location.pathname)?.label ||
(location.pathname.includes('/scans/')
? 'Scan report'
: 'Workspace')

return (
<div className="app-shell">
<Sidebar
mobileOpen={mobileOpen}
setMobileOpen={setMobileOpen}
/>

<main className="main-panel">
<header className="topbar">
<button
className="mobile-menu"
onClick={() => setMobileOpen(true)}
aria-label="Open menu"
>
<Menu />
</button>

<div>
<span className="breadcrumb">
{workspace?.name || 'WORKSPACE'} /
</span>
<b>{title}</b>
</div>

<div className="topbar-right">
<Theme/>
<div
className="avatar"
title={user?.name || user?.email || 'Account'}
>
{(user?.name || user?.email || 'U')
.charAt(0)
.toUpperCase()}
</div>
</div>
</header>

<div className="page-content">
{(content.announcement||cfg.note)&&<div className="announcement">{[content.announcement,cfg.note].filter(Boolean).join(' · ')}</div>}
{blocked?<section className="surfaceV"><h2>{content.maintenance?'Maintenance in progress':'Page unavailable'}</h2><Link to="/">Back to home</Link></section>:<Outlet />}
</div>
</main>
</div>
)
}

// REUSABLE COMPONENTS

function PageHeading({ eyebrow, title, description, action }) {
return (
<div className="page-heading">
<div>
<div className="eyebrow">{eyebrow}</div>
<h1>{title}</h1>
<p>{description}</p>
</div>

{action}
</div>
)
}

function MetricCard({ icon: Icon, label, value, note, tone }) {
return (
<article className="metric-card">
<div className="metric-top">
<span>{label}</span>

<div className={`metric-icon ${tone}`}>
<Icon size={19} />
</div>
</div>

<div className="metric-value">{value}</div>
<div className="metric-note">{note}</div>
</article>
)
}

function BusinessRow({ business }) {
return (
<div className="business-row">
<div className="business-avatar">
<Building2 size={19} />
</div>

<div className="business-info">
<b>{business.name}</b>
<span>
{business.category || 'Uncategorised'}
{' · '}
{business.city || 'Location not set'}
{business.area ? ` · ${business.area}` : ''}
</span>
</div>

<span
className={cn(
'business-status',
business.isActive === false && 'inactive',
)}
>
{business.isActive === false ? 'Inactive' : 'Active'}
</span>

<ChevronRight size={17} className="muted-icon" />
</div>
)
}

function Loading() {
return (
<div className="loading-state">
<LoaderCircle className="spin" size={22} />
Loading workspace data...
</div>
)
}

function EmptyState({ icon: Icon, title, text }) {
return (
<div className="empty-state">
<div className="empty-icon">
<Icon size={24} />
</div>

<b>{title}</b>
<p>{text}</p>
</div>
)
}

// OVERVIEW PAGE

function Overview() {
const { user, workspace } = useAuth()

const [businesses, setBusinesses] = useState([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')

const loadBusinesses = async () => {
setLoading(true)
setError('')

try {
const res = await api.get('/businesses')
setBusinesses(res.data.data || [])
} catch {
setError(
'Could not load businesses. Check that the backend is running.',
)
} finally {
setLoading(false)
}
}

useEffect(() => {
let ignore = false

const fetchBusinesses = async () => {
try {
const res = await api.get('/businesses')

if (!ignore) {
setBusinesses(res.data.data || [])
}
} catch {
if (!ignore) {
setError('Could not load businesses. Check backend connection.')
}
} finally {
if (!ignore) setLoading(false)
}
}

fetchBusinesses()

return () => {
ignore = true
}
}, [])

const [summary,updateSummary]=useState()
useEffect(()=>{let active=true;api.get('/insights').then(r=>{if(active)updateSummary(r.data)}).catch(()=>{});return()=>{active=false}},[])
const activeCount = businesses.filter(
(business) => business.isActive !== false,
).length

return (
<>
<PageHeading
eyebrow={workspace?.name || 'YOUR INTELLIGENCE HUB'}
title={`Welcome, ${user?.name?.split(' ')[0] || 'there'}.`}
description="Here's an overview of the businesses in your workspace."
action={
<Link
to="/dashboard/businesses"
className="primary-button"
>
<Plus size={17} />
Add business
</Link>
}
/>

{error && (
<div className="error-banner">
{error}
<button onClick={loadBusinesses}>
<RefreshCw size={14} />
Retry
</button>
</div>
)}

<div className="metric-grid">
<MetricCard
icon={Building2}
label="Total businesses"
value={loading ? '—' : businesses.length}
note="Registered in workspace"
tone="violet"
/>

<MetricCard
icon={Activity}
label="Active businesses"
value={loading ? '—' : activeCount}
note="Currently enabled"
tone="blue"
/>

<MetricCard
icon={Bot}
label="AI answers"
value={summary?.answers??"—"}
note="Last 30 days · excludes mock"
tone="cyan"
/>

<MetricCard
icon={Gauge}
label="Brand mentions"
value={summary?.mentions??"—"}
note="In successful answers · 30 days"
tone="pink"
/>
</div>

{summary?.answers>0&&<section className="surfaceV"><div className="spread"><h2>Mentions by provider</h2><Link to="/dashboard/analytics">Analytics →</Link></div>{summary.providers.map(r=><div key={r._id}><p>{r._id} · {r.mentions} / {r.answers} answers · {r.grounded} with search evidence</p><progress value={r.mentions} max={r.answers} style={{width:'100%',accentColor:'var(--accent)'}}/></div>)}</section>}
<div className="content-grid">
<section className="surface-card business-panel">
<div className="section-heading">
<div>
<h2>Your businesses</h2>
<p>Manage the businesses you want to track.</p>
</div>

<Link
to="/dashboard/businesses"
className="text-link"
>
View all <ArrowUpRight size={15} />
</Link>
</div>

{loading ? (
<Loading />
) : businesses.length === 0 ? (
<EmptyState
icon={Building2}
title="Your workspace is waiting"
text="Add your first business to start exploring AI visibility."
/>
) : (
businesses.slice(0, 5).map((business) => (
<BusinessRow
key={business._id}
business={business}
/>
))
)}
</section>

<section className="surface-card insight-panel">
<div className="insight-art">
<div className="insight-orb">
<Sparkles size={30} />
</div>
</div>

<div className="eyebrow">THE NEXT STEP</div>
<h2>Make your business discoverable.</h2>

<p>
Add your services and keywords, then run a scan to
understand how selected AI models respond to customer
questions.
</p>

<Link
to="/dashboard/businesses"
className="secondary-button full-button"
>
Set up a business
<ChevronRight size={16} />
</Link>
</section>
</div>
</>
)
}

// BUSINESSES PAGE

function Businesses() {
const { user }=useAuth()
const canEdit=['owner','admin','agency_manager'].includes(user?.workspaceRole)
const [editing,setEditing]=useState(null)
const [businesses, setBusinesses] = useState([])
const [loading, setLoading] = useState(true)
const [showForm, setShowForm] = useState(false)
const [saving, setSaving] = useState(false)
const [message, setMessage] = useState('')
const [error, setError] = useState('')

const [form, setForm] = useState({
name: '',
category: '',
city: '',
area: '',
website: '',
description: '',
services: '',
keywords: '',
aliases: '',
products: '', state: '', country: 'India', targetAudience: '', serviceAreas: '', googleBusinessUrl: '',
})

const load = async () => {
setError('')

try {
const res = await api.get('/businesses')
setBusinesses(res.data.data || [])
} catch {
setError('Unable to load businesses. Check backend connection.')
} finally {
setLoading(false)
}
}

useEffect(() => {
let ignore = false

const fetchBusinesses = async () => {
try {
const res = await api.get('/businesses')

if (!ignore) {
setBusinesses(res.data.data || [])
}
} catch {
if (!ignore) {
setError('Unable to load businesses. Check backend connection.')
}
} finally {
if (!ignore) setLoading(false)
}
}

fetchBusinesses()

return () => {
ignore = true
}
}, [])

const update = (event) => {
const { name, value } = event.target

setForm((current) => ({
...current,
[name]: value,
}))
}

const submit = async (event) => {
event.preventDefault()

setSaving(true)
setError('')
setMessage('')

try {
const payload = {
name: form.name,
category: form.category,
city: form.city,
area: form.area,
website: form.website,
description: form.description,

services: form.services
.split(',')
.map((value) => value.trim())
.filter(Boolean),

keywords: form.keywords
.split(',')
.map((value) => value.trim())
.filter(Boolean),

aliases: form.aliases.split(',').map(value=>value.trim()).filter(Boolean),
products: form.products.split(',').map(value=>value.trim()).filter(Boolean),
serviceAreas:form.serviceAreas.split(',').map(value=>value.trim()).filter(Boolean),
state:form.state,country:form.country,targetAudience:form.targetAudience,googleBusinessUrl:form.googleBusinessUrl,
}
if(editing)await api.patch('/businesses/'+editing,payload)
else await api.post('/businesses',payload)
setEditing(null)

setForm({
name: '',
category: '',
city: '',
area: '',
website: '',
description: '',
services: '',
keywords: '',
aliases: '',
products: '', state: '', country: 'India', targetAudience: '', serviceAreas: '', googleBusinessUrl: '',
})

setShowForm(false)
setMessage(editing?'Business updated successfully.':'Business added successfully.')

await load()
} catch (err) {
setError(
err.response?.data?.message ||
'Business could not be created.',
)
} finally {
setSaving(false)
}
}

return (
<>
<PageHeading
eyebrow="BUSINESS MANAGEMENT"
title="Your businesses"
description="Add and manage every business you want to monitor across AI assistants."
action={canEdit &&
<button
className="primary-button"
onClick={() => {setEditing(null);setForm({name:'',category:'',city:'',area:'',website:'',description:'',services:'',keywords:'',aliases:'',products:'',state:'',country:'India',targetAudience:'',serviceAreas:'',googleBusinessUrl:''});setShowForm(value=>!value)}}
>
<Plus size={17} />
Add business
</button>
}
/>

{message && (
<div className="success-banner">
<Check size={16} />
{message}
</div>
)}

{error && <div className="error-banner">{error}</div>}

{showForm && (
<form onSubmit={submit} className="surface-card form-card">
<div className="section-heading">
<div>
<h2>{editing?'Edit business':'Register a business'}</h2>
<p>
Enter the details RankAI will use to generate
relevant AI search prompts.
</p>
</div>

<button
type="button"
className="icon-button"
onClick={() => setShowForm(false)}
aria-label="Close form"
>
<X size={18} />
</button>
</div>

<div className="form-grid">
{[
['name', 'Business name', 'Business name', true],
['category', 'Category', 'Business category', true],
['city', 'City', 'City', true],
['state','State','State',false],
['country','Country','Country',false],
['serviceAreas','Service areas','Comma-separated cities or areas',false],
['products','Products','Comma-separated products',false],
['targetAudience','Target audience','Customer segments',false],
['googleBusinessUrl','Business listing URL','https://...',false],
['area', 'Area / locality', 'Area or locality', false],
['website', 'Website', 'https://example.com', false],
['aliases', 'Alternative names', 'Comma-separated names', false],
['services', 'Services', 'Comma-separated services', false],
['keywords', 'Target keywords', 'Comma-separated keywords', false],
].map(([name, label, placeholder, required]) => (
<label className="field" key={name}>
<span>
{label}
{required && <i> *</i>}
</span>

<input
name={name}
value={form[name]}
onChange={update}
placeholder={placeholder}
required={required}
/>
</label>
))}

<label className="field full-field">
<span>Business description</span>

<textarea
name="description"
value={form.description}
onChange={update}
placeholder="Briefly describe what this business offers..."
rows="3"
/>
</label>
</div>

<div className="form-actions">
<button
type="button"
className="secondary-button"
onClick={() => setShowForm(false)}
>
Cancel
</button>

<button className="primary-button" disabled={saving}>
{saving ? (
<LoaderCircle className="spin" size={17} />
) : (
<Plus size={17} />
)}
{editing?'Save business':'Create business'}
</button>
</div>
</form>
)}

<section className="surface-card">
<div className="section-heading">
<div>
<h2>Business directory</h2>
<p>{businesses.length} registered businesses</p>
</div>

<div className="mini-search">
<Search size={16} />
<span>All businesses</span>
</div>
</div>

{loading ? (
<Loading />
) : businesses.length ? (
businesses.map((business) => (
<div key={business._id} className="business-edit-row"><BusinessRow business={business}/>{canEdit&&<div className="flex gap-2 flex-wrap"><button className="secondary-button" onClick={()=>{setEditing(business._id);setForm(Object.fromEntries(['name','category','city','area','website','description','services','keywords','aliases','products','state','country','targetAudience','serviceAreas','googleBusinessUrl'].map(key=>[key,Array.isArray(business[key])?business[key].join(', '):business[key]||''])));setShowForm(true);window.scrollTo({top:0,behavior:'smooth'})}}>Edit</button><button className="secondary-button" disabled={saving} onClick={async()=>{setSaving(true);try{await api.patch('/businesses/'+business._id,{isActive:business.isActive===false});await load();setMessage('Business status updated.')}catch(e){setError(e.response?.data?.message||'Could not update business.')}finally{setSaving(false)}}}>{business.isActive===false?'Restore':'Archive'}</button></div>}</div>
))
) : (
<EmptyState
icon={Building2}
title="No businesses yet"
text="Create your first business to start an AI visibility scan."
/>
)}
</section>
</>
)
}

// SCAN HISTORY PAGE

function ScanHistory() {
const [businesses, setBusinesses] = useState([])
const [scans, setScans] = useState([])
const [selected, setSelected] = useState('')
const [providers, setProviders] = useState(defaultProviders)

const [loading, setLoading] = useState(true)
const [running, setRunning] = useState(false)
const [error, setError] = useState('')
const [notice, setNotice] = useState('')

const loadScans = async (businessId) => {
if (!businessId) {
setScans([])
return
}

try {
const res = await api.get(
`/scans/business/${businessId}`,
)

setScans(res.data.data || [])
} catch {
setError('Could not load scan history.')
}
}

useEffect(() => {
let ignore = false

const fetchBusinesses = async () => {
try {
const res = await api.get('/businesses',{params:{status:'active',limit:100}})
const list = res.data.data || []

if (!ignore) {
setBusinesses(list)
setSelected(list[0]?._id || '')
}
} catch {
if (!ignore) {
setError('Could not load businesses.')
}
} finally {
if (!ignore) setLoading(false)
}
}

fetchBusinesses()

return () => {
ignore = true
}
}, [])

useEffect(() => scheduleEffect(() => {
let ignore = false

if (!selected) {
setScans([])
return
}

const fetchScans = async () => {
try {
const res = await api.get(
`/scans/business/${selected}`,
)

if (!ignore) {
setScans(res.data.data || [])
}
} catch {
if (!ignore) {
setError('Could not load scan history.')
}
}
}

fetchScans()

return () => {
ignore = true
}
}), [selected])

useEffect(()=>{
 if(!selected||!scans.some(s=>s.status==='running'))return
 const timer=setInterval(()=>loadScans(selected),5000)
 return()=>clearInterval(timer)
},[selected,scans])
const toggleProvider = (provider) => {
setProviders((current) =>
current.includes(provider)
? current.filter((item) => item !== provider)
: [...current, provider],
)
}

const startScan = async () => {
if (!selected || !providers.length) return

setRunning(true)
setError('')
setNotice('')

try {
const created = await api.post('/scans', {
businessId: selected,
providers,
})

const scanId = created.data.data?._id

if (!scanId) {
throw new Error('Scan ID was not returned by the server.')
}

setNotice('Scan created. Starting selected AI providers...')

await api.post(`/scans/${scanId}/run`)

setNotice(
'Scan request accepted. Results will appear when processing is complete.',
)

await loadScans(selected)
} catch (err) {
setError(
err.response?.data?.message ||
err.message ||
'Scan could not be started. Check backend logs and provider access.',
)

await loadScans(selected)
} finally {
setRunning(false)
}
}

return (
<>
<PageHeading
eyebrow="AI VISIBILITY MONITORING"
title="AI scan center"
description="Choose a business and run customer-intent prompts across selected AI providers."
/>

{error && <div className="error-banner">{error}</div>}

{notice && (
<div className="success-banner">
<Check size={16} />
{notice}
</div>
)}

<section className="surface-card scan-launch">
<div className="section-heading">
<div>
<h2>Launch a new scan</h2>
<p>One scan can test multiple AI providers.</p>
</div>

<div className="launch-icon">
<Zap size={22} />
</div>
</div>

<label className="field">
<span>Select business</span>

<select
value={selected}
onChange={(event) => setSelected(event.target.value)}
>
<option value="">Choose a business</option>

{businesses.map((business) => (
<option key={business._id} value={business._id}>
{business.name} — {business.city}
</option>
))}
</select>
</label>

<div className="provider-label">AI PROVIDERS</div>

<div className="provider-grid">
{(mockOnly?[['mock','Mock AI','Simulated answers only','M']]:[
['openai', 'OpenAI', 'OpenAI model', 'O'],
['gemini', 'Gemini', 'Google AI model', 'G'],
]).map(([id, name, detail, letter]) => (
<button
key={id}
type="button"
className={cn(
'provider-choice',
providers.includes(id) && 'provider-selected',
)}
onClick={() => toggleProvider(id)}
aria-pressed={providers.includes(id)}
>
<span className={`provider-letter ${id}`}>
{letter}
</span>

<span>
<b>{name}</b>
<small>{detail}</small>
</span>

<span className="provider-check">
{providers.includes(id) && <Check size={14} />}
</span>
</button>
))}
</div>

<button
className="primary-button scan-button"
disabled={
!selected ||
!providers.length ||
running ||
loading
}
onClick={startScan}
>
{running ? (
<>
<LoaderCircle className="spin" size={17} />
Starting scan...
</>
) : (
<>
<Sparkles size={17} />
Run AI visibility scan
<ArrowUpRight size={17} />
</>
)}
</button>

<p className="subtle-note">
Real provider calls require valid API configuration and
network access. Scan results are shown after backend
processing.
</p>
</section>

<section className="surface-card history-card">
<div className="section-heading">
<div>
<h2>Scan history</h2>
<p>Previous scans for the selected business.</p>
</div>

<button
className="icon-button"
onClick={() => loadScans(selected)}
disabled={!selected}
aria-label="Refresh scan history"
>
<RefreshCw size={17} />
</button>
</div>

{loading ? (
<Loading />
) : !selected ? (
<EmptyState
icon={ScanSearch}
title="Select a business"
text="Add a business or choose one to view its scan history."
/>
) : scans.length ? (
scans.map((scan) => (
<Link
to={`/dashboard/scans/${scan._id}`}
className="history-row"
key={scan._id}
style={{
textDecoration: 'none',
color: 'inherit',
}}
>
<div className="history-icon">
<ScanSearch size={18} />
</div>

<div className="history-info">
<b>AI visibility scan</b>
<span>
{new Date(scan.createdAt).toLocaleString()}
{' · '}
{(scan.providers || ['mock']).join(', ')}
</span>
</div>

<span
className={cn(
'business-status',
scan.status !== 'completed' && 'inactive',
)}
>
{scan.status==='completed'&&scan.results?.some(r=>r.status==='failed')?'Partial · '+scan.results.filter(r=>r.status==='completed').length+'/'+scan.results.length:scan.status || 'pending'}
</span>

<span className="text-violet-400 text-xs font-semibold">
View report <ArrowUpRight size={14} className="inline" />
</span>
</Link>
))
) : (
<EmptyState
icon={ScanSearch}
title="No scans yet"
text="Launch your first scan to see results here."
/>
)}
</section>
</>
)
}

// NOT FOUND

function NotFound() {
return (
<div className="not-found">
<Command size={35} />
<h1>Page not found</h1>

<Link to="/dashboard" className="primary-button">
Back to dashboard
</Link>
</div>
)
}

// APP ROUTES

export default function App() {
const { isAuthenticated, loading, user, workspace } = useAuth()
const {content}=useSite()
const {pathname}=useLocation()
const page=content.pages[{'/login':'login','/onboarding':'onboarding','/accept-invitation':'invitation'}[pathname]]

if (loading) {
return (
<div className="flex min-h-screen items-center justify-center bg-[#080b14] text-white">
<LoaderCircle
className="animate-spin text-violet-500"
size={34}
/>
</div>
)
}

if(user && !user.emailVerified && pathname!=='/' && !pathname.startsWith('/account/') && pathname!=='/accept-invitation') return <Verify key={user.id}/>
return (
<Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#080b14] text-white">Loading RankAI…</div>}>
 {page&&<div className="spread announcement"><div><b>{page.title}</b> {page.note} {content.announcement}</div><Theme/></div>}<Routes><Route path="/account/:kind" element={<Account/>}/>
<Route path="/" element={<Landing Brand={Brand}/>} />
<Route path="/accept-invitation" element={<AcceptInvitation/>}/>
<Route
path="/login"
element={
isAuthenticated ? (
<Navigate to="/dashboard" replace />
) : (
<AuthPage />
)
}
/>

<Route element={<AuthGuard />}>
<Route path="/owner" element={user?.platformRole==='super_admin'?<Owner/>:<Navigate to="/dashboard" replace/>}/>
<Route path="/onboarding" element={<Onboarding/>}/>
<Route path="/dashboard" element={user?.workspaceRole==='owner'&&localStorage.getItem('rankai_onboarding_pending')==='true'?(<Navigate to="/onboarding" replace/>):(<DashboardLayout key={workspace?.id} />)}>
<Route index element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Overview />} />
<Route path="businesses" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Businesses />} />
<Route path="platform" element={user?.platformRole==='super_admin'?<Navigate to="/owner" replace/>:<Navigate to="/dashboard" replace/>}/>
<Route path="intelligence" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Intelligence/>}/>
<Route path="search" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Rankings/>}/>
<Route path="tools"  element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<AdvancedTools/>}/>
<Route path="scans" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<ScanHistory />} />
<Route path="scans/:scanId" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<ScanDetails />} />
<Route path="analytics" element={<Analytics/>}/>
<Route path="recommendations" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Recommendation/>}/>
<Route path="reports" element={<Reports/>}/>
<Route path="settings" element={<><VerifyEmail/><SettingsPage/></>}/>
<Route path="team" element={['owner','admin'].includes(user?.workspaceRole)?<TeamMembers/>:<Navigate to="/dashboard" replace/>}/>
<Route path="subscription" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Subscription/>}/>
<Route path="notifications" element={user?.workspaceRole==='client_viewer'?<Navigate to="/dashboard/reports" replace/>:<Notifications/>}/>
<Route path="workspace" element={<WorkspaceManagement/>}/>
</Route>
</Route>

<Route path="*" element={<NotFound />} />
</Routes>
</Suspense>
)
}