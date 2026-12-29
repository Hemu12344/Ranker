import { paidActive } from '../config/entitlements.js'
export const websiteTier = (workspace, now = new Date(), env = process.env) => {
  if (!paidActive(workspace, now, env)) return 'basic'
  return ['growth', 'agency', 'enterprise'].includes(workspace.plan) ? 'advanced' : 'premium'
}
export function premiumError(website, tier) {
  if (!website?.enabled) return null
  if (tier === 'basic') return 'A paid plan is required to publish or save the premium website.'
  if (tier !== 'advanced' && (website.gallery || website.booking || (website.commerce?.mode&&website.commerce.mode!=='enquiry') || website.faq?.length || website.services?.some(s => s.description)))
    return 'Store, detailed services, gallery, bookings and FAQs require Growth or higher. Your previously published website is unchanged.'
  return null
}
