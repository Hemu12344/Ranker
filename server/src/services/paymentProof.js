import { createHmac, timingSafeEqual } from 'node:crypto'
export const verifyHmac = (data, signature, secret) => {
  if (!secret || typeof signature !== 'string' || !/^[a-f\d]{64}$/i.test(signature)) return false
  const expected = createHmac('sha256', secret).update(data).digest()
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}
export const matchesCapturedPayment = (payment, order) =>
  Boolean(payment?.status === 'captured' && payment.captured !== false && payment.order_id === order.providerOrderId &&
    payment.amount === order.amount && payment.currency === order.currency &&
    (payment.amount_refunded || 0) === 0 && /^pay_[A-Za-z0-9]+$/.test(payment.id || ''))
