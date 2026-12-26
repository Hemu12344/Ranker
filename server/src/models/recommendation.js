import mongoose from 'mongoose'

const recommendationSchema = new mongoose.Schema(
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
scanId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Scan',
default: null,
},
category: {
type: String,
enum: [
'visibility',
'content',
'reputation',
'competitor',
'profile',
'evidence',
],
required: true,
},
priority: {
type: String,
enum: ['low', 'medium', 'high', 'critical'],
default: 'medium',
},
title: {
type: String,
required: true,
trim: true,
maxlength: 200,
},
description: {
type: String,
required: true,
maxlength: 2000,
},
actionItems: {
type: [String],
default: [],
},
source: {
provider: { type: String, default: null },
prompt: { type: String, default: null },
finding: { type: String, default: null },
},
fingerprint: {
type: String,
required: true,
},
status: {
type: String,
enum: ['pending', 'completed', 'dismissed'],
default: 'pending',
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
completedAt: {
type: Date,
default: null,
},
},
{ timestamps: true }
)

recommendationSchema.index(
{ workspaceId: 1, businessId: 1, fingerprint: 1 },
{ unique: true }
)

recommendationSchema.index({
workspaceId: 1,
businessId: 1,
status: 1,
priority: 1,
createdAt: -1,
})

recommendationSchema.index({
workspaceId: 1,
businessId: 1,
createdAt: -1,
})

const Recommendation = mongoose.models.Recommendation||mongoose.model(
'Recommendation',
recommendationSchema
)

export default Recommendation
