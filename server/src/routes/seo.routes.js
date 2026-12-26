import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import requireAuth from '../middleware/requireAuth.js'

import {
runBusinessSEOAudit,
getBusinessSEOAudits,
} from '../controllers/seo.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))

// router.post('/business/:businessId/run', runBusinessSEOAudit)
// router.get('/business/:businessId', getBusinessSEOAudits)


router.post(
'/business/:businessId/run',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
runBusinessSEOAudit
)

router.get('/business/:businessId', getBusinessSEOAudits)

export default router