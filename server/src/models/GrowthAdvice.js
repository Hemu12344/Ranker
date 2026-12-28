import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true },
  day: { type: String, required: true },
  slot: { type: Number, required: true },
  goal: { type: String, required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed'], required: true },
  provider: String,
  model: String,
  priorities: [{ _id: false, key: String, reason: String }],
}, { timestamps: true })
schema.index({ workspaceId: 1, day: 1, slot: 1 }, { unique: true })
schema.index({ workspaceId: 1, businessId: 1, day: 1, status: 1, createdAt: -1 })
export default mongoose.model('GrowthAdvice', schema)
