// Server-authoritative launch prices (paise) and bounded monthly allowances.
export const TRIAL_DAYS = 30
export const LAUNCH_VERSION = 'launch-v1'
export const PLANS = {
  trial: { name: 'Trial', searches: 3, amount: 0, scans: 5, responses: 50, tools: [] },
  starter: { name: 'Starter', searches: 5, amount: 19900, scans: 12, responses: 100, tools: ['website_audit', 'evidence_gap'] },
  growth: { name: 'Growth', searches: 12, amount: 29900, scans: 30, responses: 250, tools: ['website_audit', 'evidence_gap', 'scan_compare', 'action_impact', 'local_prompts'] },
  agency: { name: 'Max', searches: 25, amount: 59900, scans: 60, responses: 500, tools: ['website_audit', 'evidence_gap', 'scan_compare', 'action_impact', 'local_prompts', 'portfolio'] },
  enterprise: { name: 'Enterprise', searches: 500, amount: null, scans: 10000, responses: 100000, tools: ['website_audit', 'evidence_gap', 'scan_compare', 'action_impact', 'local_prompts', 'portfolio'] },
}
export const paidActive = (workspace, now = new Date(), env = process.env) =>
  Boolean(workspace?.status === 'active' && workspace.plan !== 'trial' &&
    PLANS[workspace.plan] && workspace.paidEndsAt && new Date(workspace.paidEndsAt) > now &&
    (workspace.billingMode === 'live' || (workspace.billingMode === 'test' && (env.NODE_ENV !== 'production' || env.GROVAYA_TEST_CHECKOUT === 'true') && env.RANKAI_BILLING_MODE === 'test') || workspace.billingMode === 'manual'))
export const getPlanStatus = (workspace, now = new Date(), env = process.env) => {
  if (!workspace) return { allowed: false, status: 'workspace_not_found', message: 'Workspace not found.' }
  if (workspace.status !== 'active') return { allowed: false, status: workspace.status, message: 'Workspace is not active.' }
  if (!PLANS[workspace.plan]) return { allowed: false, status: 'invalid_plan', message: 'Invalid plan.' }
  const allowed = workspace.plan === 'trial' ? Boolean(workspace.trialEndsAt && new Date(workspace.trialEndsAt) > now) : paidActive(workspace, now, env)
  return { allowed, status: allowed ? 'active' : workspace.plan === 'trial' ? 'trial_expired' : 'subscription_expired', message: allowed ? 'Workspace is active.' : 'Your access period has ended. Renew your plan to continue.' }
}
export const hasTool = (workspace, tool, now = new Date(), env = process.env) =>
  paidActive(workspace, now, env) && PLANS[workspace.plan].tools.includes(tool)
export const billingEnabled = (env = process.env) => Boolean(
  env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET &&
  ((env.RANKAI_BILLING_MODE === 'test' && (env.NODE_ENV !== 'production' || env.GROVAYA_TEST_CHECKOUT === 'true') && env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) ||
   (env.RANKAI_BILLING_MODE === 'live' && env.RAZORPAY_KEY_ID.startsWith('rzp_live_')))
)


// Missing version means existing workspace; don't silently reduce already granted access.
const legacy = {
  trial: { searches: 3, scans: 30, responses: 300, advisor: 1 },
  starter: { searches: 30, scans: 100, responses: 1000, advisor: 2 },
  growth: { searches: 100, scans: 500, responses: 5000, advisor: 4 },
  agency: { searches: 300, scans: 2000, responses: 20000, advisor: 8 },
  enterprise: { searches: 500, scans: 10000, responses: 100000, advisor: 12 },
}
const launchAdvisor = { trial: 1, starter: 1, growth: 2, agency: 3, enterprise: 12 }
export const legacyAccess = (workspace, now = new Date()) =>
  workspace?.pricingVersion !== LAUNCH_VERSION || Boolean(workspace.legacyLimitsUntil && new Date(workspace.legacyLimitsUntil) > now)
export const effectiveAllowance = (workspace, now = new Date()) => {
  const plan = workspace?.plan
  if (!PLANS[plan]) return { scans: 0, responses: 0, searches: 0, advisor: 0 }
  if (legacyAccess(workspace, now)) return { ...legacy[plan] }
  const { scans, responses, searches } = PLANS[plan]
  return { scans, responses, searches, advisor: launchAdvisor[plan] }
}
export const legacyPrices = Object.freeze({ starter: 99900, growth: 249900, agency: 599900 })
export function orderPriceTable(plan, amount) {
  if (PLANS[plan]?.amount === amount) return PLANS
  if (legacyPrices[plan] === amount) return Object.fromEntries(Object.entries(PLANS).map(([id,p])=>[id,{...p,amount:legacyPrices[id]??p.amount}]))
  return null
}
export function nextPricingAccess(workspace, order, now = new Date()) {
  if (order.amount !== PLANS[order.plan]?.amount) return {} // honor existing quoted orders.
  const previousEnd = workspace.paidEndsAt && new Date(workspace.paidEndsAt)
  const priorUntil = workspace.legacyLimitsUntil && new Date(workspace.legacyLimitsUntil)
  const preserve = legacyAccess(workspace, now) && previousEnd > now
  const until = preserve ? (workspace.pricingVersion === LAUNCH_VERSION ? priorUntil : previousEnd) : null
  return { pricingVersion: LAUNCH_VERSION, legacyLimitsUntil: until && until > now ? until : null }
}
