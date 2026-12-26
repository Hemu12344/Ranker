import { scheduleEffect } from '../../scheduleEffect.js'
import { useEffect, useState } from 'react'
import {
Activity,
BarChart3,
Bot,
CheckCircle2,
CircleAlert,
Clock3,
FileSearch,
Gauge,
LoaderCircle,
Target,
TrendingUp,
Users,
} from 'lucide-react'

import {
ResponsiveContainer,
CartesianGrid,
Tooltip,
XAxis,
YAxis,
LineChart,
Line,
BarChart,
Bar,
PieChart,
Pie,
Cell,
Legend,
} from 'recharts'

import api from '../services/api'
import './Analytics.css'

const COLORS = ['#8b5cf6', '#06b6d4', '#22c55e', '#f59e0b', '#ef4444']

const formatDate = (value) => {
if (!value) return ''
return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
day: 'numeric',
month: 'short',
})
}

const formatNumber = (value) =>
Number(value || 0).toLocaleString('en-IN')

function Metric({ icon: Icon, label, value, note, tone }) {
return (
<article className="analytics-metric">
<div className="analytics-metric-top">
<span>{label}</span>
<div className={`analytics-icon ${tone}`}>
<Icon size={19} />
</div>
</div>
<strong>{value ?? '—'}</strong>
<small>{note}</small>
</article>
)
}

function Panel({ title, description, children, className = '' }) {
return (
<section className={`analytics-panel ${className}`}>
<div className="analytics-panel-heading">
<div>
<h2>{title}</h2>
{description && <p>{description}</p>}
</div>
</div>
{children}
</section>
)
}

function Empty({ text = 'No data available for this period.' }) {
return (
<div className="analytics-empty">
<BarChart3 size={25} />
<span>{text}</span>
</div>
)
}

function Percentage(value) {
return value == null || !Number.isFinite(Number(value)) ? '—' : `${Number(value).toFixed(1)}%`
}

export default function Analytics() {
const [businesses, setBusinesses] = useState([])
const [businessId, setBusinessId] = useState('')
const [days, setDays] = useState(30)

const [analytics, setAnalytics] = useState(null)
const [geo, setGeo] = useState(null)

const [loadingBusinesses, setLoadingBusinesses] = useState(true)
const [loadingAnalytics, setLoadingAnalytics] = useState(false)
const [error, setError] = useState('')
const [basicError, setBasicError] = useState('')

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

useEffect(() => scheduleEffect(() => {
if (!businessId) {
setAnalytics(null)
setGeo(null)
return
}

let ignore = false

const loadAnalytics = async () => {
setLoadingAnalytics(true)
setError('')
setBasicError('')

try {
const [basicResult, geoResult] = await Promise.allSettled([
api.get(`/analytics/business/${businessId}?days=${days}`),
api.get(`/analytics/geo/business/${businessId}?days=${days}`),
])

if (ignore) return

if (basicResult.status === 'fulfilled') {
setAnalytics(basicResult.value.data.data || null)
} else {
setAnalytics(null)
setBasicError(
basicResult.reason?.response?.data?.message ||
'Business analytics could not be loaded.',
)
}

if (geoResult.status === 'fulfilled') {
setGeo(geoResult.value.data.data || null)
} else {
setGeo(null)
setError(
geoResult.reason?.response?.data?.message ||
'Advanced GEO analytics could not be loaded.',
)
}
} finally {
if (!ignore) setLoadingAnalytics(false)
}
}

loadAnalytics()

return () => {
ignore = true
}
}), [businessId, days])

const overview = geo?.overview
const [series,setSeries]=useState('counts')
const trend = (geo?.dailyTrend||[]).map(d=>({...d,rate:d.responses?Math.round(d.mentions/d.responses*1000)/10:null}))
const providers = geo?.providerComparison || []
const prompts = geo?.promptPerformance || []
const competitors = geo?.topCompetitors || []
const sentiment = geo?.sentiment
const evidence = geo?.evidence

const sentimentData = sentiment
? [
{ name: 'Positive', value: sentiment.positive || 0 },
{ name: 'Neutral', value: sentiment.neutral || 0 },
{ name: 'Negative', value: sentiment.negative || 0 },
{ name: 'Mixed', value: sentiment.mixed || 0 },
{ name: 'Unknown', value: sentiment.unknown || 0 },
].filter((item) => item.value > 0)
: []

const evidenceData = evidence
? [
{ name: 'Search grounded', value: evidence.searchGrounded || 0 },
{ name: 'AI generated', value: evidence.aiGenerated || 0 },
{ name: 'Unknown', value: evidence.unknown || 0 },
].filter((item) => item.value > 0)
: []

if (loadingBusinesses) {
return (
<div className="analytics-loading">
<LoaderCircle className="spin" size={25} />
Loading businesses...
</div>
)
}

if (!businesses.length) {
return (
<div className="analytics-page">
<div className="analytics-heading">
<div>
<span className="eyebrow">PERFORMANCE INTELLIGENCE</span>
<h1>Analytics</h1>
<p>Add a business before exploring its analytics.</p>
</div>
</div>
<div className="analytics-panel">
<Empty text="Your workspace has no businesses yet." />
</div>
</div>
)
}

return (
<div className="analytics-page">
<div className="analytics-heading">
<div>
<span className="eyebrow">PERFORMANCE INTELLIGENCE</span>
<h1>Analytics</h1>
<p>
Understand your AI visibility, brand mentions and competitor
presence.
</p>
</div>

<div className="analytics-controls">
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

<select
value={days}
onChange={(event) => setDays(Number(event.target.value))}
aria-label="Analytics period"
>
<option value={7}>Last 7 days</option>
<option value={30}>Last 30 days</option>
<option value={90}>Last 90 days</option>
</select>
</div>
</div>

{error && (
<div className="analytics-error">
<CircleAlert size={17} />
{error}
</div>
)}

{basicError && (
<div className="analytics-warning">
<CircleAlert size={17} />
{basicError}
</div>
)}

{loadingAnalytics ? (
<div className="analytics-loading">
<LoaderCircle className="spin" size={24} />
Analysing your business data...
</div>
) : !geo ? (
<div className="analytics-panel">
<Empty text="Advanced GEO analytics are currently unavailable." />
</div>
) : (
<>
<div className="analytics-section-label">
<div>
<span>OVERVIEW</span>
<small>
{geo.business?.name || 'Selected business'} · Last {days} days
</small>
</div>
<span className="analytics-live">
<span /> Stored scan observations
</span>
</div>

<div className="analytics-metric-grid">
<Metric
icon={Activity}
label="AI responses"
value={formatNumber(overview?.totalResponses)}
note="Completed provider responses"
tone="purple"
/>
<Metric
icon={Target}
label="Business mentions"
value={formatNumber(overview?.businessMentions)}
note={`${Percentage(overview?.mentionRate)} mention rate`}
tone="cyan"
/>
<Metric
icon={TrendingUp}
label="Recommendations"
value={formatNumber(overview?.recommendations)}
note={`${Percentage(overview?.recommendationRate)} of mentions`}
tone="green"
/>
<Metric
icon={Gauge}
label="Average position"
value={overview?.averagePosition ?? '—'}
note={`${formatNumber(overview?.positionedResponses)} positioned responses · Not a search ranking`}
tone="orange"
/>
<Metric
icon={Users}
label="Competitor mentions"
value={formatNumber(overview?.competitorMentionEvents)}
note="Detected competitor mention events"
tone="pink"
/>
<Metric
icon={BarChart3}
label="Share of voice"
value={Percentage(overview?.trackedBusinessShareOfVoice)}
note="Among tracked brand and competitor mentions"
tone="blue"
/>
</div>

{analytics && (
<Panel
title="Scan activity"
description={analytics.scans?.attempted ? `${analytics.scans.successful}/${analytics.scans.attempted} recorded live requests succeeded. Completed includes ${analytics.scans.partial} partial scans. Failed answers do not count as missed mentions.` : "No live results recorded for finished scans."}
className="scan-status-panel"
>
<div className="scan-status-grid">
<div>
<CheckCircle2 size={18} />
<span>Completed</span>
<b>{formatNumber(analytics.scans?.completed)}</b>
</div>
<div>
<CircleAlert size={18} />
<span>Failed</span>
<b>{formatNumber(analytics.scans?.failed)}</b>
</div>
<div>
<Clock3 size={18} />
<span>Pending / running</span>
<b>{formatNumber(analytics.scans?.pending)}</b>
</div>
<div>
<FileSearch size={18} />
<span>Total scans</span>
<b>{formatNumber(analytics.scans?.total)}</b>
</div>
</div>
{analytics.scans?.cappedAt5000 && (
<small className="analytics-footnote">
Scan history is capped at 5,000 records for this period.
</small>
)}
</Panel>
)}

<div className="analytics-chart-grid">
<Panel
title="AI visibility trend"
description="Daily provider responses, business mentions and recommendations."
className="trend-panel"
>
<div className="lang">{['counts','rate'].map(k=><button key={k} aria-pressed={series===k} onClick={()=>setSeries(k)}>{k==='counts'?'Counts':'Mention rate (%)'}</button>)}<button disabled={!trend.length} onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['date,responses,mentions,recommendations,mention_rate_percent',...trend.map(d=>[d.date,d.responses,d.mentions,d.recommendations,d.rate].join(','))].join('\r\n')],{type:'text/csv'}));a.download='rankai-trend.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Export CSV</button></div>
{trend.length ? (
<div className="analytics-chart">
<ResponsiveContainer width="100%" height="100%">
<LineChart data={trend}>
<CartesianGrid stroke="#273047" strokeDasharray="3 3" />
<XAxis
dataKey="date"
tickFormatter={formatDate}
stroke="#8993a8"
tick={{ fontSize: 11 }}
minTickGap={25}
/>
<YAxis
stroke="#8993a8"
tick={{ fontSize: 11 }}
allowDecimals={false}
/>
<Tooltip
labelFormatter={formatDate}
contentStyle={{
background: '#111827',
border: '1px solid #30394e',
borderRadius: 10,
}}
/>
<Legend />
 {series==='rate'?<Line type="linear" dataKey="rate" name="Mention rate (%)" stroke="#9275ff" strokeWidth={3}/>:<>
<Line
type="monotone"
dataKey="responses" 
name="Responses"
stroke="#8b5cf6"
strokeWidth={2}
dot={trend.length<10}
/>
<Line
type="monotone"
dataKey="mentions"
name="Mentions"
stroke="#06b6d4"
strokeWidth={2}
dot={trend.length<10}
/>
<Line
type="monotone"
dataKey="recommendations"
name="Recommendations"
stroke="#22c55e"
strokeWidth={2}
dot={trend.length<10}
/>
</>}</LineChart>
</ResponsiveContainer>
</div>
) : (
<Empty />
)}
</Panel>

<Panel
title="Provider performance"
description="Compare how selected AI providers mention your business."
>
{providers.length ? (
<div className="provider-analytics-list">
{providers.map((provider) => (
<div className="provider-analytics-row" key={provider.provider}>
<div className="provider-analytics-top">
<div>
<span className={`provider-dot ${provider.provider}`} />
<b>{provider.provider}</b>
</div>
<strong>{Percentage(provider.mentionRate)}</strong>
</div>
<div className="analytics-progress">
<span
style={{
width: `${Math.min(100, provider.mentionRate || 0)}%`,
}}
/>
</div>
<div className="provider-analytics-meta">
<span>{provider.mentions} / {provider.responses} mentions</span>
<span>
Avg. position: {provider.averagePosition ?? '—'}
</span>
</div>
</div>
))}
</div>
) : (
<Empty text="No provider comparison data yet." />
)}
</Panel>
</div>

<div className="analytics-chart-grid">
<Panel
title="Prompt performance"
description="Which customer-intent prompts generate the most mentions?"
>
{prompts.length ? (
<div className="analytics-table-wrap">
<table className="analytics-table">
<thead>
<tr>
<th>Prompt</th>
<th>Responses</th>
<th>Mentions</th>
<th>Mention rate</th>
</tr>
</thead>
<tbody>
{prompts.map((item) => (
<tr key={item.prompt}>
<td className="prompt-cell">{item.prompt}</td>
<td>{item.responses}</td>
<td>{item.mentions}</td>
<td>
<span className="analytics-rate">
{Percentage(item.mentionRate)}
</span>
</td>
</tr>
))}
</tbody>
</table>
</div>
) : (
<Empty text="No prompt performance data yet." />
)}
</Panel>

<Panel
title="Competitor intelligence"
description="Most frequently detected competitors."
>
{competitors.length ? (
<div className="competitor-list">
{competitors.map((item, index) => (
<div className="competitor-row" key={item.name}>
<div className="competitor-rank">
{String(index + 1).padStart(2, '0')}
</div>
<div className="competitor-info">
<b>{item.name}</b>
<span>
{item.providers?.join(', ') || 'Provider not specified'}
{' · '}
{item.verified ? 'User-approved match' : 'Unverified'}
</span>
</div>
<div className="competitor-count">
<b>{item.appearances}</b>
<small>{Percentage(item.shareOfCompetitorMentions)}</small>
</div>
</div>
))}
</div>
) : (
<Empty text="No competitors detected in this period." />
)}
</Panel>
</div>

<div className="analytics-chart-grid">
<Panel
title="Sentiment analysis"
description="Sentiment classification of completed provider responses."
>
{sentimentData.length ? (
<>
<div className="analytics-donut">
<ResponsiveContainer width="100%" height="100%">
<PieChart>
<Pie
data={sentimentData}
dataKey="value"
nameKey="name"
innerRadius={65}
outerRadius={95}
paddingAngle={3}
>
{sentimentData.map((entry, index) => (
<Cell
key={entry.name}
fill={COLORS[index % COLORS.length]}
/>
))}
</Pie>
<Tooltip
contentStyle={{
background: '#111827',
border: '1px solid #30394e',
borderRadius: 10,
}}
/>
<Legend />
</PieChart>
</ResponsiveContainer>
</div>
<p className="analytics-footnote">
Sentiment is based on the current rule-based classification
of tracked business mention context.
</p>
</>
) : (
<Empty text="No sentiment data available." />
)}
</Panel>

<Panel
title="Evidence insights"
description="Evidence metadata captured from completed AI responses."
>
{evidenceData.length ? (
<div className="evidence-analytics">
<div className="analytics-chart">
<ResponsiveContainer width="100%" height="100%">
<BarChart data={evidenceData} layout="vertical">
<CartesianGrid stroke="#273047" strokeDasharray="3 3" />
<XAxis type="number" stroke="#8993a8" allowDecimals={false} />
<YAxis
type="category"
dataKey="name"
width={105}
stroke="#8993a8"
tick={{ fontSize: 11 }}
/>
<Tooltip
contentStyle={{
background: '#111827',
border: '1px solid #30394e',
borderRadius: 10,
}}
/>
<Bar dataKey="value" name="Responses" radius={[0, 5, 5, 0]}>
{evidenceData.map((entry, index) => (
<Cell
key={entry.name}
fill={COLORS[index % COLORS.length]}
/>
))}
</Bar>
</BarChart>
</ResponsiveContainer>
</div>
<p className="analytics-footnote">
Search-grounded indicates captured structured source metadata;
it does not independently verify every response claim.
</p>
</div>
) : (
<Empty text="No evidence metadata available." />
)}
</Panel>
</div>

<div className="analytics-methodology">
<div>
<Bot size={19} />
<b>How to read these analytics</b>
</div>
<p>
Mention rate is based on completed provider responses.
Average position represents detected numbered-list positions,
not Google rankings. Share of voice compares tracked business
mention events against detected competitor mention events.
GeoScore is not displayed because a validated scoring methodology
has not yet been implemented.
</p>
</div>
</>
)}
</div>
)
}