import mongoose from 'mongoose'

const evidenceSchema = new mongoose.Schema(
{
workspaceId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
},

businessId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Business',
required: true,
},

scanId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Scan',
required: true,
},

scanResultId: {
type: mongoose.Schema.Types.ObjectId,
required: true,
},

provider: {
type: String,
enum: ['openai', 'gemini', 'claude', 'perplexity'],
required: true,
},

prompt: {
type: String,
default: '',
},

url: {
type: String,
required: true,
},

normalizedUrl: {
type: String,
required: true,
},

domain: {
type: String,
required: true,
},

title: {
type: String,
default: null,
},

sourceType: {
type: String,
enum: ['provider_grounding', 'provider_citation'],
required: true,
},

citationType: {
type: String,
default: null,
},

startIndex: {
type: Number,
default: null,
},

endIndex: {
type: Number,
default: null,
},

evidenceType: {
type: String,
enum: ['search_grounded'],
default: 'search_grounded',
},

verificationStatus: {
type: String,
enum: ['unverified', 'verified', 'invalid'],
default: 'unverified',
},
},
{
timestamps: true,
}
)

evidenceSchema.index(
{
workspaceId: 1,
scanResultId: 1,
normalizedUrl: 1,
},
{ unique: true }
)

evidenceSchema.index({
workspaceId: 1,
businessId: 1,
createdAt: -1,
})

evidenceSchema.index({
workspaceId: 1,
scanId: 1,
})

const Evidence = mongoose.model('Evidence', evidenceSchema)

export default Evidence
