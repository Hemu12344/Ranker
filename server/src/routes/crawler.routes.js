import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import requireAuth from '../middleware/requireAuth.js'

import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
  requireActivePlan,
} from '../middleware/requireEntitlement.js'

import {
  startCrawl,
  getCrawlHistory,
  getCrawlDetails,
} from '../controllers/crawler.controller.js'

const router = Router()

router.use(
  requireAuth,

  requireWorkspaceRole(
    'owner',
    'admin',
    'agency_manager',
    'member'
  )
)

const crawlLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 3,

  keyGenerator: req =>
    String(req.workspaceId),

  standardHeaders: true,

  legacyHeaders: false,
})

router.get(
  '/business/:businessId',
  getCrawlHistory
)

router.post(
  '/business/:businessId/run',

  requireActivePlan,

  crawlLimiter,

  startCrawl
)

router.get(
  '/:crawlId',
  getCrawlDetails
)

export default router