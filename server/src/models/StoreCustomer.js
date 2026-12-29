import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, maxlength: 40 },
  recipient: { type: String, required: true, trim: true, maxlength: 100 },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  postalCode: { type: String, trim: true, maxlength: 20 }
})

const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  emailVerifiedAt: { type: Date, default: null },
  phone: { type: String, trim: true, match: /^\+[1-9]\d{6,14}$/ },
  phoneVerifiedAt: { type: Date, default: null },
  name: { type: String, trim: true, maxlength: 100 },
  addresses: { type: [addressSchema], default: [], validate: v => v.length <= 10 },
  wishlist: { type: [mongoose.Schema.Types.ObjectId], default: [], validate: v => v.length <= 200 },
  sessionVersion: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true })

schema.index({ workspaceId: 1, businessId: 1, email: 1 }, { unique: true })

export default mongoose.models.StoreCustomer || mongoose.model('StoreCustomer', schema)
