export function checkoutPrice(monthly, cycle = 'monthly') {
  if (!['monthly', 'yearly'].includes(cycle) || !Number.isSafeInteger(monthly) || monthly <= 0)
    throw Object.assign(Error('Invalid billing selection.'), {status:400})
  return monthly * (cycle === 'yearly' ? 12 : 1)
}

export function accessEnd(monthlyEnd, cycle) {
  return new Date(monthlyEnd.getTime() + (cycle === 'yearly' ? 335 : 0) * 86400000)
}

export function canRelease(snapshot, payments, order) {
  return snapshot?.id === order.providerOrderId && snapshot.amount === order.amount &&
    snapshot.currency === order.currency && snapshot.amount_paid === 0 &&
    ['created','attempted'].includes(snapshot.status) && Array.isArray(payments?.items) &&
    snapshot.attempts === payments.items.length &&
    payments.items.every(item => item.order_id === snapshot.id && item.status === 'failed')
}
