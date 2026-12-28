import { scheduleEffect } from '../../scheduleEffect.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/authState'
import { Link, useParams } from 'react-router-dom'
import {
ArrowLeft,
RefreshCw,
Globe2,
BrainCircuit,
Target,
TrendingUp,
TrendingDown,
Minus,
ExternalLink,
CheckCircle2,
AlertCircle,
Clock3,
ShieldCheck,
FileSearch,
Lightbulb,
Building2,
Activity,
ChevronDown,
ChevronUp,
} from 'lucide-react'

import api from '../services/api'
import './ScanDetails.css'

const statusLabel = (status) => {
const labels = {
pending: 'Pending',
running: 'Running',
completed: 'Completed',
failed: 'Failed',
mentioned: 'Mentioned',
not_mentioned: 'Not mentioned',
uncertain: 'Uncertain',
verified: 'Verified',
unverified: 'Unverified',
invalid: 'Invalid',
}

return labels[status] || status || 'Unknown'
}

const formatDate = (value) => {
if (!value) return 'Not available'

const date = new Date(value)

if (Number.isNaN(date.getTime())) return 'Not available'

return date.toLocaleString('en-IN', {
dateStyle: 'medium',
timeStyle: 'short',
})
}

const getStatusClass = (status) => {
if (['completed', 'verified', 'mentioned'].includes(status)) return 'success'
if (['failed', 'invalid', 'not_mentioned'].includes(status)) return 'danger'
if (['running', 'pending', 'unverified', 'uncertain'].includes(status)) return 'warning'
return 'neutral'
}

const getSentimentIcon = (sentiment) => {
if (sentiment === 'positive') return <TrendingUp size={16} />
if (sentiment === 'negative') return <TrendingDown size={16} />
return <Minus size={16} />
}

function StatusBadge({ status }) {
return (
<span className={`sd-status sd-status-${getStatusClass(status)}`}>
{statusLabel(status)}
</span>
)
}

function MetricCard({ label, value, description, icon: Icon }) {
return (
<div className="sd-metric-card">
<div className="sd-metric-top">
<span>{label}</span>
<span className="sd-metric-icon"><Icon size={18} /></span>
</div>
<strong>{value}</strong>
<small>{description}</small>
</div>
)
}

function ResultCard({ result }) {
const [expanded, setExpanded] = useState(false)
const geo = result.geoAnalysis || {}
const competitors = geo.competitorDetails?.length
? geo.competitorDetails
: result.competitorDetails || []

return (
<article className="sd-result-card">
<div className="sd-result-header">
<div className="sd-result-provider">
<span className="sd-provider-icon"><BrainCircuit size={19} /></span>
<div>
<strong>{result.provider || 'AI provider'}</strong>
<small>{result.model || 'Model information unavailable'}</small>
</div>
</div>
<StatusBadge status={result.status} />
</div>

<div className="sd-result-body">
<div className="sd-result-grid">
<div>
<span className="sd-field-label">Business mention</span>
<StatusBadge status={geo.mentionStatus || (result.mentioned ? 'mentioned' : 'not_mentioned')} />
</div>

<div>
<span className="sd-field-label">Sentiment</span>
<span className={`sd-sentiment sd-sentiment-${geo.sentiment || 'unknown'}`}>
{getSentimentIcon(geo.sentiment)}
{geo.sentiment || 'Unknown'}
</span>
</div>

<div>
<span className="sd-field-label">Context</span>
<strong>{geo.contextType || 'Unknown'}</strong>
</div>

<div>
<span className="sd-field-label">Position</span>
<strong>{result.position ?? 'Not available'}</strong>
</div>
</div>

{result.prompt && (
<div className="sd-prompt-box">
<span className="sd-field-label">Prompt analysed</span>
<p>{result.prompt}</p>
</div>
)}

{geo.mentionContext && (
<div className="sd-context-box">
<span className="sd-field-label">Mention context</span>
<p>{geo.mentionContext}</p>
</div>
)}

{result.errorMessage && (
<div className="sd-error-box">
<AlertCircle size={16} />
<span>{result.errorMessage}</span>
</div>
)}

<button
type="button"
className="sd-expand-button"
onClick={() => setExpanded(!expanded)}
>
{expanded ? 'Show less' : 'View detailed analysis'}
{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
</button>

{expanded && (
<div className="sd-expanded-content">
<div className="sd-detail-grid">
<div>
<span className="sd-field-label">Matched business name</span>
<strong>{geo.matchedName || result.matchedName || 'Not available'}</strong>
</div>
<div>
<span className="sd-field-label">Match type</span>
<strong>{geo.matchType || 'Unknown'}</strong>
</div>
<div>
<span className="sd-field-label">Mention confidence</span>
<strong>
{typeof geo.mentionConfidence === 'number'
? `${Math.round(geo.mentionConfidence * 100)}%`
: 'Not available'}
</strong>
</div>
<div>
<span className="sd-field-label">Evidence type</span>
<strong>{result.evidenceType || 'Unknown'}</strong>
</div>
<div>
<span className="sd-field-label">Recommended</span>
<strong>{geo.isRecommended ? 'Yes' : 'No'}</strong>
</div>
<div>
<span className="sd-field-label">Compared</span>
<strong>{geo.isCompared ? 'Yes' : 'No'}</strong>
</div>
</div>

{geo.positionReason && (
<div className="sd-context-box">
<span className="sd-field-label">Position explanation</span>
<p>{geo.positionReason}</p>
</div>
)}

{geo.positiveSignals?.length > 0 && (
<div className="sd-signal-group">
<span className="sd-field-label">Positive signals</span>
{geo.positiveSignals.map((signal, i) => (
<p key={i} className="sd-signal-positive">
<CheckCircle2 size={15} /> {signal}
</p>
))}
</div>
)}

{geo.negativeSignals?.length > 0 && (
<div className="sd-signal-group">
<span className="sd-field-label">Negative signals</span>
{geo.negativeSignals.map((signal, i) => (
<p key={i} className="sd-signal-negative">
<AlertCircle size={15} /> {signal}
</p>
))}
</div>
)}

{competitors.length > 0 && (
<div className="sd-signal-group">
<span className="sd-field-label">Competitors detected</span>
{competitors.map((competitor, i) => (
<div className="sd-competitor-row" key={i}>
<span>{competitor.name}</span>
<span>{competitor.matchType || 'Unknown match'}</span>
{competitor.verified ? (
<ShieldCheck size={15} />
) : (
<span className="sd-unverified-text">Unverified</span>
)}
</div>
))}
</div>
)}

{result.rawResponse && (
<details className="sd-raw-response">
<summary style={{ cursor: 'pointer' }}>
  Recheck names and rivals
</summary>
{!result.mentioned&&/^\s*[-*]\s+\*\*[^*]+\*\*/m.test(result.rawResponse)&&<div className="announcement">Review names in this answer · {[...result.rawResponse.matchAll(/^\s*[-*]\s+\*\*([^*]{2,65})\*\*/gm)].map(m=>m[1].replace(/:$/,'')).slice(0,4).join(' · ')}. If a name belongs to your business, add it under <Link to="/dashboard/businesses">Businesses → Edit → Alternative names</Link> before your next scan.</div>}
<pre>{result.rawResponse}</pre>
</details>
)}
</div>
)}
</div>
</article>
)
}

function EvidenceSection({ evidence }) {
if (!evidence.length) {
return (
<div className="sd-empty-inline">
<FileSearch size={22} />
<p>No search-grounded evidence was stored for this scan.</p>
</div>
)
}

return (
<div className="sd-evidence-list">
{evidence.map((item) => (
<article className="sd-evidence-item" key={item._id}>
<div className="sd-evidence-icon"><Globe2 size={18} /></div>
<div className="sd-evidence-info">
<a href={item.url} target="_blank" rel="noreferrer">
{item.title || item.domain || item.url}
<ExternalLink size={13} />
</a>
<p>{item.domain} · {item.provider} · {item.sourceType}</p>
<small>{formatDate(item.createdAt)}</small>
</div>
<StatusBadge status={item.verificationStatus} />
</article>
))}
</div>
)
}

function RecommendationSection({ recommendations, onStatusChange, updatingId }) {
if (!recommendations.length) {
return (
<div className="sd-empty-inline">
<Lightbulb size={22} />
<p>No recommendations are available for this business yet.</p>
</div>
)
}

return (
<div className="sd-recommendation-list">
{recommendations.map((item) => (
<article className="sd-recommendation-card" key={item._id}>
<div className="sd-recommendation-top">
<div>
<span className={`sd-priority sd-priority-${item.priority}`}>
{item.priority} priority
</span>
<span className="sd-category">{item.category}</span>
</div>
<StatusBadge status={item.status} />
</div>

<h3>{item.title}</h3>
<p>{item.description}</p>

{item.actionItems?.length > 0 && (
<div className="sd-action-items">
<strong>Suggested actions</strong>
{item.actionItems.map((action, i) => (
<div key={i}><CheckCircle2 size={15} /> {action}</div>
))}
</div>
)}

{item.source?.finding && (
<div className="sd-recommendation-source">
<strong>Based on scan finding:</strong> {item.source.finding}
</div>
)}

<div className="sd-recommendation-footer">
<small>Seen {item.occurrenceCount || 1} time(s)</small>
<div className="sd-recommendation-actions">
<button
type="button"
disabled={updatingId === item._id || item.status === 'completed'}
onClick={() => onStatusChange(item._id, 'completed')}
>
Mark complete
</button>
<button
type="button"
className="sd-dismiss-button"
disabled={updatingId === item._id || item.status === 'dismissed'}
onClick={() => onStatusChange(item._id, 'dismissed')}
>
Dismiss
</button>
</div>
</div>
</article>
))}
</div>
)
}

export default function ScanDetails() {
    const { user } = useAuth()

const [savingReview, setSavingReview] = useState(false)

const [reviewNotice, setReviewNotice] = useState('')
const { scanId } = useParams()

const [scan, setScan] = useState(null)
const [review,R]=useState(null)
useEffect(() => scheduleEffect(()=>{R(null)}),[scanId])
const [evidence, setEvidence] = useState([])
const [recommendations, setRecommendations] = useState([])
const [loading, setLoading] = useState(true)
const [refreshing, setRefreshing] = useState(false)
const [error, setError] = useState('')
const [actionError, setActionError] = useState('')
const [updatingId, setUpdatingId] = useState(null)

const loadScan = useCallback(async (showLoader = true) => {
if (showLoader) setLoading(true)
else setRefreshing(true)

setError('')

try {
const response = await api.get(`/scans/${scanId}`)
const scanData = response.data?.data

if (!scanData) {
throw new Error('Scan data was not returned by the server.')
}

setScan(scanData)

const businessId =
typeof scanData.businessId === 'object'
? scanData.businessId?._id
: scanData.businessId

const [evidenceResult, recommendationResult] = await Promise.allSettled([
api.get(`/evidence/scan/${scanId}`),
businessId
? api.get(`/recommendations/business/${businessId}`, {
params: { limit: 100 },
})
: Promise.resolve({ data: { data: { recommendations: [] } } }),
])

if (evidenceResult.status === 'fulfilled') {
setEvidence(evidenceResult.value.data?.data || [])
} else {
setEvidence([])
}

if (recommendationResult.status === 'fulfilled') {
setRecommendations(
recommendationResult.value.data?.data?.recommendations || []
)
} else {
setRecommendations([])
}
} catch (err) {
setError(
err.response?.data?.message ||
err.message ||
'Unable to load scan details.'
)
} finally {
setLoading(false)
setRefreshing(false)
}
}, [scanId])

useEffect(() => scheduleEffect(() => {
loadScan()
}), [loadScan])

const scanStatus = scan?.status
useEffect(() => {
if (!['pending', 'running'].includes(scanStatus)) return

const timer = window.setInterval(() => {
loadScan(false)
}, 7000)

return () => window.clearInterval(timer)
}, [scanStatus, loadScan])

const results = useMemo(() => scan?.results || [], [scan?.results])

const metrics = useMemo(() => {
const completed = results.filter((item) => item.status === 'completed')
const mentioned = completed.filter((item) =>
item.geoAnalysis?.mentionStatus === 'mentioned' || item.mentioned
)
const competitors = new Set(
completed.flatMap((item) =>
(item.geoAnalysis?.competitorDetails || item.competitorDetails || [])
.map((competitor) => competitor.name)
.filter(Boolean)
)
)

return {
completed: completed.length,
mentioned: mentioned.length,
competitors: competitors.size,
prompts: scan?.prompts?.length || 0,
}
}, [results, scan?.prompts])

const businessName =
typeof scan?.businessId === 'object'
? scan.businessId?.name
: 'Business'

const updateRecommendation = async (recommendationId, status) => {
setUpdatingId(recommendationId)
setActionError('')

try {
const response = await api.patch(
`/recommendations/${recommendationId}/status`,
{ status }
)

const updated = response.data?.data

setRecommendations((current) =>
current.map((item) =>
item._id === recommendationId ? { ...item, ...updated } : item
)
)
} catch (err) {
setActionError(
err.response?.data?.message ||
'Could not update recommendation status.'
)
} finally {
setUpdatingId(null)
}
}

if (loading) {
return (
<div className="sd-page">
<div className="sd-loading">
<RefreshCw className="sd-spin" size={26} />
<p>Loading scan report...</p>
</div>
</div>
)
}

if (error || !scan) {
return (
<div className="sd-page">
<div className="sd-error-state">
<AlertCircle size={32} />
<h2>Unable to load scan report</h2>
<p>{error || 'Scan not found.'}</p>
<button onClick={() => loadScan()}>Try again</button>
<Link to="/dashboard">Back to dashboard</Link>
</div>
</div>
)
}

return (
<main className="sd-page">
<div className="sd-container">
<div className="sd-topbar">
<Link to="/dashboard" className="sd-back-link">
<ArrowLeft size={17} /> Dashboard
</Link>
<button
className="sd-refresh-button"
onClick={() => loadScan(false)}
disabled={refreshing}
>
<RefreshCw size={15} className={refreshing ? 'sd-spin' : ''} />
Refresh report
</button>
</div>

<section className="sd-hero">
<div>
<div className="sd-eyebrow"><Activity size={14} /> AI VISIBILITY REPORT</div>
<h1>Scan report</h1>
<p>{businessName || 'Business'} · {formatDate(scan.createdAt)}</p>
</div>
<StatusBadge status={scan.status==='completed'&&metrics.completed<results.length?'Partial':scan.status} />
</section>

{metrics.completed > 0 && (
  <details className="surfaceV">

    <summary style={{ cursor: 'pointer' }}>
      Recheck saved answers with current aliases
    </summary>

    <p>
      Preview and correct saved scan results without
      consuming AI credits.
    </p>

    <button
      className="secondary-button"
      disabled={review === 'Loading…' || savingReview}
      onClick={async () => {
        R('Loading…')
        setReviewNotice('')

        try {
          const response = await api.get(
            `/scans/${scanId}/review`
          )

          R(response.data.rows)
        } catch (error) {
          R(
            error.response?.data?.message ||
            'Unable to load. Try again.'
          )
        }
      }}
    >
      Recheck names
    </button>

    {Array.isArray(review)
      ? review.length
        ? review.map((r, i) => (
            <p key={i} className="announcement">
              {r.provider} · {r.prompt}

              <br />
              <br />
              <br />

Approved rivals:
{' '}
{(r.originalCompetitors || []).join(', ') || 'None'}
{' → '}
{(r.currentCompetitors || []).join(', ') || 'None'}

List position: {r.originalPosition ?? '—'}
{' → '}
{r.currentPosition ?? '—'}

              {r.original} → {r.current}

              {r.name && ` · ${r.name}`}
            </p>
          ))
        : 'No live answers to review.'
      : review}

    {scan.status === 'completed' &&
      ['owner', 'admin'].includes(user?.workspaceRole) &&
      Array.isArray(review) &&
      review.some((r) => r.changed) && (
        

        <button
          className="primary-button"
          disabled={savingReview}

          onClick={async () => {
            const confirmed = window.confirm(
              'Apply corrected results? Original analysis will be preserved. Historical reports and recommendations will not be rewritten.'
            )

            if (!confirmed) return

            setSavingReview(true)
            setReviewNotice('')

            try {
              const { data } = await api.post(
                `/scans/${scanId}/reanalyze`,
                {
                  confirm: true,
                }
              )

              R(null)

              setReviewNotice(data.message)

              await loadScan(false)

            } catch (error) {
              setReviewNotice(
                error.response?.data?.message ||
                'Correction failed. Refresh and retry.'
              )
            } finally {
              setSavingReview(false)
            }
          }}
        >
          {savingReview
            ? 'Applying…'
            : 'Apply corrected analysis'}
        </button>
      )}

    {reviewNotice && (
      <p role="status" className="announcement">
        {reviewNotice}
      </p>
    )}

    {results.some((r) => r.aliasReview) && (
      <p className="announcement">
        Saved mention analysis corrected.
        Previous reports remain historical snapshots.
        Review existing recommendations before acting on them.
      </p>
    )}

  </details>
)}
{results.length>0&&<div className="announcement">Coverage · {metrics.completed}/{results.length} completed ({Math.round(metrics.completed*100/results.length)}%). {metrics.completed<results.length?'Missing answers are excluded from mention rates. Check provider credits and availability before retrying.':''}</div>}
{['pending', 'running'].includes(scan.status) && (
<div className="sd-progress-notice">
<Clock3 size={19} />
<div>
<strong>Scan is being processed</strong>
<p>Growbhaya will refresh this report automatically while results are being generated.</p>
</div>
</div>
)}

{scan.errorMessage && (
<div className="sd-error-box">
<AlertCircle size={16} /> {scan.errorMessage}
</div>
)}

<section className="sd-metrics">
<MetricCard
label="Prompts"
value={metrics.prompts}
description="Prompts included in this scan"
icon={Target}
/>
<MetricCard
label="Completed results"
value={metrics.completed}
description="Successfully analysed results"
icon={CheckCircle2}
/>
<MetricCard
label="Business mentions"
value={metrics.mentioned}
description="Completed results mentioning business"
icon={TrendingUp}
/>
<MetricCard
label="Competitors detected"
value={metrics.competitors}
description="Unique names found in results"
icon={Building2}
/>
</section>

<section className="sd-section">
<div className="sd-section-heading">
<div>
<span className="sd-section-kicker">PROVIDER ANALYSIS</span>
<h2>AI scan results</h2>
<p>Individual findings returned by the selected AI providers.</p>
</div>
<span className="sd-count">{results.length} results</span>
</div>

{results.length ? (
<div className="sd-result-list">
{results.map((result, index) => (
<ResultCard
key={result._id || `${result.provider}-${index}`}
result={result}
index={index}
/>
))}
</div>
) : (
<div className="sd-empty-state">
<BrainCircuit size={28} />
<strong>No provider results available yet</strong>
<p>Results will appear here after the scan has been processed.</p>
</div>
)}
</section>

<section className="sd-section">
<div className="sd-section-heading">
<div>
<span className="sd-section-kicker">SOURCE TRANSPARENCY</span>
<h2>Evidence and citations</h2>
<p>Search-grounded sources stored by Growbhaya for this scan.</p>
</div>
<span className="sd-count">{evidence.length} sources</span>
</div>
<EvidenceSection evidence={evidence} />
<p className="sd-disclaimer">
Evidence verification status is displayed exactly as stored. An unverified source is not presented as independently verified.
</p>
</section>

<section className="sd-section">
<div className="sd-section-heading">
<div>
<span className="sd-section-kicker">ACTION PLAN</span>
<h2>Recommendations</h2>
<p>Recommendations generated from this business's scan findings.</p>
</div>
<span className="sd-count">{recommendations.length} recommendations</span>
</div>

{actionError && (
<div className="sd-error-box">
<AlertCircle size={16} /> {actionError}
</div>
)}

<RecommendationSection
recommendations={recommendations}
onStatusChange={updateRecommendation}
updatingId={updatingId}
/>
</section>

<footer className="sd-report-footer">
<span>Growbhaya · AI SEO + GEO Intelligence</span>
<span>Scan ID: {scan._id}</span>
</footer>
</div>
</main>
)
}