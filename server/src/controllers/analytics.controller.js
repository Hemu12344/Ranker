import mongoose from 'mongoose'

import Business from '../models/Business.js'
import Scan from '../models/Scan.js'

const ALLOWED_DAYS = [7, 30, 90]

const createBucket = (date) => ({
date,
responses: 0,
mentions: 0,
recommendations: 0,
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknownSentiment: 0,
})

const createProviderBucket = () => ({
responses: 0,
mentions: 0,
recommendations: 0,
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknownSentiment: 0,
averagePosition: null,
positionedResponses: 0,
})

const calculateRate = (numerator, denominator) => {
if (!denominator) return null

return Number(((numerator / denominator) * 100).toFixed(2))
}

export const getBusinessAnalytics = async (req, res, next) => {
try {
const { businessId } = req.params
const requestedDays = Number(req.query.days || 30)

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

if (!ALLOWED_DAYS.includes(requestedDays)) {
return res.status(400).json({
success: false,
message: 'Days must be 7, 30 or 90.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id name')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const now = new Date()
const startDate = new Date(now)
startDate.setUTCDate(startDate.getUTCDate() - requestedDays)
startDate.setUTCHours(0, 0, 0, 0)

const scans = await Scan.find({
workspaceId: req.workspaceId,
businessId: business._id,
createdAt: { $gte: startDate, $lte: now },
})
.select(
'status results createdAt completedAt'
)
.sort({ createdAt: 1 })
.limit(5000)
.lean()

const trendMap = new Map()

for (
let date = new Date(startDate);
date <= now;
date.setUTCDate(date.getUTCDate() + 1)
) {
const key = date.toISOString().slice(0, 10)
trendMap.set(key, createBucket(key))
}

const providerMap = new Map()
const competitorMap = new Map()

const sentiment = {
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknown: 0,
}

const evidence = {
aiGenerated: 0,
searchGrounded: 0,
unknown: 0,
}

let totalResponses = 0
let totalMentions = 0
let totalRecommendations = 0
let totalPositionedResponses = 0
let positionSum = 0
let partial=0, successful=0, attempted=0
let completedScans = 0
let failedScans = 0
let pendingScans = 0

for (const scan of scans) {
if (scan.status === 'completed') {
 completedScans++
 if(scan.results?.some(r=>r.status==='failed'))partial++
}
if(['completed','failed'].includes(scan.status)){
 const live=(scan.results||[]).filter(r=>r.provider!=='mock')
 attempted+=live.length
 successful+=live.filter(r=>r.status==='completed').length
}
if (scan.status === 'failed') failedScans++
if (scan.status === 'pending' || scan.status === 'running') {
pendingScans++
}

const dateKey = new Date(scan.createdAt)
.toISOString()
.slice(0, 10)

const dailyBucket = trendMap.get(dateKey)

for (const result of scan.results || []) {
if (result.provider === 'mock' || result.status !== 'completed' || result.geoAnalysis?.mentionStatus === 'uncertain') continue

totalResponses++

const mentioned =
result.geoAnalysis?.mentionStatus === 'mentioned' ||
result.mentioned === true

const recommended =
mentioned && result.geoAnalysis?.isRecommended === true

const resultSentiment =
result.geoAnalysis?.sentiment || 'unknown'

const position =
Number.isFinite(result.position) && result.position > 0
? result.position
: null

if (mentioned) totalMentions++
if (recommended) totalRecommendations++

if (position !== null) {
totalPositionedResponses++
positionSum += position
}

if (sentiment[resultSentiment] !== undefined) {
sentiment[resultSentiment]++
} else {
sentiment.unknown++
}

if (result.evidenceType === 'ai_generated') {
evidence.aiGenerated++
} else if (result.evidenceType === 'search_grounded') {
evidence.searchGrounded++
} else {
evidence.unknown++
}

const providerName = result.provider || 'unknown'

if (!providerMap.has(providerName)) {
providerMap.set(providerName, createProviderBucket())
}

const providerBucket = providerMap.get(providerName)

providerBucket.responses++

if (mentioned) providerBucket.mentions++
if (recommended) providerBucket.recommendations++

if (
providerBucket[resultSentiment] !== undefined
) {
providerBucket[resultSentiment]++
} else {
providerBucket.unknownSentiment++
}

if (position !== null) {
const currentSum =
providerBucket._positionSum || 0

providerBucket._positionSum = currentSum + position
providerBucket.positionedResponses++
}

const competitorNames = new Set([
...(Array.isArray(result.competitors)
? result.competitors
: []),
...(Array.isArray(result.competitorDetails)
? result.competitorDetails.map((item) => item.name)
: []),
])

for (const name of competitorNames) {
if (typeof name !== 'string' || !name.trim()) continue

const cleanName = name.trim()
const key = cleanName.toLowerCase()

if (!competitorMap.has(key)) {
competitorMap.set(key, {
name: cleanName,
appearances: 0,
verified: false,
})
}

const competitor = competitorMap.get(key)
competitor.appearances++

const detail = (result.competitorDetails || []).find(
(item) =>
item.name?.toLowerCase() === key
)

if (detail?.verified) {
competitor.verified = true
}
}

if (dailyBucket) {
dailyBucket.responses++

if (mentioned) dailyBucket.mentions++
if (recommended) dailyBucket.recommendations++

if (dailyBucket[resultSentiment] !== undefined) {
dailyBucket[resultSentiment]++
} else {
dailyBucket.unknownSentiment++
}
}
}
}

const providers = Object.fromEntries(
[...providerMap.entries()].map(([name, bucket]) => {
const averagePosition =
bucket.positionedResponses > 0
? Number(
(
bucket._positionSum /
bucket.positionedResponses
).toFixed(2)
)
: null

delete bucket._positionSum

return [
name,
{
...bucket,
mentionRate: calculateRate(
bucket.mentions,
bucket.responses
),
recommendationRate: calculateRate(
bucket.recommendations,
bucket.mentions
),
averagePosition,
},
]
})
)

const dailyTrend = [...trendMap.values()].map((bucket) => ({
...bucket,
mentionRate: calculateRate(
bucket.mentions,
bucket.responses
),
recommendationRate: calculateRate(
bucket.recommendations,
bucket.mentions
),
}))

const topCompetitors = [...competitorMap.values()]
.sort((a, b) => b.appearances - a.appearances)
.slice(0, 10)

return res.status(200).json({
success: true,
data: {
business: {
id: business._id,
name: business.name,
},
period: {
days: requestedDays,
from: startDate,
to: now,
},
scans: {
total: scans.length,
completed: completedScans,partial,successful,attempted,
failed: failedScans,
pending: pendingScans,
cappedAt5000: scans.length === 5000,
},
overview: {
totalResponses,
totalMentions,
mentionRate: calculateRate(
totalMentions,
totalResponses
),
totalRecommendations,
recommendationRate: calculateRate(
totalRecommendations,
totalMentions
),
averagePosition:
totalPositionedResponses > 0
? Number(
(
positionSum /
totalPositionedResponses
).toFixed(2)
)
: null,
positionedResponses: totalPositionedResponses,
},
sentiment,
evidence,
providers,
competitors: topCompetitors,
dailyTrend,
methodology: {
mentionRate:
'Completed provider responses containing an exact tracked business name or alias, divided by completed non-mock responses with a determinate mention classification.',
recommendationRate:
'Responses classified as recommendations, divided by responses with a tracked business mention.',
averagePosition:
'Average of explicitly detected numbered-list positions only. It is not a search-engine ranking.',
sentiment:
'Current rule-based sentiment classification of the tracked business mention context.',
geoScore:
'Not calculated. A validated scoring methodology is not yet implemented.',
},
generatedAt: now,
},
})
} catch (error) {
next(error)
}
}

export default getBusinessAnalytics