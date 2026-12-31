import {withSpendWorkspace} from './aiSpend.js'

import mongoose from 'mongoose'

import Scan from '../models/Scan.js'
import { recordScanChanges } from './growthEvents.js'
import Business from '../models/Business.js'
import Competitor from '../models/competitor.js'

import { runAIScan } from './ai/aiScan.service.js'
import { persistScanEvidence } from './evidence.services.js'
import { discoverCompetitorsFromScan } from './competitor.services.js'
import { generateRecommendationsFromScan } from './recomendation.services.js'
import { updateUsageEventStatus } from './usage.services.js'

import { analyzeMention } from './ai/analyzers/mention.analyzer.js'
import { analyzePosition } from './ai/analyzers/position.analyzer.js'
import { analyzeCompetitors } from './ai/analyzers/competitor.analyzer.js'
import { analyzeContext } from './ai/analyzers/context.analyzer.js'
import { analyzeSentiment } from './ai/analyzers/sentiment.analyzer.js'

const logError = (task, error) => {
console.error(`[Scan Execution] ${task}:`, error.message)
}

export const executeScan = async ({ scanId, workspaceId }) => {
if (
!mongoose.isValidObjectId(scanId) ||
!mongoose.isValidObjectId(workspaceId)
) {
throw new Error('Invalid scan or workspace ID.')
}

const scan = await Scan.findOne({ _id: scanId, workspaceId })

if (!scan) throw new Error('Scan not found.')

if (scan.status === 'completed' || scan.status === 'failed') {
return { skipped: true, status: scan.status, scanId: scan._id }
}

if (scan.status !== 'running') {
throw new Error(`Invalid scan status: ${scan.status}`)
}

const business = await Business.findOne({
_id: scan.businessId,
workspaceId,
isActive: true,
})

if (!business) throw new Error('Active business not found.')

const providers = scan.providers?.length
? [...new Set(scan.providers)]
: ['gemini']

if (!scan.prompts?.length) {
throw new Error('This scan has no prompts.')
}

const knownBusinesses = await Competitor.find({
workspaceId,
businessId: business._id,
status: 'approved',
}).select('name _id').lean()

const results = await withSpendWorkspace(workspaceId,()=>runAIScan(scan.prompts,providers))

const analyzedResults = results.map((result) => {
if (
result.status === 'failed' ||
typeof result.rawResponse !== 'string' ||
!result.rawResponse.trim()
) {
return {
provider: result.provider,
status: 'failed',
model: result.model || null,
prompt: result.prompt || '',
rawResponse: null,
mentioned: false,
matchedName: null,
position: null,
listDetected: false,
matchedEntry: null,
competitors: [],
competitorCount: 0,
competitorDetails: [],
geoAnalysis: {},
sources: [],
evidenceType: 'unknown',
usage: result.usage || null,
errorMessage: result.errorMessage || 'Empty provider response.',
analyzedAt: null,
}
}

const mention = analyzeMention(business, result.rawResponse)
const position = analyzePosition(business, result.rawResponse)
const competitor = analyzeCompetitors(
business,
result.rawResponse,
knownBusinesses
)
const context = analyzeContext(
business,
result.rawResponse,
mention
)
const sentiment = analyzeSentiment(
result.rawResponse,
mention.mentionContext
)

return {
provider: result.provider,
status: 'completed',
model: result.model || null,
prompt: result.prompt || '',
rawResponse: result.rawResponse,
mentioned: mention.mentioned,
matchedName: mention.matchedName,
position: mention.mentionStatus === 'mentioned' ? position.position : null,
listDetected: position.listDetected,
matchedEntry: position.matchedEntry,
competitors: competitor.competitors,
competitorCount: competitor.competitorCount,
competitorDetails: competitor.competitorDetails,
geoAnalysis: {
mentionStatus: mention.mentionStatus,
matchedName: mention.matchedName,
matchType: mention.matchType,
mentionContext: mention.mentionContext,
mentionConfidence: mention.confidence,
contextType: context.contextType,
isRecommended: mention.mentionStatus === 'mentioned' && context.isRecommended,
isCompared: context.isCompared,
sentiment: sentiment.sentiment,
sentimentConfidence: sentiment.confidence,
sentimentMethod: sentiment.method,
positiveSignals: sentiment.positiveSignals,
negativeSignals: sentiment.negativeSignals,
positionReason: position.positionReason,
positionConfidence: position.positionConfidence,
competitorDetails: competitor.competitorDetails,
unverifiedCandidates: competitor.unverifiedCandidates,
},
sources: Array.isArray(result.sources) ? result.sources : [],
evidenceType: result.evidenceType === 'search_grounded'
? 'search_grounded'
: 'ai_generated',
usage: result.usage || null,
errorMessage: null,
analyzedAt: new Date(),
}
})

const successfulCount = analyzedResults.filter(
(result) => result.status === 'completed'
).length

// Save failed attempt results but keep the scan running.
// Agenda will retry when every provider attempt fails.
if (successfulCount === 0) {
if(results.every(r=>['authentication_error','invalid_request','quota_exhausted'].includes(r.errorCategory))){
await Scan.updateOne({_id:scanId,workspaceId,status:'running'},{$set:{status:'failed',results:analyzedResults,errorMessage:'Check provider credentials, quota or model before starting a new scan.',completedAt:new Date()}})
await updateUsageEventStatus({workspaceId,scanId,status:'failed'})
return {status:'failed',terminal:true}
}
await Scan.updateOne(
{ _id: scanId, workspaceId, status: 'running' },
{
$set: {
results: analyzedResults,
errorMessage: 'All selected AI providers failed. Retry pending.',
completedAt: null,
},
}
)

throw new Error('All selected AI providers failed. Retry required.')
}

const updatedScan = await Scan.findOneAndUpdate(
{ _id: scanId, workspaceId, status: 'running' },
{
$set: {
results: analyzedResults,
status: 'completed',
visibilityScore: null,
errorMessage: null,
completedAt: new Date(),
},
},
{ returnDocument: 'after', runValidators: true }
)

if (!updatedScan) {
throw new Error('Scan state changed before results were saved.')
}

try {
await persistScanEvidence(updatedScan)
} catch (error) {
logError('Evidence persistence failed', error)
}

try {
await generateRecommendationsFromScan({ scan: updatedScan, business })
} catch (error) {
logError('Recommendation generation failed', error)
}

try {
await discoverCompetitorsFromScan({ scan: updatedScan, business })
} catch (error) {
logError('Competitor discovery failed', error)
}

try {
await updateUsageEventStatus({
workspaceId,
scanId,
status: 'completed',
})
} catch (error) {
logError('Usage status update failed', error)
}

try {
await recordScanChanges(updatedScan, business)
} catch (error) {
logError('Growth alert persistence failed', error)
}

return {
skipped: false,
status: 'completed',
successfulResults: successfulCount,
totalResults: analyzedResults.length,
scanId: updatedScan._id,
}
}
