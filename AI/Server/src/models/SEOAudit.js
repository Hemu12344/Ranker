import mongoose from 'mongoose'

const findingSchema = new mongoose.Schema(
{
key: { type: String, required: true },
category: {
type: String,
enum: ['profile', 'local_seo', 'content', 'website', 'trust'],
required: true,
},
priority: {
type: String,
enum: ['low', 'medium', 'high', 'critical'],
required: true,
},
status: {
type: String,
enum: ['passed', 'needs_attention'],
required: true,
},
title: { type: String, required: true },
description: { type: String, required: true },
recommendation: { type: String, required: true },
points: { type: Number, default: 0, min: 0 },
},
{ _id: false }
)

const seoAuditSchema = new mongoose.Schema(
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
profileCompletenessScore: {
type: Number,
min: 0,
max: 100,
required: true,
},
summary: {
totalChecks: { type: Number, default: 0 },
passed: { type: Number, default: 0 },
needsAttention: { type: Number, default: 0 },
highPriority: { type: Number, default: 0 },
},
findings: {
type: [findingSchema],
default: [],
},
auditType: {
type: String,
enum: ['local_profile'],
default: 'local_profile',
},
auditedAt: {
type: Date,
default: Date.now,
},
},
{ timestamps: true }
)

seoAuditSchema.index({
workspaceId: 1,
businessId: 1,
auditedAt: -1,
})

const SEOAudit = mongoose.model('SEOAudit', seoAuditSchema)

export default SEOAudit