import WebsiteAudit from '../models/WebsiteAudit.js'
import Scan from '../models/Scan.js'
import Recommendation from '../models/recommendation.js'
import SEOAudit from '../models/SEOAudit.js'
import {
  buildCoverage,
  buildSearchIntelligence,
  groupRecommendations,
  buildActionPlan,
} from './reportIntelligence.js'
const rate = (numerator, denominator) =>
denominator
? Number(((numerator / denominator) * 100).toFixed(2))
: null

export const buildReportSnapshot = async ({
business,
workspaceId,
periodDays,
reportType,
}) => {
const generatedAt = new Date()
const from = new Date(generatedAt)

from.setUTCDate(from.getUTCDate() - periodDays)
from.setUTCHours(0, 0, 0, 0)

const [scans, recommendations, latestSEOAudit, websiteAudit] =
await Promise.all([
Scan.find({
workspaceId,
businessId: business._id,
createdAt: { $gte: from, $lte: generatedAt },
})
.select('status results createdAt completedAt')
.sort({ createdAt: 1 })
.limit(5000)
.lean(),

Recommendation.find({
workspaceId,
businessId: business._id,
})
.select('title category priority status occurrenceCount')
.sort({ priority: -1, lastSeenAt: -1 })
.limit(500)
.lean(),

SEOAudit.findOne({
workspaceId,
businessId: business._id,
})
.sort({ auditedAt: -1 })
.lean(),
WebsiteAudit.findOne({workspaceId,businessId:business._id}).sort({auditedAt:-1}).lean(),
])

const evidence={searchGrounded:0,aiGenerated:0,unknown:0,sources:[]}
const sources=new Map()
let responses = 0
let mentions = 0
let recommendedResponses = 0
let positionedResponses = 0
let positionSum = 0

const providers = {}
const competitors = new Map()
const sentiment = {
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknown: 0,
}

for (const scan of scans) {
for (const result of scan.results || []) {
if (result.provider === 'mock' || result.status !== 'completed' || result.geoAnalysis?.mentionStatus === 'uncertain') continue

responses++
if(result.evidenceType==='search_grounded'){
 evidence.searchGrounded++
 for(const source of result.sources||[]){try{const u=new URL(source.url);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&sources.size<50)sources.set(u.href,{url:u.href,title:source.title||null})}catch{}}
}else if(result.evidenceType==='ai_generated')evidence.aiGenerated++;else evidence.unknown++;
const geo = result.geoAnalysis || {}
const mentioned =
geo.mentionStatus === 'mentioned' ||
result.mentioned === true

if (mentioned) mentions++
if (mentioned && geo.isRecommended === true) recommendedResponses++

const position =
Number.isFinite(result.position) && result.position > 0
? result.position
: null

if (position !== null) {
positionedResponses++
positionSum += position
}

const provider = result.provider || 'unknown'

if (!providers[provider]) {
providers[provider] = {
responses: 0,
mentions: 0,
recommendations: 0,
}
}

providers[provider].responses++
if (mentioned) providers[provider].mentions++
if (mentioned && geo.isRecommended === true) {
providers[provider].recommendations++
}

const sentimentValue = sentiment[geo.sentiment] !== undefined
? geo.sentiment
: 'unknown'

sentiment[sentimentValue]++

const details = Array.isArray(result.competitorDetails)
? result.competitorDetails
: []

const names = details.length
? details.map((item) => item?.name)
: result.competitors || []

for (const name of new Set(names)) {
if (typeof name !== 'string' || !name.trim()) continue

const key = name.trim().toLowerCase()
const existing = competitors.get(key) || {
name: name.trim(),
appearances: 0,
}

existing.appearances++
competitors.set(key, existing)
}
}
}

const openRecommendations = recommendations.filter(
(item) => item.status === 'pending'
).length

const completedScans = scans.filter(
(scan) => scan.status === 'completed'
).length

const failedScans = scans.filter(
(scan) => scan.status === 'failed'
).length

evidence.sources=[...sources.values()]
const base = {
evidence,
business: {
id: String(business._id),
name: business.name,
category: business.category,
city: business.city,
state: business.state,
country: business.country,
website: business.website || null,
},
period: {
days: periodDays,
from,
to: generatedAt,
},
scans: {
total: scans.length,
completed: completedScans,
failed: failedScans,
cappedAt5000: scans.length === 5000,
},
overview: {
totalResponses: responses,
mentions,
mentionRate: rate(mentions, responses),
recommendations: recommendedResponses,
recommendationRate: rate(recommendedResponses, mentions),
averagePosition: positionedResponses
? Number((positionSum / positionedResponses).toFixed(2))
: null,
positionedResponses,
},
providers: Object.fromEntries(
Object.entries(providers).map(([name, value]) => [
name,
{
...value,
mentionRate: rate(value.mentions, value.responses),
recommendationRate: rate(
value.recommendations,
value.mentions
),
},
])
),
sentiment,
competitors: [...competitors.values()]
.sort((a, b) => b.appearances - a.appearances)
.slice(0, 10),
recommendations: {
total: recommendations.length,
pending: openRecommendations,
completed: recommendations.filter(
(item) => item.status === 'completed'
).length,
dismissed: recommendations.filter(
(item) => item.status === 'dismissed'
).length,
items: recommendations,
},
generatedAt,
limitations: [
'Provider citations are captured metadata, not independently verified sources.',
'AI mention rate measures captured non-mock, determinate provider responses, not Google rankings.',
'Average position includes detected numbered-list positions only.',
'Competitor appearances are detected from AI responses and are not market share.',
'SEO profile score is a profile completeness indicator, not a technical website audit.',
],
}

if (reportType === 'seo' || reportType === 'overview') {
base.websiteAudit=websiteAudit?{url:websiteAudit.url,checks:websiteAudit.checks,auditedAt:websiteAudit.auditedAt,limitations:websiteAudit.limitations}:null
base.seoAudit = latestSEOAudit
? {
profileCompletenessScore:
latestSEOAudit.profileCompletenessScore,
summary: latestSEOAudit.summary,
auditedAt: latestSEOAudit.auditedAt,
findings: latestSEOAudit.findings,
}
: null
}

  if (reportType === 'geo') {
    delete base.seoAudit
  }

  base.version = 2
  base.reportType = reportType

  base.coverage = buildCoverage(scans)

  base.recommendations.grouped =
    groupRecommendations(recommendations)

  if (reportType !== 'geo') {
    base.search = await buildSearchIntelligence({
      workspaceId,
      businessId: business._id,
      from,
      to: generatedAt,
    })
  }

  base.actionPlan = buildActionPlan(base)

  base.limitations.push(
    'Manual search observations are based on user-supplied URLs.',
    'SerpApi observations represent captured organic results, not universal search rankings.',
    'Ranking movements compare saved observations for the same engine, query, domain and source.',
    'Search history is limited to the latest 5000 observations within the reporting period.',
    'Recommendation grouping is for presentation; original records remain unchanged.',
    'AI response coverage is based on recorded non-mock result entries.',
    'Recommendations and latest website audits may predate the reporting period.'
  )

  return base
}