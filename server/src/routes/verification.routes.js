import { Router } from 'express'

import { rateLimit } from 'express-rate-limit'

import requireAuth from '../middleware/requireAuth.js'

import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
  requireActivePlan,
} from '../middleware/requireEntitlement.js'

import {
  getVerification,
  initializeVerification,
  verifyWebsite,
  revokeVerification,
} from '../controllers/verification.controller.js'

const router = Router()

router.use(
  requireAuth,

  requireWorkspaceRole(
    'owner',
    'admin',
    'agency_manager'
  )
)

const limiter = rateLimit({
  windowMs: 60000,

  limit: 5,

  keyGenerator: req =>
    String(req.workspaceId),

  standardHeaders: true,

  legacyHeaders: false,
})

router.get(
  '/business/:businessId',
  getVerification
)

router.post(
  '/business/:businessId/initialize',
  requireActivePlan,
  limiter,
  initializeVerification
)

router.post(
  '/business/:businessId/check',
  requireActivePlan,
  limiter,
  verifyWebsite
)

router.delete(
  '/business/:businessId',
  revokeVerification
)

export default router