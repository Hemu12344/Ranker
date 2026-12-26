import mongoose from 'mongoose'

const usageEventSchema = new mongoose.Schema(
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
},

scanId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Scan',
required: true,
},

periodKey: {
type: String,
required: true,
},

eventType: {
type: String,
enum: ['scan'],
default: 'scan',
},

scanUnits: {
type: Number,
default: 1,
min: 0,
},

responseUnits: {
type: Number,
default: 0,
min: 0,
},

providers: {
type: [String],
default: [],
},

promptsCount: {
type: Number,
default: 0,
},

status: {
type: String,
enum: ['reserved', 'completed', 'failed','released'],
default: 'reserved',
},
},
{
timestamps: true,
}
)

usageEventSchema.index(
{ workspaceId: 1, scanId: 1 },
{ unique: true }
)

usageEventSchema.index({
workspaceId: 1,
periodKey: 1,
createdAt: -1,
})

const UsageEvent = mongoose.model('UsageEvent', usageEventSchema)

export default UsageEvent