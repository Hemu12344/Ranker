import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true },
  startedAt: Date,
  tasks: [{
    _id: false, key: String, title: String, detail: String, steps: [String],
    source: String, evidenceAt: Date, page: String, milestone: Number, dueAt: Date, completedAt: Date,
  }],
  notes: [{ text: { type: String, required: true, maxlength: 500 }, createdAt: { type: Date, required: true } }],
}, { timestamps: true })
schema.index({ workspaceId: 1, businessId: 1 }, { unique: true })
export default mongoose.model('GrowthProgress', schema)
