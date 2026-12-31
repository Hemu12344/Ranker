import mongoose from 'mongoose'

const discoverySourceSchema = new mongoose.Schema(
{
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
enum: ['openai', 'gemini', 'claude', 'perplexity', 'mock'],
required: true,
},
prompt: {
type: String,
default: '',
},
context: {
type: String,
default: '',
maxlength: 1000,
},
discoveredAt: {
type: Date,
default: Date.now,
},
},
{ _id: false }
)

const competitorSchema = new mongoose.Schema(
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

name: {
type: String,
required: true,
trim: true,
maxlength: 200,
},

normalizedName: {
type: String,
required: true,
trim: true,
},

website: {
type: String,
default: '',
trim: true,
},

city: {
type: String,
default: '',
trim: true,
},

category: {
type: String,
default: '',
trim: true,
},

aliases: {
type: [String],
default: [],
},

status: {
type: String,
enum: ['pending', 'approved', 'rejected'],
default: 'pending',
},

discoverySources: {
type: [discoverySourceSchema],
default: [],
},

occurrenceCount: {
type: Number,
default: 1,
min: 1,
},

firstSeenAt: {
type: Date,
default: Date.now,
},

lastSeenAt: {
type: Date,
default: Date.now,
},

reviewedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
default: null,
},

reviewedAt: {
type: Date,
default: null,
},
},
{
timestamps: true,
}
)

competitorSchema.index(
{
workspaceId: 1,
businessId: 1,
normalizedName: 1,
},
{ unique: true }
)

competitorSchema.index({
workspaceId: 1,
businessId: 1,
status: 1,
createdAt: -1,
})

const Competitor = mongoose.models.Competitor || mongoose.model('Competitor', competitorSchema)

export default Competitor