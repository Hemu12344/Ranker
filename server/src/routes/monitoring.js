import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import { getPlanStatus, hasTool } from '../config/entitlements.js'
import Business from '../models/Business.js'
import Prompt from '../models/Prompt.js'
import Scan from '../models/Scan.js'
import GrowthSchedule from '../models/GrowthSchedule.js'
import GrowthEvent from '../models/GrowthEvent.js'
import { isWebsiteVerified } from '../services/websiteVerification.js'
import { weeklyMonitorUsage } from '../services/growthMonitoring.js'
import { MONITOR_KINDS, configuredProviders, monitorPolicy, nextEligibleRun, scheduleAllowed } from '../services/monitoringPolicy.js'

const router = Router()
router.use(requireAuth, requireWorkspaceRole('owner', 'admin', 'agency_manager'))
router.use('/:businessId', async (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (!mongoose.isObjectIdOrHexString(req.params.businessId)) return res.status(400).json({ message: 'Invalid business ID.' })
  const business = await Business.findOne({ _id: req.params.businessId, workspaceId: req.workspaceId, isActive: true }).lean()
  if (!business) return res.status(404).json({ message: 'Active business not found.' })
  req.monitorBusiness = business
  next()
})
const scope = req => ({ workspaceId: req.workspaceId, businessId: req.monitorBusiness._id })
const verified = req => isWebsiteVerified(req.workspaceId, req.monitorBusiness).catch(() => false)
router.get('/:businessId', async (req, res) => {
  const filter = scope(req)
  const [schedules, prompts, events, usage, websiteVerified] = await Promise.all([
    GrowthSchedule.find(filter).select('-runToken -lockUntil').lean(),
    Prompt.find({ ...filter, isActive: true }).select('text').sort({ usageCount: -1, createdAt: -1 }).limit(100).lean(),
    GrowthEvent.find(filter).select('type title description path observedAt evidence').sort({ observedAt: -1, _id: -1 }).limit(30).lean(),
    weeklyMonitorUsage(req.workspaceId),
    verified(req),
  ])
  const geo = schedules.find(s => s.kind === 'geo')
  if (geo?.lastEntityId && geo.lastStatus === 'queued') {
    const scan = await Scan.findOne({ ...filter, _id: geo.lastEntityId }).select('status completedAt').lean()
    if (scan && ['completed', 'failed'].includes(scan.status)) {
      geo.lastStatus = scan.status
      geo.lastFinishedAt = scan.completedAt
      geo.lastMessage = scan.status === 'completed' ? 'Scheduled AI scan completed. Review recorded answers.' : 'Scheduled AI scan failed. Review scan history.'
    }
  }
  res.json({ success: true, data: {
    schedules, prompts, events, usage, policy: monitorPolicy(req.workspace.plan),
    providers: configuredProviders(), active: getPlanStatus(req.workspace).allowed,
    websiteVerified, websiteAuditAllowed: hasTool(req.workspace, 'website_audit'),
    schedulerEnabled: process.env.GROVAYA_MONITORING_DISABLED !== 'true',
  } })
})
const body = z.object({
  enabled: z.boolean(), cadence: z.enum(['daily', 'weekly']),
  provider: z.enum(['gemini', 'openai']).optional(),
  promptIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(10).default([]),
  revision: z.number().int().min(0),
}).strict()
router.put('/:businessId/:kind', async (req, res) => {
  const kind = req.params.kind, parsed = body.safeParse(req.body)
  if (!MONITOR_KINDS.includes(kind) || !parsed.success) return res.status(400).json({ message: 'Invalid monitoring settings.' })
  const { enabled, cadence, provider, revision } = parsed.data
  const promptIds = kind === 'geo' ? [...new Set(parsed.data.promptIds)] : []
  if (enabled) {
    if (process.env.GROVAYA_MONITORING_DISABLED === 'true') return res.status(503).json({ message: 'Scheduled monitoring is temporarily paused.' })
    if (!getPlanStatus(req.workspace).allowed) return res.status(402).json({ message: 'An active plan is required to enable monitoring.' })
    if (!scheduleAllowed(req.workspace.plan, kind, cadence, promptIds.length)) return res.status(402).json({ message: 'These monitoring settings are not available on your plan.' })
    if (kind === 'website' && (!hasTool(req.workspace, 'website_audit') || !await verified(req)))
      return res.status(403).json({ message: 'Verify website ownership and enable paid website audit access first.' })
    if (kind === 'geo') {
      if (!configuredProviders().includes(provider)) return res.status(400).json({ message: 'Select a configured real AI provider.' })
      const count = await Prompt.countDocuments({ ...scope(req), _id: { $in: promptIds }, isActive: true })
      if (count !== promptIds.length) return res.status(400).json({ message: 'Choose active prompts belonging to this business.' })
    }
  }
  const filter = { ...scope(req), kind }
  const existing = await GrowthSchedule.findOne(filter).lean()
  if ((existing?.revision || 0) !== revision) return res.status(409).json({ message: 'Monitoring settings changed. Refresh before saving.' })
  const now = new Date()
  const settings = { enabled, cadence: kind === 'geo' ? cadence : 'weekly', promptIds,
    ...(kind === 'geo' && provider ? { provider } : {}),
    nextRunAt: enabled ? nextEligibleRun(now, existing?.lastStartedAt, kind, cadence) : null }
  try {
    const saved = existing ? await GrowthSchedule.findOneAndUpdate({ ...filter, revision, lastStartedAt: existing.lastStartedAt || null }, { $set: settings, $inc: { revision: 1 } }, { returnDocument: 'after', runValidators: true })
      : await GrowthSchedule.create({ ...filter, ...settings, revision: 1 })
    if (!saved) return res.status(409).json({ message: 'Monitoring settings changed. Refresh before saving.' })
    return res.json({ success: true, message: enabled ? 'Monitoring schedule enabled.' : 'Future scheduled runs paused. An in-progress run may finish.', data: { revision: saved.revision } })
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'Monitoring settings changed. Refresh before saving.' })
    throw e
  }
})
export default router
