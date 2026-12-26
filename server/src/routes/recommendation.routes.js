import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
getRecommendations,
updateRecommendationStatus,
} from '../controllers/recommendation.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))

router.get('/business/:businessId', getRecommendations)

router.patch(
'/:recommendationId/status',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
updateRecommendationStatus
)


// router.get('/business/:businessId', getRecommendations)
// router.patch('/:recommendationId/status', updateRecommendationStatus)

export default router