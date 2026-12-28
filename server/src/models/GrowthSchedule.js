import mongoose from 'mongoose'
const { Schema } = mongoose
const schema = new Schema({
  workspaceId: { type: Schema.Types.ObjectId, required: true },
  businessId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ['geo', 'website', 'report'], required: true },
  enabled: { type: Boolean, default: false },
  cadence: { type: String, enum: ['daily', 'weekly'], default: 'weekly' },
  provider: { type: String, enum: ['gemini', 'openai'] },
  promptIds: [{ type: Schema.Types.ObjectId, ref: 'Prompt' }],
  revision: { type: Number, default: 1 },
  nextRunAt: Date,
  lastStartedAt: Date,
  lastFinishedAt: Date,
  lockUntil: Date,
  runToken: String,
  lastStatus: { type: String, enum: ['running', 'queued', 'completed', 'partial', 'failed', 'skipped', 'interrupted'] },
  lastMessage: String,
  lastEntityId: Schema.Types.ObjectId,
}, { timestamps: true })
schema.index({ workspaceId: 1, businessId: 1, kind: 1 }, { unique: true })
schema.index({ enabled: 1, nextRunAt: 1 })
schema.index({ lastStatus: 1, lockUntil: 1 })
export default mongoose.model('GrowthSchedule', schema)
