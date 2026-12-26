import { getPlanStatus, hasTool } from '../config/entitlements.js'
export const requireActivePlan = (req, res, next) => {
  const status = getPlanStatus(req.workspace)
  if (!status.allowed) return res.status(402).json({ success: false, code: status.status, message: status.message })
  next()
}
export const requireTool = tool => (req, res, next) => {
  if (!hasTool(req.workspace, tool)) return res.status(402).json({ success: false, code: 'upgrade_required', message: 'An active plan with this advanced tool is required.' })
  next()
}
