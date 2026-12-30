import {opportunities} from '../../merchantTasks.mjs'
import { scheduleEffect } from '../../scheduleEffect.js'
import { useCallback, useEffect, useState } from 'react'
import {
ArrowRight,
Check,
CircleAlert,
Clock3,
LoaderCircle,
RefreshCw,
Sparkles,
Target,
X,
} from 'lucide-react'

import api from '../services/api'
import './Recommendations.css'


const priorityClass = (priority) =>
['low', 'medium', 'high', 'critical'].includes(priority)
? priority
: 'medium'

function StatusBadge({ status }) {
return (
<span className={`recommendation-status ${status}`}>
{status}
</span>
)
}

function EmptyState({ title, description }) {
return (
<div className="recommendation-empty">
<Sparkles size={26} />
<b>{title}</b>
<p>{description}</p>
</div>
)
}

export default function Recommendations() {
const [businesses, setBusinesses] = useState([])
const [businessId, setBusinessId] = useState('')
const [recommendations, setRecommendations] = useState([])
const [filter, setFilter] = useState('pending')

const [loadingBusinesses, setLoadingBusinesses] = useState(true)
const [loading, setLoading] = useState(false)
const [updatingId, setUpdatingId] = useState('')
const [error, setError] = useState('')
const [notice, setNotice] = useState('')

useEffect(() => {
let ignore = false

const loadBusinesses = async () => {
try {
const response = await api.get('/businesses')
const list = response.data.data || []

if (!ignore) {
setBusinesses(list)
setBusinessId(list[0]?._id || '')
}
} catch (err) {
if (!ignore) {
setError(
err.response?.data?.message ||
'Unable to load workspace businesses.',
)
}
} finally {
if (!ignore) setLoadingBusinesses(false)
}
}

loadBusinesses()

return () => {
ignore = true
}
}, [])

const loadRecommendations = useCallback(async () => {
if (!businessId) {
setRecommendations([])
return
}

setLoading(true)
setError('')

try {
const response = await api.get(
`/recommendations/business/${businessId}`,
{
params: {
status: filter === 'all' ? undefined : filter,
page: 1,
limit: 100,
},
},
)

setRecommendations(
response.data.data?.recommendations || [],
)
} catch (err) {
setError(
err.response?.data?.message ||
'Unable to load recommendations.',
)
} finally {
setLoading(false)
}
}, [businessId, filter])

useEffect(() => scheduleEffect(() => {
loadRecommendations()
}), [loadRecommendations])

const updateStatus = async (recommendationId, status) => {
setUpdatingId(recommendationId)
setError('')
setNotice('')

try {
await api.patch(
`/recommendations/${recommendationId}/status`,
{ status },
)

setNotice(`Recommendation marked as ${status}.`)
await loadRecommendations()
} catch (err) {
setError(
err.response?.data?.message ||
'Unable to update recommendation status.',
)
} finally {
setUpdatingId('')
}
}

const [priority, setPriority] = useState('all')
const [query, setQuery] = useState('')
const matches = opportunities(recommendations,priority,query)
const counts = {
pending: recommendations.filter((item) => item.status === 'pending').length,
completed: recommendations.filter((item) => item.status === 'completed').length,
dismissed: recommendations.filter((item) => item.status === 'dismissed').length,
}

if (loadingBusinesses) {
return (
<div className="recommendation-loading">
<LoaderCircle className="spin" size={23} />
Loading businesses...
</div>
)
}

if (!businesses.length) {
return (
<div className="recommendations-page">
<div className="recommendations-heading">
<div>
<span className="eyebrow">ACTION CENTRE</span>
<h1>Recommendations</h1>
<p>Add a business to start receiving actionable insights.</p>
</div>
</div>
<EmptyState
title="No businesses found"
description="Create a business and run an AI scan to generate recommendations."
/>
</div>
)
}

return (
<div className="recommendations-page">
<div className="recommendations-heading">
<div>
<span className="eyebrow">ACTION CENTRE</span>
<h1>Recommendations</h1>
<p>
Turn AI visibility findings into practical business improvements.
</p>
</div>

<div className="recommendations-controls">
<select
value={businessId}
onChange={(event) => setBusinessId(event.target.value)}
aria-label="Select business"
>
{businesses.map((business) => (
<option key={business._id} value={business._id}>
{business.name}
</option>
))}
</select>

<button
className="recommendation-refresh"
onClick={loadRecommendations}
disabled={loading}
title="Refresh recommendations"
>
<RefreshCw size={17} />
</button>
</div>
</div>

{error && (
<div className="recommendation-error">
<CircleAlert size={17} />
{error}
</div>
)}

{notice && (
<div className="recommendation-notice">
<Check size={17} />
{notice}
</div>
)}

<div className="recommendation-stats">
<article>
<Clock3 size={19} />
<span>Pending</span>
<b>{counts.pending}</b>
</article>
<article>
<Check size={19} />
<span>Completed</span>
<b>{counts.completed}</b>
</article>
<article>
<X size={19} />
<span>Dismissed</span>
<b>{counts.dismissed}</b>
</article>
</div>

<section className="recommendation-list-panel">
<div className="recommendation-list-heading">
<div>
<h2>Improvement opportunities</h2>
<p>
Recommendations generated from actual scan findings.
</p>
</div>

<select
value={filter}
onChange={(event) => setFilter(event.target.value)}
aria-label="Filter recommendations"
>
<option value="pending">Pending</option>
<option value="completed">Completed</option>
<option value="dismissed">Dismissed</option>
<option value="all">All statuses</option>
</select>
</div>

<div className="recommendation-list-heading" style={{flexWrap:'wrap'}}>
<label>Search actions <input type="search" value={query} onChange={e=>setQuery(e.target.value)} /></label>
<label>Priority <select value={priority} onChange={e=>setPriority(e.target.value)}>
{['all','critical','high','medium','low'].map(level=><option key={level}>{level}</option>)}</select></label>
<small>{matches.length} of {recommendations.length} loaded · highest priority first</small>
</div>
{loading ? (
<div className="recommendation-loading">
<LoaderCircle className="spin" size={22} />
Loading recommendations...
</div>
) : recommendations.length === 0 ? (
<EmptyState
title="No recommendations here"
description={
filter === 'pending'
? 'No pending recommendations. Run more scans to discover improvement opportunities.'
: 'No recommendations match this filter.'
}
/>
) : (
<div className="recommendation-cards">
{!matches.length && <button onClick={()=>{setQuery('');setPriority('all')}}>No matches · clear search and priority</button>}
{matches.map((item) => (
<article
className="recommendation-card"
key={item._id}
>
<div className="recommendation-card-top">
<div className="recommendation-category">
<Target size={15} />
{item.category || 'General'}
</div>

<div className="recommendation-badges">
<span
className={`recommendation-priority ${priorityClass(item.priority)}`}
>
{item.priority || 'medium'} priority
</span>
<StatusBadge status={item.status} />
</div>
</div>

<h3>{item.title}</h3>
<p className="recommendation-description">
{item.description}
</p>

{Array.isArray(item.actionItems) &&
item.actionItems.length > 0 && (
<div className="recommendation-actions">
<b>Suggested actions</b>
{item.actionItems.map((action, index) => (
<div key={`${item._id}-${index}`}>
<ArrowRight size={14} />
<span>{action}</span>
</div>
))}
</div>
)}

{item.source && (
<div className="recommendation-source">
<span>Source finding</span>
<p>
{item.source.finding ||
item.source.prompt ||
'Generated from scan analysis'}
</p>
{item.source.provider && (
<small>Provider: {item.source.provider}</small>
)}
</div>
)}

<div className="recommendation-card-footer">
<div className="recommendation-occurrences">
Seen {item.occurrenceCount || 1} time(s)
</div>

<div className="recommendation-buttons">
{item.status !== 'completed' && (
<button
className="recommendation-complete"
disabled={updatingId === item._id}
onClick={() => updateStatus(item._id, 'completed')}
>
{updatingId === item._id ? (
<LoaderCircle className="spin" size={15} />
) : (
<Check size={15} />
)}
Complete
</button>
)}

{item.status !== 'dismissed' && (
<button
className="recommendation-dismiss"
disabled={updatingId === item._id}
onClick={() => updateStatus(item._id, 'dismissed')}
>
<X size={15} />
Dismiss
</button>
)}

{item.status !== 'pending' && (
<button
className="recommendation-reopen"
disabled={updatingId === item._id}
onClick={() => updateStatus(item._id, 'pending')}
>
Reopen
</button>
)}
</div>
</div>
</article>
))}
</div>
)}
</section>
</div>
)
}
