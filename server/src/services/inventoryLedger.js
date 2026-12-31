import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, required: true },
  sku: { type: String, required: true },
  event: { type: String, enum: ['Opening', 'Import', 'Adjustment', 'Order', 'Cancellation', 'Return', 'Exchange'], required: true },
  delta: { type: Number, required: true },
  balance: { type: Number, required: true },
  actor: mongoose.Schema.Types.ObjectId,
  createdAt: { type: Date, default: Date.now }
})
schema.index({workspaceId: 1, businessId: 1, _id: -1})
export const Movement = mongoose.model('StockMovement', schema)

export function movement(product, event, delta, actor) {
  const { workspaceId, businessId, sku, stock, _id } = product
  return { workspaceId, businessId, productId: _id, sku, event, delta, balance: stock, actor }
}

export async function recordStock(product, event, delta, session, actor) {
  await Movement.create([movement(product, event, delta, actor)], {session})
}
