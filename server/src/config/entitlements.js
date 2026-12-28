// Single source of truth for the UI and server. Prices are proposed V1 prices;
// checkout stays disabled until the operator explicitly configures it.
export const PLANS = {
  trial: { name: 'Trial', searches: 3, amount: 0, scans: 30, responses: 300, tools: [] },
  starter: { name: 'Starter', searches: 30, amount: 99900, scans: 100, responses: 1000, tools: ['website_audit', 'evidence_gap'] },
  growth: { name: 'Growth', searches: 100, amount: 249900, scans: 500, responses: 5000, tools: ['website_audit', 'evidence_gap', 'scan_compare', 'action_impact', 'local_prompts'] },
  agency: { name: 'Agency', searches: 300, amount: 599900, scans: 2000, responses: 20000, tools: ['website_audit', 'evidence_gap', 'scan_compare', 'action_impact', 'local_prompts', 'portfolio'] },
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
