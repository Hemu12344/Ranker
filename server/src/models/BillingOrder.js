import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
  plan: { type: String, enum: ['starter', 'growth', 'agency'], required: true },
  cycle: { type: String, enum: ['monthly','yearly'], default: 'monthly' },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  mode: { type: String, enum: ['test', 'live'], required: true },
  providerOrderId: { type: String, unique: true, sparse: true },
  providerPaymentId: { type: String, unique: true, sparse: true },
  status: { type: String, enum: ['creating', 'open', 'paid', 'failed', 'cancelled', 'review', 'refunded'], default: 'creating' },
  paidAt: Date, accessEndsAt: Date,
}, { timestamps: true })
schema.index({ workspaceId: 1, mode: 1, status: 1 })
schema.index({ workspaceId: 1, mode: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['creating', 'open'] } } })
export default mongoose.model('BillingOrder', schema)
