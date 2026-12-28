import ActivityFeed from '../components/ActivityFeed'

import { useEffect, useState } from 'react'
import {
Bell,
Mail,
BrainCircuit,
Activity,
Trophy,
Users,
ShieldCheck,
Clock3,
Check,
Info,
Save,
RotateCcw,
LoaderCircle,
AlertCircle,
} from 'lucide-react'

import api from '../services/api'
import '../css/Notifications.css'

const initialPreferences = {
emailNotifications: true,
inAppNotifications: true,
scanCompleted: true,
scanFailed: true,
weeklyReports: true,
competitorActivity: false,
rankingChanges: true,
monitoringAlerts: true,
recommendations: true,
productUpdates: false,
securityAlerts: true,
}

const notificationGroups = [
{
title: 'Delivery preferences',
description: 'Choose how Growbhaya should notify you.',
items: [
{
key: 'emailNotifications',
title: 'Email notifications',
description: 'Reserved for future email notifications; invitation email is separate.',
icon: Mail,
},
{
key: 'inAppNotifications',
title: 'In-app notifications',
description: 'Show notifications inside your Growbhaya dashboard.',
icon: Bell,
},
],
},
{
title: 'AI scan activity',
description: 'Stay informed about your SEO and GEO scans.',
items: [
{
key: 'scanCompleted',
title: 'Scan completed',
description: 'Get notified when an AI visibility scan finishes.',
icon: Check,
},
{
key: 'scanFailed',
title: 'Scan failures',
description: 'Know when a scan cannot be completed.',
icon: Activity,
},
],
},
{
title: 'Performance & intelligence',
description: 'Keep track of changes that matter to your business.',
items: [
{
key: 'weeklyReports',
title: 'Weekly performance reports',
description: 'Show an in-app alert when a scheduled weekly report is ready.',
icon: Clock3,
},
{
key: 'competitorActivity',
title: 'Competitor activity',
description: 'Get in-app alerts when approved competitor appearances change across comparable AI answers.',
icon: Users,
},
{
key: 'rankingChanges',
title: 'AI visibility changes',
description: 'See changes in mentions across comparable AI answer samples, not Google rankings.',
icon: Trophy,
},
{
key: 'monitoringAlerts',
title: 'Monitoring and website alerts',
description: 'Show new website findings, recovered checks, and scheduled task problems.',
icon: Activity,
},
{
key: 'recommendations',
title: 'New recommendations',
description: 'Know when new optimisation opportunities are available.',
icon: BrainCircuit,
},
],
},
{
title: 'Account & product updates',
description: 'Manage account-related and product communications.',
items: [
{
key: 'securityAlerts',
title: 'Security alerts',
description: 'Reserved for future security notifications.',
icon: ShieldCheck,
},
{
key: 'productUpdates',
title: 'Product updates',
description: 'Reserved for future product announcements.',
icon: Info,
},
],
},
]

export default function Notifications() {
const [preferences, setPreferences] = useState(initialPreferences)
const [loading, setLoading] = useState(true)
const [saving, setSaving] = useState(false)
const [saved, setSaved] = useState(false)
const [error, setError] = useState('')

// Load preferences from the authenticated workspace.
useEffect(() => {
let active = true

const loadPreferences = async () => {
try {
setLoading(true)
setError('')

const response = await api.get('/notifications/preferences')

if (!active) return

const data = response.data

if (!data?.success || !data.preferences) {
throw new Error(
data?.message || 'Unable to load notification preferences.'
)
}

setPreferences({
...initialPreferences,
...data.preferences,
})
} catch (err) {
if (!active) return

setError(
err.response?.data?.message ||
err.message ||
'Unable to load notification preferences.'
)
} finally {
if (active) {
setLoading(false)
}
}
}

loadPreferences()

return () => {
active = false
}
}, [])

const enabledCount = Object.values(preferences).filter(Boolean).length

const togglePreference = (key) => {
setPreferences((current) => ({
...current,
[key]: !current[key],
}))

setSaved(false)
setError('')
}

const handleReset = () => {
setPreferences({ ...initialPreferences })
setSaved(false)
setError('')
}

const handleSave = async () => {
try {
setSaving(true)
setSaved(false)
setError('')

const response = await api.put('/notifications/preferences', {
preferences,
})

const data = response.data

if (!data?.success || !data.preferences) {
throw new Error(
data?.message || 'Unable to save notification preferences.'
)
}

setPreferences({
...initialPreferences,
...data.preferences,
})

setSaved(true)
} catch (err) {
setError(
err.response?.data?.message ||
err.message ||
'Unable to save notification preferences.'
)
} finally {
setSaving(false)
}
}

return (
<div className="notifications-page">
<div className="notifications-header">
<div>
<div className="notifications-eyebrow">
<Bell size={14} />
COMMUNICATION CONTROL
</div>

<h1>Notifications & Preferences</h1>

<p>
Control what updates you receive and how Growbhaya keeps you informed.
</p>
</div>

<div className="notifications-header-icon">
<Bell size={25} />
</div>
</div>

{error && (
<div className="notifications-error" role="alert">
<AlertCircle size={17} />
<span>{error}</span>
</div>
)}

{saved && (
<div className="notifications-success" role="status">
<Check size={17} />
Preferences saved successfully.
</div>
)}

<ActivityFeed/>
<div className="notifications-summary">
<div className="notifications-summary-icon">
<Bell size={21} />
</div>

<div className="notifications-summary-content">
<span>Notification preferences</span>
<strong>{enabledCount} of 10 enabled</strong>

<div className="notifications-progress">
<span style={{ width: `${enabledCount * 10}%` }} />
</div>
</div>

<span className="notifications-summary-status">
{loading ? 'Loading' : 'Customised'}
</span>
</div>

<div className="notifications-layout">
<div className="notifications-main">
{loading ? (
<div className="notifications-loading">
<LoaderCircle size={22} className="notifications-spinner" />
<span>Loading your preferences...</span>
</div>
) : (
notificationGroups.map((group) => (
<section
className="notification-section"
key={group.title}
>
<div className="notification-section-heading">
<h2>{group.title}</h2>
<p>{group.description}</p>
</div>

<div className="notification-options">
{group.items.map((item) => {
const Icon = item.icon
const checked = preferences[item.key]

return (
<div
className="notification-option"
key={item.key}
>
<div className="notification-option-icon">
<Icon size={19} />
</div>

<div className="notification-option-content">
<h3>{item.title}</h3>
<p>{item.description}</p>
</div>

<button
type="button"
className={`notification-toggle ${
checked ? 'active' : ''
}`}
role="switch"
aria-checked={checked}
aria-label={item.title}
disabled={saving}
onClick={() => togglePreference(item.key)}
>
<span />
</button>
</div>
)
})}
</div>
</section>
))
)}
</div>

<aside className="notifications-sidebar">
<div className="notifications-info-card">
<div className="notifications-info-icon">
<ShieldCheck size={21} />
</div>

<h3>Your preferences, your control</h3>

<p>
Your preferences are saved separately for your active
workspace. Account security requirements remain protected.
</p>
</div>

<div className="notifications-info-card">
<div className="notifications-info-icon">
<Clock3 size={21} />
</div>

<h3>Weekly updates</h3>

<p>
Weekly report delivery scheduling is not active yet.
Your preference can be saved and will be used when
notification scheduling is implemented.
</p>
</div>
</aside>
</div>

<div className="notifications-footer">
<div>
{loading ? (
<span className="notifications-save-hint">
Loading preferences...
</span>
) : saved ? (
<span className="notifications-save-message">
<Check size={16} />
Changes saved to your workspace.
</span>
) : (
<span className="notifications-save-hint">
Save your changes to update your preferences.
</span>
)}
</div>

<div className="notifications-actions">
<button
type="button"
className="notifications-reset"
onClick={handleReset}
disabled={loading || saving}
>
<RotateCcw size={16} />
Reset
</button>

<button
type="button"
className="notifications-save"
onClick={handleSave}
disabled={loading || saving}
>
{saving ? (
<>
<LoaderCircle
size={16}
className="notifications-spinner"
/>
Saving...
</>
) : (
<>
<Save size={16} />
Save preferences
</>
)}
</button>
</div>
</div>
</div>
)
}
 	 
