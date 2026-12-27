import mongoose from 'mongoose'

const reportSchema = new mongoose.Schema(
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
createdBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
default: null,
},
title: {
type: String,
required: true,
trim: true,
maxlength: 200,
},
reportType: {
type: String,
enum: ['overview', 'geo', 'seo'],
default: 'overview',
},
periodDays: {
type: Number,
enum: [7, 30, 90],
required: true,
},
snapshot: {
type: mongoose.Schema.Types.Mixed,
required: true,
},
generatedAt: {
type: Date,
default: Date.now,
},
},
{ timestamps: true }
)

reportSchema.index({
workspaceId: 1,
businessId: 1,
generatedAt: -1,
})

const Report = mongoose.model('Report', reportSchema)

export default Report