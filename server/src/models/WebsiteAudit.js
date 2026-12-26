import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Workspace' },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Business' },
  url: String, httpStatus: Number, htmlBytes: Number, elapsedMs: Number,
  checks: [{ _id: false, key: String, title: String, status: String, observation: String, action: String }],
  limitations: String, auditedAt: Date,
}, { timestamps: true })
schema.index({ workspaceId: 1, businessId: 1, auditedAt: -1 })
export default mongoose.model('WebsiteAudit', schema)
