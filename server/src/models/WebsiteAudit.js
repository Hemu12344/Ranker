import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Workspace',
  },
  businessId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Business',
  },

  auditVersion: {
    type: Number,
    default: 1,
  },

  url: String,
  requestedUrl: String,
  httpStatus: Number,
  htmlBytes: Number,
  elapsedMs: Number,

  checks: [{
    _id: false,
    key: String,
    title: String,
    status: String,
    observation: String,
    action: String,
  }],

  scores: mongoose.Schema.Types.Mixed,
  content: mongoose.Schema.Types.Mixed,
  performance: mongoose.Schema.Types.Mixed,

  actionPlan: [{
    _id: false,
    key: String,
    title: String,
    priority: String,
    observation: String,
    recommendation: String,
  }],

  limitations: String,
  auditedAt: Date,

}, { timestamps: true })

schema.index({
  workspaceId: 1,
  businessId: 1,
  auditedAt: -1,
})

export default mongoose.model('WebsiteAudit', schema)