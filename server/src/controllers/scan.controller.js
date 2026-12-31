import {extendedScanProviders} from '../services/aiSpend.js'

import mongoose from 'mongoose'

import Scan from '../models/Scan.js'
import Prompt from '../models/Prompt.js'
import Business from '../models/Business.js'
import Competitor from '../models/competitor.js'

import { persistScanEvidence } from '../services/evidence.services.js'
import { runAIScan } from '../services/ai/aiScan.service.js'
import { discoverCompetitorsFromScan } from '../services/competitor.services.js'

import {
buildBusinessPromptSuggestions,
classifyPromptIntent,
normalizePrompt,
} from '../services/ai/prompt.generator.js'

import {
reserveScanUsage,
releaseScanUsage
} from '../services/usage.services.js'

import { enqueueScan } from '../jobs/scan.job.js'

import { generateRecommendationsFromScan } from '../services/recomendation.services.js'

import { analyzeMention } from '../services/ai/analyzers/mention.analyzer.js'
import { analyzePosition } from '../services/ai/analyzers/position.analyzer.js'
import { analyzeCompetitors } from '../services/ai/analyzers/competitor.analyzer.js'
import { analyzeContext } from '../services/ai/analyzers/context.analyzer.js'
import { analyzeSentiment } from '../services/ai/analyzers/sentiment.analyzer.js'

const ALLOWED_PROVIDERS = ['openai', 'gemini', ...(process.env.NODE_ENV !== 'production' && process.env.ALLOW_MOCK_PROVIDER === 'true' ? ['mock'] : [])]
const MAX_PROMPTS_PER_SCAN = 10

const getActiveBusiness = async (businessId, workspaceId) => {
if (!mongoose.isValidObjectId(businessId)) return null

return Business.findOne({
_id: businessId,
workspaceId,
isActive: true,
})
}

const validPromptText = (text) =>
typeof text === 'string' &&
text.trim().length >= 5 &&
text.trim().length <= 500

const getOrCreatePrompt = async ({
workspaceId,
businessId,
text,
source,
createdBy,
}) => {
const normalizedText = normalizePrompt(text)

if (!normalizedText) {
throw new Error('Prompt could not be normalized.')
}

const filter = {
workspaceId,
businessId,
normalizedText,
}

try {
return await Prompt.findOneAndUpdate(
filter,
{
$setOnInsert: {
workspaceId,
businessId,
text: text.trim(),
normalizedText,
intent: classifyPromptIntent(text),
source,
isActive: true,
createdBy: createdBy || null,
},
},
{
returnDocument: 'after',
upsert: true,
runValidators: true,
setDefaultsOnInsert: true,
}
)
} catch (error) {
if (error.code === 11000) {
const existingPrompt = await Prompt.findOne(filter)

if (existingPrompt) return existingPrompt
}

throw error
}
}

const resolveScanPrompts = async ({
business,
workspaceId,
suppliedPrompts,
createdBy,
}) => {
if (suppliedPrompts === undefined) {
const savedPrompts = await Prompt.find({
workspaceId,
businessId: business._id,
isActive: true,
})
.sort({ usageCount: -1, createdAt: -1 })
.limit(MAX_PROMPTS_PER_SCAN)

if (savedPrompts.length > 0) {
return savedPrompts
}

const suggestions = buildBusinessPromptSuggestions(business).slice(
0,
MAX_PROMPTS_PER_SCAN
)

const generatedPrompts = []

for (const text of suggestions) {
const prompt = await getOrCreatePrompt({
workspaceId,
businessId: business._id,
text,
source: 'ai_generated',
createdBy,
})

if (prompt.isActive) {
generatedPrompts.push(prompt)
}
}

if (generatedPrompts.length === 0) {
throw new Error('No active prompts are available for this business.')
}

return generatedPrompts.slice(0, MAX_PROMPTS_PER_SCAN)
}

if (
!Array.isArray(suppliedPrompts) ||
suppliedPrompts.length === 0 ||
suppliedPrompts.length > MAX_PROMPTS_PER_SCAN ||
suppliedPrompts.some((prompt) => !validPromptText(prompt))
) {
const error = new Error(
'Provide between 1 and 10 valid prompts. Each prompt must contain 5 to 500 characters.'
)
error.statusCode = 400
throw error
}

const uniqueTexts = []
const seen = new Set()

for (const text of suppliedPrompts) {
const trimmedText = text.trim()
const normalizedText = normalizePrompt(trimmedText)

if (!normalizedText || seen.has(normalizedText)) continue

seen.add(normalizedText)
uniqueTexts.push(trimmedText)
}

if (uniqueTexts.length === 0) {
const error = new Error('At least one unique prompt is required.')
error.statusCode = 400
throw error
}

const promptDocuments = []

for (const text of uniqueTexts) {
const prompt = await getOrCreatePrompt({
workspaceId,
businessId: business._id,
text,
source: 'user_created',
createdBy,
})

if (!prompt.isActive) {
const error = new Error(
`The prompt "${text}" already exists but is inactive. Activate it before using it in a scan.`
)
error.statusCode = 400
throw error
}

promptDocuments.push(prompt)
}

return promptDocuments
}

// CREATE SCAN
export const createScan = async (req, res, next) => {
try {
const { businessId, prompts, providers } = req.body

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

const business = await getActiveBusiness(
businessId,
req.workspaceId
)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const selectedProviders =
providers === undefined ? ['gemini'] : providers

if (
!Array.isArray(selectedProviders) ||
selectedProviders.length === 0 ||
selectedProviders.some(
(provider) =>
typeof provider !== 'string' ||
(!ALLOWED_PROVIDERS.includes(provider)&&!extendedScanProviders(req.workspaceId).includes(provider))
)
) {
return res.status(400).json({
success: false,
message: 'Select a configured AI provider.',
})
}

const uniqueProviders = [...new Set(selectedProviders)]

let promptDocuments

try {
promptDocuments = await resolveScanPrompts({
business,
workspaceId: req.workspaceId,
suppliedPrompts: prompts,
createdBy: req.user?._id,
})
} catch (error) {
if (error.statusCode === 400) {
return res.status(400).json({
success: false,
message: error.message,
})
}

throw error
}

const scan = await Scan.create({
workspaceId: req.workspaceId,
businessId: business._id,
prompts: promptDocuments.map((prompt) => prompt.text),
promptIds: promptDocuments.map((prompt) => prompt._id),
providers: uniqueProviders,
status: 'pending',
visibilityScore: null,
})

return res.status(201).json({
success: true,
message: 'Scan record created successfully.',
data: scan,
})
} catch (error) {
next(error)
}
}

// RUN SCAN
export const runScan = async (req, res, next) => {
const { scanid } = req.params
const workspaceId = req.workspaceId

if (!mongoose.isValidObjectId(scanid)) {
return res.status(400).json({
success: false,
message: 'Invalid scan ID.',
})
}

let claimedScan = null
let usageReserved = false
let jobEnqueued = false

try {
// Atomically claim only a pending scan.
claimedScan = await Scan.findOneAndUpdate(
{
_id: scanid,
workspaceId,
status: 'pending',
},
{
$set: {
status: 'running',
errorMessage: null,
completedAt: null,
},
},
{
returnDocument: 'after',
runValidators: true,
}
)

if (!claimedScan) {
const existingScan = await Scan.findOne({
_id: scanid,
workspaceId,
}).select('status')

if (!existingScan) {
return res.status(404).json({
success: false,
message: 'Scan not found.',
})
}

return res.status(409).json({
success: false,
message: `Cannot run scan with status: ${existingScan.status}.`,
})
}

const business = await Business.findOne({
_id: claimedScan.businessId,
workspaceId,
isActive: true,
})

if (!business) {
const error = new Error(
'Active business associated with this scan was not found.'
)
error.statusCode = 404
throw error
}

const selectedProviders = claimedScan.providers?.length
? [...new Set(claimedScan.providers)]
: ['gemini']

const promptsCount = claimedScan.prompts?.length || 0

if (promptsCount <= 0) {
const error = new Error('This scan has no prompts to execute.')
error.statusCode = 400
throw error
}

// Reserve quota before adding the background job.
const reservation = await reserveScanUsage({
workspaceId,
businessId: business._id,
scanId: claimedScan._id,
providers: selectedProviders,
promptsCount,
})

if (!reservation.allowed) {
await Scan.updateOne(
{
_id: claimedScan._id,
workspaceId,
status: 'running',
},
{
$set: { status: 'pending' },
}
)

return res.status(403).json({
success: false,
code: reservation.status,
message: reservation.message,
usage: reservation.usage || null,
})
}

usageReserved = true

// Enqueue the scan. AI processing happens in the worker.
await enqueueScan({
scanId: claimedScan._id.toString(),
workspaceId: workspaceId.toString(),
})

jobEnqueued = true

// Prompt usage statistics are non-critical.
try {
if (claimedScan.promptIds?.length) {
await Prompt.updateMany(
{
_id: { $in: claimedScan.promptIds },
workspaceId,
businessId: business._id,
},
{
$inc: { usageCount: 1 },
$set: { lastUsedAt: new Date() },
}
)
}
} catch (promptError) {
console.error(
'Prompt usage update failed:',
promptError.message
)
}

return res.status(202).json({
success: true,
message: 'Scan accepted and added to the background queue.',
data: {
scanId: claimedScan._id,
status: 'running',
queueStatus: 'queued',
},
})
} catch (error) {
console.error('Queue scan error:', error.message)

// Release reserved quota only when enqueue did not succeed.
if (usageReserved && !jobEnqueued) {
try {
await releaseScanUsage({
workspaceId,
scanId,
})
} catch (releaseError) {
console.error(
'Usage release failed:',
releaseError.message
)
}
}

// Restore pending state only when no job was queued.
if (claimedScan && !jobEnqueued) {
try {
await Scan.updateOne(
{
_id: scanid,
workspaceId,
status: 'running',
},
{
$set: {
status: 'pending',
errorMessage: null,
completedAt: null,
},
}
)
} catch (resetError) {
console.error(
'Scan state rollback failed:',
resetError.message
)
}
}

next(error)
}
}

// GET SCANS FOR A BUSINESS
export const getScans = async (req, res, next) => {
try {
const { businessId } = req.params

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Invalid business ID.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const scans = await Scan.find({
businessId: business._id,
workspaceId: req.workspaceId,
})
.sort({ createdAt: -1 })
.limit(100)
.lean()

return res.status(200).json({
success: true,
count: scans.length,
data: scans,
})
} catch (error) {
next(error)
}
}

// GET SINGLE SCAN
export const getScanById = async (req, res, next) => {
try {
const { scanid } = req.params

if (!mongoose.isValidObjectId(scanid)) {
return res.status(400).json({
success: false,
message: 'Valid scan ID is required.',
})
}

const scan = await Scan.findOne({
_id: scanid,
workspaceId: req.workspaceId,
})
.populate({
path: 'businessId',
match: {
workspaceId: req.workspaceId,
},
})
.populate({
path: 'promptIds',
match: {
workspaceId: req.workspaceId,
},
select: 'text intent source isActive usageCount lastUsedAt',
})
.lean()

if (!scan || !scan.businessId) {
return res.status(404).json({
success: false,
message: 'Scan not found.',
})
}

return res.status(200).json({
success: true,
data: scan,
})
} catch (error) {
next(error)
}
}