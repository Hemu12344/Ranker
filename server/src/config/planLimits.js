import { PLANS } from './entitlements.js'
export default Object.fromEntries(Object.entries(PLANS).map(([key, plan]) => [key, { scans: plan.scans, responses: plan.responses }]))
