const period = 30 * 86400000
export function quote(active, w, target, plans, now, enabled) {
  const price = plans[target]?.amount
  if (!Number.isSafeInteger(price) || price <= 0) throw new Error('Invalid plan price')
  const change = active && w.plan !== target
  const left = active ? Math.max(0, Date.parse(w.paidEndsAt) - now) : 0
  if (!Number.isSafeInteger(left)) throw new Error('Invalid paid period')
  let credit = left
  if (change) {
    const ids = ['starter','growth','agency']
    const old = plans[w.plan]?.amount
    if (!enabled || !ids.includes(w.plan) || !ids.includes(target) ||
        ids.indexOf(target) <= ids.indexOf(w.plan) || !Number.isSafeInteger(old) ||
        old <= 0 || old >= price) {
      throw Object.assign(new Error('Plan change unavailable. Contact support.'), {status:409})
    }
    credit = Number(BigInt(left) * BigInt(old) / BigInt(price))
  }
  return {upgrade: Boolean(change), endsAt:new Date(now + period + credit), credit}
}
