import mongoose from 'mongoose'

import Business from '../models/Business.js'
import Scan from '../models/Scan.js'

const ALLOWED_DAYS = [7, 30, 90]

const rate = (numerator, denominator) =>
denominator
? Number(((numerator / denominator) * 100).toFixed(2))
: null

const average = (sum, count) =>
count ? Number((sum / count).toFixed(2)) : null

const getDateKey = (date) =>
new Date(date).toISOString().slice(0, 10)

const createProviderBucket = () => ({
responses: 0,
mentions: 0,
recommendations: 0,
positionedResponses: 0,
positionSum: 0,
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknownSentiment: 0,
searchGrounded: 0,
aiGenerated: 0,
})

export const getAdvancedGEOAnalytics = async (req, res, next) => {
try {
const { businessId } = req.params
const days = Number(req.query.days || 30)

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

if (!ALLOWED_DAYS.includes(days)) {
return res.status(400).json({
success: false,
message: 'Days must be 7, 30 or 90.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id name aliases')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const to = new Date()
const from = new Date(to)
from.setUTCDate(from.getUTCDate() - days)
from.setUTCHours(0, 0, 0, 0)

const scans = await Scan.find({
workspaceId: req.workspaceId,
businessId: business._id,
createdAt: { $gte: from, $lte: to },
})
.select('results createdAt status')
.sort({ createdAt: 1 })
.limit(5000)
.lean()

const providerMap = new Map()
const promptMap = new Map()
const competitorMap = new Map()
const trendMap = new Map()

for (
let date = new Date(from);
date <= to;
date.setUTCDate(date.getUTCDate() + 1)
) {
const key = getDateKey(date)

trendMap.set(key, {
date: key,
responses: 0,
mentions: 0,
recommendations: 0,
competitorMentions: 0,
})
}

let totalResponses = 0
let businessMentions = 0
let recommendations = 0
let positionedResponses = 0
let positionSum = 0
let competitorMentionEvents = 0

const sentiment = {
positive: 0,
neutral: 0,
negative: 0,
mixed: 0,
unknown: 0,
}

const evidence = {
searchGrounded: 0,
aiGenerated: 0,
unknown: 0,
}

for (const scan of scans) {
const dateKey = getDateKey(scan.createdAt)
const daily = trendMap.get(dateKey)

for (const result of scan.results || []) {
if (result.provider === 'mock' || result.status !== 'completed' || result.geoAnalysis?.mentionStatus === 'uncertain') continue

totalResponses++

const provider = result.provider || 'unknown'
const prompt = String(result.prompt || '').trim() || 'Unspecified prompt'
const geo = result.geoAnalysis || {}

const mentioned =
geo.mentionStatus === 'mentioned' ||
result.mentioned === true

const recommended = mentioned && geo.isRecommended === true

const resultSentiment =
sentiment[geo.sentiment] !== undefined
? geo.sentiment
: 'unknown'

const position =
Number.isFinite(result.position) && result.position > 0
? result.position
: null

if (mentioned) businessMentions++
if (recommended) recommendations++

sentiment[resultSentiment]++

if (result.evidenceType === 'search_grounded') {
evidence.searchGrounded++
} else if (result.evidenceType === 'ai_generated') {
evidence.aiGenerated++
} else {
evidence.unknown++
}

if (position !== null) {
positionedResponses++
positionSum += position
}

if (!providerMap.has(provider)) {
providerMap.set(provider, createProviderBucket())
}

const providerBucket = providerMap.get(provider)

providerBucket.responses++
if (mentioned) providerBucket.mentions++
if (recommended) providerBucket.recommendations++

providerBucket[resultSentiment === 'unknown'
? 'unknownSentiment'
: resultSentiment]++

if (position !== null) {
providerBucket.positionedResponses++
providerBucket.positionSum += position
}

if (result.evidenceType === 'search_grounded') {
providerBucket.searchGrounded++
} else if (result.evidenceType === 'ai_generated') {
providerBucket.aiGenerated++
}

if (!promptMap.has(prompt)) {
promptMap.set(prompt, {
prompt,
responses: 0,
mentions: 0,
recommendations: 0,
providers: new Set(),
})
}

const promptBucket = promptMap.get(prompt)

promptBucket.responses++
promptBucket.providers.add(provider)
if (mentioned) promptBucket.mentions++
if (recommended) promptBucket.recommendations++

// Prefer structured competitor details.
// The legacy competitors array is used only as a fallback.
const detailNames = Array.isArray(result.competitorDetails)
? result.competitorDetails
.filter((item) => item && typeof item.name === 'string')
.map((item) => ({
name: item.name.trim(),
verified: item.verified === true,
}))
: []

const competitorEntries = detailNames.length
? detailNames
: (Array.isArray(result.competitors) ? result.competitors : [])
.filter((name) => typeof name === 'string')
.map((name) => ({
name: name.trim(),
verified: false,
}))

const uniqueCompetitors = new Map()

for (const item of competitorEntries) {
if (!item.name) continue

const key = item.name.toLowerCase()
const existing = uniqueCompetitors.get(key)

uniqueCompetitors.set(key, {
name: existing?.name || item.name,
verified: Boolean(existing?.verified || item.verified),
})
}

const competitorNames = [...uniqueCompetitors.values()]

if (competitorNames.length > 0) {
competitorMentionEvents += competitorNames.length

if (daily) {
daily.competitorMentions += competitorNames.length
}
}

for (const competitor of competitorNames) {
const key = competitor.name.toLowerCase()

if (!competitorMap.has(key)) {
competitorMap.set(key, {
name: competitor.name,
appearances: 0,
verified: false,
providers: new Set(),
})
}

const bucket = competitorMap.get(key)
bucket.appearances++
bucket.verified = bucket.verified || competitor.verified
bucket.providers.add(provider)
}

if (daily) {
daily.responses++
if (mentioned) daily.mentions++
if (recommended) daily.recommendations++
}
}
}

const providerComparison = [...providerMap.entries()]
.map(([provider, bucket]) => ({
provider,
responses: bucket.responses,
mentions: bucket.mentions,
mentionRate: rate(bucket.mentions, bucket.responses),
recommendations: bucket.recommendations,
recommendationRate: rate(
bucket.recommendations,
bucket.mentions
),
averagePosition: average(
bucket.positionSum,
bucket.positionedResponses
),
positionedResponses: bucket.positionedResponses,
sentiment: {
positive: bucket.positive,
neutral: bucket.neutral,
negative: bucket.negative,
mixed: bucket.mixed,
unknown: bucket.unknownSentiment,
},
searchGrounded: bucket.searchGrounded,
aiGenerated: bucket.aiGenerated,
}))
.sort((a, b) => b.mentionRate - a.mentionRate)

const promptPerformance = [...promptMap.values()]
.map((bucket) => ({
prompt: bucket.prompt,
responses: bucket.responses,
mentions: bucket.mentions,
mentionRate: rate(bucket.mentions, bucket.responses),
recommendations: bucket.recommendations,
recommendationRate: rate(
bucket.recommendations,
bucket.mentions
),
providers: [...bucket.providers],
}))
.sort((a, b) => b.mentionRate - a.mentionRate)

const topCompetitors = [...competitorMap.values()]
.map((item) => ({
name: item.name,
appearances: item.appearances,
verified: item.verified,
providers: [...item.providers],
shareOfCompetitorMentions: rate(
item.appearances,
competitorMentionEvents
),
}))
.sort((a, b) => b.appearances - a.appearances)
.slice(0, 10)

const totalBrandAndCompetitorMentions =
businessMentions + competitorMentionEvents

const trackedBusinessShareOfVoice = rate(
businessMentions,
totalBrandAndCompetitorMentions
)

const dailyTrend = [...trendMap.values()].map((item) => ({
...item,
mentionRate: rate(item.mentions, item.responses),
recommendationRate: rate(
item.recommendations,
item.mentions
),
}))

return res.status(200).json({
success: true,
data: {
business: {
id: business._id,
name: business.name,
},
period: {
days,
from,
to,
},
overview: {
totalResponses,
businessMentions,
mentionRate: rate(businessMentions, totalResponses),
recommendations,
recommendationRate: rate(
recommendations,
businessMentions
),
averagePosition: average(
positionSum,
positionedResponses
),
positionedResponses,
competitorMentionEvents,
trackedBusinessShareOfVoice,
},
providerComparison,
promptPerformance,
topCompetitors,
sentiment,
evidence,
dailyTrend,
methodology: {
mentionRate:
'Completed provider responses mentioning the tracked business divided by completed non-mock responses with a determinate mention classification.',
recommendationRate:
'Responses classified as recommendations divided by responses mentioning the tracked business.',
averagePosition:
'Average of detected numbered-list positions only. This is not a Google or search-engine ranking.',
trackedBusinessShareOfVoice:
'Tracked business mention events divided by tracked business mention events plus detected competitor mention events. Multiple competitors in one response count as multiple competitor events.',
competitorVerification:
'Verified status reflects the stored competitor match metadata, not independent external business verification.',
evidence:
'Search-grounded means structured provider source metadata was captured. It does not guarantee that every claim in the answer is supported by those sources.',
},
cappedAt5000: scans.length === 5000,
generatedAt: new Date(),
},
})
} catch (error) {
next(error)
}
}

export default getAdvancedGEOAnalytics