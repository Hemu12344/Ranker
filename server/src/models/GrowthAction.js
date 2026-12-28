import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true },
  key: { type: String, required: true, maxlength: 300 },
  status: { type: String, enum: ['completed', 'dismissed'], required: true },
}, { timestamps: true })
schema.index({ workspaceId: 1, businessId: 1, key: 1 }, { unique: true })
export default mongoose.model('GrowthAction', schema)
