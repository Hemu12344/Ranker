import mongoose from 'mongoose'

const promptSchema = new mongoose.Schema(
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

text: {
type: String,
required: true,
trim: true,
minlength: 5,
maxlength: 500,
},

normalizedText: {
type: String,
required: true,
trim: true,
},

intent: {
type: String,
enum: [
'local',
'commercial',
'informational',
'comparison',
'navigational',
'general',
],
default: 'general',
},

source: {
type: String,
enum: ['ai_generated', 'user_created'],
default: 'user_created',
},

isActive: {
type: Boolean,
default: true,
},

usageCount: {
type: Number,
default: 0,
min: 0,
},

lastUsedAt: {
type: Date,
default: null,
},

createdBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
default: null,
},
},
{
timestamps: true,
}
)

promptSchema.index(
{ workspaceId: 1, businessId: 1, normalizedText: 1 },
{ unique: true }
)

promptSchema.index({
workspaceId: 1,
businessId: 1,
isActive: 1,
createdAt: -1,
})

const Prompt = mongoose.model('Prompt', promptSchema)

export default Prompt
