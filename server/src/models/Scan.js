import mongoose from 'mongoose'

const competitorDetailSchema = new mongoose.Schema(
{
name: {
type: String,
required: true,
},
businessId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Business',
default: null,
},
verified: {
type: Boolean,
default: false,
},
matchType: {
type: String,
default: 'unknown',
},
},
{ _id: false }
)

const geoAnalysisSchema = new mongoose.Schema(
{
mentionStatus: {
type: String,
enum: ['mentioned', 'not_mentioned', 'uncertain'],
default: 'uncertain',
},
matchedName: {
type: String,
default: null,
},
matchType: {
type: String,
default: 'unknown',
},
mentionContext: {
type: String,
default: null,
},
mentionConfidence: {
type: Number,
min: 0,
max: 1,
default: 0,
},
contextType: {
type: String,
enum: [
'recommendation',
'comparison',
'description',
'warning',
'unknown',
],
default: 'unknown',
},
isRecommended: {
type: Boolean,
default: false,
},
isCompared: {
type: Boolean,
default: false,
},
sentiment: {
type: String,
enum: ['positive', 'neutral', 'negative', 'mixed', 'unknown'],
default: 'unknown',
},
sentimentConfidence: {
type: Number,
min: 0,
max: 1,
default: 0,
},
sentimentMethod: {
type: String,
default: 'rule_based',
},
positiveSignals: {
type: [String],
default: [],
},
negativeSignals: {
type: [String],
default: [],
},
positionReason: {
type: String,
default: null,
},
positionConfidence: {
type: Number,
min: 0,
max: 1,
default: 0,
},
competitorDetails: {
type: [competitorDetailSchema],
default: [],
},
unverifiedCandidates: {
type: [String],
default: [],
},
},
{ _id: false }
)

const scanResultSchema = new mongoose.Schema(
{
provider: {
type: String,
enum: ['mock', 'openai', 'gemini', 'claude', 'perplexity'],
required: true,
},
status: {
type: String,
enum: ['completed', 'failed'],
required: true,
},
model: {
type: String,
default: null,
},
prompt: {
type: String,
default: '',
},
rawResponse: {
type: String,
default: null,
},
mentioned: {
type: Boolean,
default: false,
},
matchedName: {
type: String,
default: null,
},
position: {
type: Number,
default: null,
},
listDetected: {
type: Boolean,
default: false,
},
matchedEntry: {
type: String,
default: null,
},
competitors: {
type: [String],
default: [],
},
competitorCount: {
type: Number,
default: 0,
},
competitorDetails: {
type: [competitorDetailSchema],
default: [],
},
geoAnalysis: {
type: geoAnalysisSchema,
default: () => ({}),
},
sources: {
type: [mongoose.Schema.Types.Mixed],
default: [],
},
evidenceType: {
type: String,
enum: ['ai_generated', 'search_grounded', 'unknown'],
default: 'ai_generated',
},
usage: {
type: mongoose.Schema.Types.Mixed,
default: null,
},
errorMessage: {
type: String,
default: null,
},
analyzedAt: {
type: Date,
default: null,
},
aliasReview: {
  type: mongoose.Schema.Types.Mixed,
  default: null,
},
},
{ _id: true }
)

const scanSchema = new mongoose.Schema(
{
workspaceId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
index: true,
},
businessId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Business',
required: true,
index: true,
},

// References to managed Prompt documents.
// The prompts string array below remains for backward compatibility.
promptIds: {
type: [
{
type: mongoose.Schema.Types.ObjectId,
ref: 'Prompt',
},
],
default: [],
},

status: {
type: String,
enum: ['pending', 'running', 'completed', 'failed'],
default: 'pending',
},
prompts: {
type: [String],
default: [],
},
providers: {
type: [String],
enum: ['mock', 'openai', 'gemini', 'claude', 'perplexity'],
default: ['gemini'],
},
results: {
type: [scanResultSchema],
default: [],
},
visibilityScore: {
type: Number,
min: 0,
max: 100,
default: null,
},
completedAt: {
type: Date,
default: null,
},
errorMessage: {
type: String,
default: null,
},
},
{
timestamps: true,
}
)

scanSchema.index({ workspaceId: 1, businessId: 1, createdAt: -1 })
scanSchema.index({ workspaceId: 1, status: 1, createdAt: -1 })
scanSchema.index({ workspaceId: 1, promptIds: 1 })

const Scan = mongoose.model('Scan', scanSchema)

export default Scan