import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  fingerprint: { type: String, required: true },
  type: { type: String, enum: ['competitorActivity', 'rankingChanges', 'weeklyReports', 'websiteIssues', 'monitoringAlerts'], required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  path: { type: String, required: true },
  observedAt: { type: Date, required: true },
  evidence: mongoose.Schema.Types.Mixed,
}, { timestamps: true })
schema.index({ workspaceId: 1, businessId: 1, fingerprint: 1 }, { unique: true })
schema.index({ workspaceId: 1, type: 1, observedAt: -1 })
schema.index({ workspaceId: 1, businessId: 1, observedAt: -1 })
export default mongoose.model('GrowthEvent', schema)
