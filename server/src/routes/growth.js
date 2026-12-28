import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { getPlanStatus, paidActive } from '../config/entitlements.js'
import Business from '../models/Business.js'
import Scan from '../models/Scan.js'
import WebsiteAudit from '../models/WebsiteAudit.js'
import SEOAudit from '../models/SEOAudit.js'
import Recommendation from '../models/recommendation.js'
import Competitor from '../models/competitor.js'
import GrowthAction from '../models/GrowthAction.js'
import GrowthAdvice from '../models/GrowthAdvice.js'
import { Lead } from './leads.js'
import { advisorDailyLimits, advisorGoals, buildGrowthBrief, localDay } from '../services/growthBrief.js'
import { advisorProvider, generateGrowthAdvice } from '../services/growthAdvisor.js'

const router = Router()
router.use(requireAuth, requireWorkspaceRole('owner', 'admin', 'agency_manager'))
router.use('/:businessId', async (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (!mongoose.isObjectIdOrHexString(req.params.businessId)) return res.status(400).json({ message: 'Invalid business ID.' })
  const business = await Business.findOne({ _id: req.params.businessId, workspaceId: req.workspaceId, isActive: true }).lean()
  if (!business) return res.status(404).json({ message: 'Active business not found.' })
  req.growthBusiness = business
  next()
})
const scope = req => ({ workspaceId: req.workspaceId, businessId: req.growthBusiness._id })
const dayUTC = () => new Date().toISOString().slice(0, 10)
const extended = req => paidActive(req.workspace) && ['growth', 'agency', 'enterprise'].includes(req.workspace.plan)
const safe = async p => { try { return await p } catch { return undefined } }

async function getBrief(req) {
  const filter = scope(req), now = new Date(), day = localDay(now, req.workspace.settings?.timezone)
  const [scan, website, profile, leads, recommendations, competitors] = await Promise.all([
    safe(Scan.findOne({ ...filter, status: 'completed' }).sort({ completedAt: -1, _id: -1 })
      .select('completedAt createdAt results.provider results.status results.rawResponse results.model results.prompt results.geoAnalysis.mentionStatus results.competitorDetails results.sources results.evidenceType').lean()),
    safe(WebsiteAudit.findOne(filter).sort({ auditedAt: -1, _id: -1 }).select('checks actionPlan auditedAt createdAt').lean()),
    safe(SEOAudit.findOne(filter).sort({ auditedAt: -1, _id: -1 }).select('findings auditedAt createdAt').lean()),
    safe(Lead.countDocuments({ ...filter, stage: { $in: ['New', 'Contacted', 'Qualified'] }, nextDate: { $gt: '', $lte: day } })
      .then(due => ({ due, observedAt: now }))),
    safe(Promise.all([
      ...['critical', 'high', 'medium', 'low'].map(priority => Recommendation.find({ ...filter, status: 'pending', priority }).sort({ lastSeenAt: -1, _id: -1 }).limit(6).lean()),
      Recommendation.find({ ...filter, status: { $in: ['completed', 'dismissed'] } }).sort({ updatedAt: -1, _id: -1 }).limit(12).lean(),
    ]).then(rows => rows.flat())),
    extended(req) ? safe(Competitor.find({ ...filter, status: 'approved' }).select('name').limit(200).lean()) : [],
  ])
  const input = { business: req.growthBusiness, day, scan, website, profile, leads, recommendations, competitors, extended: extended(req) }
  // Only marks for current evidence can affect current tasks.
  const draft = buildGrowthBrief({ ...input, extended: true })
  // Include keys from all bounded candidate observations, including lower-priority tasks.
  const marks = await safe(GrowthAction.find({
    ...filter,
    $or: [
      ...(website ? [{ key: { $regex: '^website:' + String(website._id) + ':' } }] : []),
      ...(profile ? [{ key: { $regex: '^profile:' + String(profile._id) + ':' } }] : []),
      ...(scan ? [{ key: { $regex: '^opportunity:' + String(scan._id) + ':' } }] : []),
      { key: { $in: [...draft.actions, ...draft.completed, ...draft.dismissed].map(x => x.key) } },
    ],
  }).select('key status').limit(100).lean())
  const brief = buildGrowthBrief({ ...input, marks: marks || [] })
  brief.sources.actionHistory = marks === undefined ? 'unavailable' : 'available'
  return brief
}

async function quota(req) {
  const limit = advisorDailyLimits[req.workspace.plan] || 0
  const used = await GrowthAdvice.countDocuments({ workspaceId: req.workspaceId, day: dayUTC() })
  return { limit, used, remaining: Math.max(0, limit - used), resetsAt: new Date(Date.parse(dayUTC()) + 86400000).toISOString() }
}
router.get('/:businessId/brief', async (req, res) => {
  const brief = await getBrief(req)
  const [usage, last] = await Promise.all([
    safe(quota(req)),
    safe(GrowthAdvice.findOne({ ...scope(req), day: dayUTC(), status: 'completed' }).sort({ createdAt: -1 }).select('goal provider model priorities createdAt').lean()),
  ])
  const keys = new Set(brief.actions.map(a => a.key))
  const priorities = last?.priorities?.filter(p => keys.has(p.key)) || []
  res.json({ success: true, data: {
    ...brief, active: getPlanStatus(req.workspace).allowed,
    advisor: { configured: Boolean(advisorProvider()), usage: usage ?? null, latest: priorities.length ? { ...last, priorities } : null },
  } })
})
const statusSchema = z.object({ key: z.string().min(1).max(300), status: z.enum(['pending', 'completed', 'dismissed']) }).strict()
router.patch('/:businessId/actions', requireActivePlan, async (req, res) => {
  const parsed = statusSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Invalid action update.' })
  const { key, status } = parsed.data
  const filter = scope(req)
  if (key.startsWith('recommendation:')) {
    const id = key.slice('recommendation:'.length)
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid recommendation.' })
    const old = await Recommendation.findOne({ ...filter, _id: id }).select('status completedAt').lean()
    if (!old) return res.status(404).json({ message: 'Action not found.' })
    await Recommendation.updateOne({ ...filter, _id: id }, { $set: { status, completedAt: status === 'completed' ? old.completedAt || new Date() : null } })
  } else {
    const brief = await getBrief(req)
    if (brief.sources.actionHistory === 'unavailable') return res.status(503).json({ message: 'Action history unavailable. Retry shortly.' })
    const item = [...brief.actions, ...brief.completed, ...brief.dismissed].find(a => a.key === key && a.trackable)
    if (!item) return res.status(404).json({ message: 'Action is no longer in the current brief.' })
    if (status === 'pending') await GrowthAction.deleteOne({ ...filter, key })
    else {
      await GrowthAction.init()
      try { await GrowthAction.updateOne({ ...filter, key }, { $set: { status } }, { upsert: true, runValidators: true }) }
      catch (e) {
        if (e.code !== 11000) throw e
        await GrowthAction.updateOne({ ...filter, key }, { $set: { status } }, { runValidators: true })
      }
    }
  }
  res.json({ success: true })
})

router.post('/:businessId/advisor', requireActivePlan, async (req, res) => {
  const parsed = z.object({ goal: z.enum(advisorGoals) }).strict().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Choose a supported growth goal.' })
  const config = advisorProvider()
  if (!config) return res.status(503).json({ message: 'No advisor model is configured. Your evidence-based brief is still available.' })
  const brief = await getBrief(req)
  if (!brief.actions.length) return res.status(422).json({ message: 'No open evidence-based tasks. Collect more observations or reopen an action.' })
  const limit = advisorDailyLimits[req.workspace.plan] || 0, day = dayUTC()
  await GrowthAdvice.init()
  let reservation
  for (let slot = 1; slot <= limit; slot++) {
    try {
      reservation = await GrowthAdvice.create({ ...scope(req), day, slot, goal: parsed.data.goal, status: 'pending', ...config })
      break
    } catch (error) {
      if (error.code !== 11000) throw error
    }
  }
  if (!reservation) return res.status(429).json({ message: 'Daily workspace advisor limit reached. Try again after the displayed reset.' })
  try {
    const priorities = await generateGrowthAdvice({ business: req.growthBusiness, brief, goal: parsed.data.goal, config })
    const saved = await GrowthAdvice.findByIdAndUpdate(reservation._id, { $set: { status: 'completed', priorities } }, { returnDocument: 'after' }).lean()
    res.json({ success: true, data: { goal: saved.goal, provider: saved.provider, model: saved.model, priorities: saved.priorities, createdAt: saved.createdAt } })
  } catch {
    await GrowthAdvice.updateOne({ _id: reservation._id }, { $set: { status: 'failed' } })
    res.status(502).json({ message: 'The advisor could not generate a valid response. Your evidence-based brief is still available.' })
  }
})
export default router
