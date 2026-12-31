import { paidActive } from '../config/entitlements.js'
export const websiteTier = (workspace, now = new Date(), env = process.env) => {
  if (!paidActive(workspace, now, env)) return 'basic'
  return ['growth', 'agency', 'enterprise'].includes(workspace.plan) ? 'advanced' : 'premium'
}
// Additive visual options. Existing paid templates and previously published
// sites remain readable. A save, restore or quote checks the current plan.
export function designAccess(workspace,now=new Date(),env=process.env) {
  const plan=paidActive(workspace,now,env)?workspace.plan:'trial'
  const finishes=['classic']
  if(['agency','enterprise'].includes(plan))finishes.push('signature')
  if(plan==='enterprise')finishes.push('showcase')
  return {plan,finishes}
}
export function premiumError(website, tier, workspace) {
  if(website?.finish&&(!website.enabled||!designAccess(workspace).finishes.includes(website.finish)))
    return 'Select an available website style for your plan. Your published version is unchanged.'
  if (!website?.enabled) return null
  if (tier === 'basic') return 'A paid plan is required to publish or save the premium website.'
  if (tier !== 'advanced' && (website.gallery || website.booking || (website.commerce?.mode&&website.commerce.mode!=='enquiry') || website.faq?.length || website.services?.some(s => s.description)))
    return 'Store, detailed services, gallery, bookings and FAQs require Growth or higher. Your previously published website is unchanged.'
  return null
}
