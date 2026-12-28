import { Link, useNavigate } from 'react-router-dom'
import { scheduleEffect } from '../../scheduleEffect.js'
import { useEffect, useState } from 'react'
import {
User,
Lock,
Building2,
Globe,
Save,
LoaderCircle,
CheckCircle2,
AlertCircle,
ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../context/authState'
import api from '../services/api'
import './Settings.css'
import {AccountSecurity,AccountPhoto} from '../components/AccountSecurity'

const timezones = [
'Asia/Kolkata',
'Asia/Dubai',
'Asia/Singapore',
'Europe/London',
'Europe/Paris',
'America/New_York',
'America/Los_Angeles',
'UTC',
]

const currencies = ['INR', 'USD', 'GBP', 'EUR', 'AED', 'SGD']

const countries = [
{ value: 'IN', label: 'India' },
{ value: 'US', label: 'United States' },
{ value: 'GB', label: 'United Kingdom' },
{ value: 'AE', label: 'United Arab Emirates' },
{ value: 'SG', label: 'Singapore' },
{ value: 'DE', label: 'Germany' },
{ value: 'FR', label: 'France' },
]

function SettingsMessage({ message, type }) {
if (!message) return null

return (
<div className={`settings-message ${type}`}>
{type === 'success' ? (
<CheckCircle2 size={17} />
) : (
<AlertCircle size={17} />
)}
<span>{message}</span>
</div>
)
}

export default function Settings() {
const { user, workspace, refreshUser, logout } = useAuth()
const navigate = useNavigate()
const [revoking,setRevoking]=useState(false)
const [sessionMessage,setSessionMessage]=useState(null)

const [activeTab, setActiveTab] = useState('profile')
const [loadingWorkspace, setLoadingWorkspace] = useState(true)
const [saving, setSaving] = useState(false)
const [passwordSaving, setPasswordSaving] = useState(false)

const [profile, setProfile] = useState({
name: '',
email: '',
})

const [password, setPassword] = useState({
currentPassword: '',
newPassword: '',
confirmPassword: '',
})

const [workspaceSettings, setWorkspaceSettings] = useState({
name: '',
timezone: 'Asia/Kolkata',
currency: 'INR',
country: 'IN',
})

const [profileMessage, setProfileMessage] = useState(null)
const [passwordMessage, setPasswordMessage] = useState(null)
const [workspaceMessage, setWorkspaceMessage] = useState(null)

useEffect(() => scheduleEffect(() => {
setProfile({
name: user?.name || '',
email: user?.email || '',
})
}), [user])

useEffect(() => {
let mounted = true

async function loadWorkspaceSettings() {
try {
const response = await api.get('/workspaces/settings')
if (!mounted) return

const data = response.data.workspace || response.data

setWorkspaceSettings({
name: data.name || workspace?.name || '',
timezone: data.settings?.timezone || 'Asia/Kolkata',
currency: data.settings?.currency || 'INR',
country: data.settings?.country || 'IN',
})
} catch (error) {
if (mounted) {
setWorkspaceMessage({
type: 'error',
text:
error.response?.data?.message ||
'Unable to load workspace settings.',
})
}
} finally {
if (mounted) setLoadingWorkspace(false)
}
}

loadWorkspaceSettings()

return () => {
mounted = false
}
}, [workspace?.name])

const updateProfile = async (event) => {
event.preventDefault()
setSaving(true)
setProfileMessage(null)

try {
await api.patch('/auth/profile', {
name: profile.name.trim(),
})

await refreshUser()

setProfileMessage({
type: 'success',
text: 'Profile updated successfully.',
})
} catch (error) {
setProfileMessage({
type: 'error',
text:
error.response?.data?.message ||
'Unable to update your profile.',
})
} finally {
setSaving(false)
}
}

const updatePassword = async (event) => {
event.preventDefault()
setPasswordMessage(null)

if (password.newPassword.length < 8) {
setPasswordMessage({
type: 'error',
text: 'New password must contain at least 8 characters.',
})
return
}

if (password.newPassword !== password.confirmPassword) {
setPasswordMessage({
type: 'error',
text: 'New password and confirmation do not match.',
})
return
}

setPasswordSaving(true)

try {
await api.patch('/auth/change-password', {
  currentPassword: password.currentPassword,
  newPassword: password.newPassword,
  confirmPassword: password.confirmPassword,
})

setPassword({
currentPassword: '',
newPassword: '',
confirmPassword: '',
})

setPasswordMessage({
type: 'success',
text: 'Password changed successfully.',
})
} catch (error) {
setPasswordMessage({
type: 'error',
text:
error.response?.data?.message ||
'Unable to change password.',
})
} finally {
setPasswordSaving(false)
}
}

const updateWorkspace = async (event) => {
event.preventDefault()
setSaving(true)
setWorkspaceMessage(null)

try {
await api.patch('/workspaces/settings', {
name: workspaceSettings.name.trim(),
settings: {
timezone: workspaceSettings.timezone,
currency: workspaceSettings.currency,
country: workspaceSettings.country,
},
})

setWorkspaceMessage({
type: 'success',
text: 'Workspace settings saved successfully.',
})

await refreshUser()
} catch (error) {
setWorkspaceMessage({
type: 'error',
text:
error.response?.data?.message ||
'Unable to save workspace settings.',
})
} finally {
setSaving(false)
}
}

const revokeSessions = async () => {
 if(!confirm('Sign out of Growbhaya on all devices, including this one?'))return
 setRevoking(true);setSessionMessage(null)
 try {
  await api.post('/auth/logout-all')
  logout();navigate('/login',{replace:true})
 } catch(error) {
  setSessionMessage({type:'error',text:error.response?.data?.message||'Could not revoke sessions. Retry.'})
 } finally {setRevoking(false)}
}

const tabs = [
{ id: 'profile', label: 'My Profile', icon: User },
{ id: 'password', label: 'Security', icon: Lock },
{ id: 'workspace', label: 'Workspace', icon: Building2 },
]

return (
<div className="settings-page">
<div className="settings-heading">
<div>
<div className="settings-eyebrow">
<ShieldCheck size={15} />
ACCOUNT CONTROL
</div>
<h1>Settings</h1>
<p>Manage your account, security and workspace preferences.</p>
</div>
</div>

<div className="settings-layout">
<aside className="settings-nav">
<div className="settings-nav-title">PREFERENCES</div>

{tabs.map((tab) => {
const Icon = tab.icon

return (
<button
key={tab.id}
type="button"
className={`settings-nav-item ${
activeTab === tab.id ? 'active' : ''
}`}
onClick={() => setActiveTab(tab.id)}
>
<Icon size={18} />
<span>{tab.label}</span>
</button>
)
})}
</aside>

<main className="settings-content">
{activeTab === 'profile' && (
<section className="settings-card">
<div className="settings-card-heading">
<div className="settings-icon">
<User size={20} />
</div>
<div>
<h2>Personal information</h2>
<p>Update your account details.</p>
</div>
</div>

<AccountPhoto/>
<form onSubmit={updateProfile}>
<SettingsMessage
message={profileMessage?.text}
type={profileMessage?.type}
/>

<div className="settings-form-grid">
<label className="settings-field full">
<span>Full name</span>
<input
type="text"
value={profile.name}
onChange={(event) =>
setProfile({
...profile,
name: event.target.value,
})
}
placeholder="Your full name"
required
maxLength={80}
/>
</label>

<label className="settings-field full">
<span>Email address</span>
<input
type="email"
value={profile.email}
readOnly
disabled
/>
<small>
Email changes are currently disabled for account
security.
</small>
</label>
</div>

<div className="settings-form-footer">
<button
className="settings-save-btn"
type="submit"
disabled={saving || !profile.name.trim()}
>
{saving ? (
<LoaderCircle className="spin" size={17} />
) : (
<Save size={17} />
)}
Save changes
</button>
</div>
</form>
</section>
)}

{activeTab === 'password' && (
<section className="settings-card">
<div className="settings-card-heading">
<div className="settings-icon">
<Lock size={20} />
</div>
<div>
<h2>Password and security</h2>
<p>Joined with Google? Use <Link style={{textDecoration:"underline"}} to="/account/forgot">password reset</Link> to set your first password.</p>
</div>
</div>

<form onSubmit={updatePassword}>
<SettingsMessage
message={passwordMessage?.text}
type={passwordMessage?.type}
/>

<div className="settings-form-grid">
<label className="settings-field full">
<span>Current password</span>
<input
type="password"
autoComplete="current-password"
value={password.currentPassword}
onChange={(event) =>
setPassword({
...password,
currentPassword: event.target.value,
})
}
placeholder="Enter current password"
required
/>
</label>

<label className="settings-field full">
<span>New password</span>
<input
type="password"
autoComplete="new-password"
value={password.newPassword}
onChange={(event) =>
setPassword({
...password,
newPassword: event.target.value,
})
}
placeholder="At least 8 characters"
minLength={8}
required
/>
</label>

<label className="settings-field full">
<span>Confirm new password</span>
<input
type="password"
autoComplete="new-password"
value={password.confirmPassword}
onChange={(event) =>
setPassword({
...password,
confirmPassword: event.target.value,
})
}
placeholder="Re-enter new password"
required
/>
</label>
</div>

<div className="settings-form-footer">
<button
className="settings-save-btn"
type="submit"
disabled={passwordSaving}
>
{passwordSaving ? (
<LoaderCircle className="spin" size={17} />
) : (
<Lock size={17} />
)}
Update password
</button>
</div>
</form>
<AccountSecurity/>
<div className="settings-security-note" style={{marginTop:22,display:'grid',gap:10}}>
 <h3>Active sessions</h3>
 <span>Sign out every currently signed-in device and browser. You can sign in again on any device.</span>
 <SettingsMessage message={sessionMessage?.text} type={sessionMessage?.type}/>
 <button className="settings-save-btn" type="button" disabled={revoking} onClick={revokeSessions}>{revoking?'Signing out…':'Log out from all devices'}</button>
</div>
</section>
)}

{activeTab === 'workspace' && (
<section className="settings-card">
<div className="settings-card-heading">
<div className="settings-icon">
<Building2 size={20} />
</div>
<div>
<h2>Workspace preferences</h2>
<p>Configure your workspace regional settings.</p>
</div>
</div>

<AccountPhoto business/>
{loadingWorkspace ? (
<div className="settings-loading">
<LoaderCircle className="spin" size={22} />
Loading workspace settings...
</div>
) : (
<form onSubmit={updateWorkspace}>
<SettingsMessage
message={workspaceMessage?.text}
type={workspaceMessage?.type}
/>

<div className="settings-form-grid">
<label className="settings-field full">
<span>Workspace name</span>
<input
type="text"
value={workspaceSettings.name}
onChange={(event) =>
setWorkspaceSettings({
...workspaceSettings,
name: event.target.value,
})
}
placeholder="Workspace name"
required
maxLength={100}
/>
</label>

<label className="settings-field">
<span>Timezone</span>
<select
value={workspaceSettings.timezone}
onChange={(event) =>
setWorkspaceSettings({
...workspaceSettings,
timezone: event.target.value,
})
}
>
{timezones.map((timezone) => (
<option key={timezone} value={timezone}>
{timezone}
</option>
))}
</select>
</label>

<label className="settings-field">
<span>Currency</span>
<select
value={workspaceSettings.currency}
onChange={(event) =>
setWorkspaceSettings({
...workspaceSettings,
currency: event.target.value,
})
}
>
{currencies.map((currency) => (
<option key={currency} value={currency}>
{currency}
</option>
))}
</select>
</label>

<label className="settings-field full">
<span>Country</span>
<select
value={workspaceSettings.country}
onChange={(event) =>
setWorkspaceSettings({
...workspaceSettings,
country: event.target.value,
})
}
>
{countries.map((country) => (
<option
key={country.value}
value={country.value}
>
{country.label}
</option>
))}
</select>
</label>
</div>

<div className="settings-form-footer">
<button
className="settings-save-btn"
type="submit"
disabled={saving || !workspaceSettings.name.trim()}
>
{saving ? (
<LoaderCircle className="spin" size={17} />
) : (
<Save size={17} />
)}
Save workspace
</button>
</div>
</form>
)}
</section>
)}

<div className="settings-security-note">
<Globe size={17} />
<span>
Your settings are associated with your Growbhaya account and
current workspace.
</span>
</div>
</main>
</div>
</div>
)
}

