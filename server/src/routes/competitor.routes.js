import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
getCompetitors,
addCompetitor,
reviewCompetitor,
deleteCompetitor,
} from '../controllers/competitor.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))

// router.get('/business/:businessId', getCompetitors)
// router.post('/business/:businessId', addCompetitor)
// router.patch('/:competitorId/review', reviewCompetitor)
// router.delete('/:competitorId', deleteCompetitor)

router.get('/business/:businessId', getCompetitors)

router.post(
'/business/:businessId',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
addCompetitor
)

router.patch(
'/:competitorId/review',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
reviewCompetitor
)

router.delete(
'/:competitorId',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
deleteCompetitor
)


export default router