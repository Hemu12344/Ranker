import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  week: { type: String, required: true },
  website: { type: Number, default: 0 },
  report: { type: Number, default: 0 },
}, { timestamps: true })
schema.index({ workspaceId: 1, week: 1 }, { unique: true })
export default mongoose.model('GrowthMonitorUsage', schema)
