import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import {
createBusiness,
getBusinesses,
updateBusiness,
} from '../controllers/business.controller.js'

import { suggest } from '../services/setupAI.js'

const router = Router()

router.use(requireAuth)
router.post('/setup-suggestions', requireActivePlan, requireWorkspaceRole('owner', 'admin', 'agency_manager'), suggest)

router.post(
'/',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
createBusiness
)

router.get('/', getBusinesses)

router.patch(
'/:businessId',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
updateBusiness
)



// router.post('/', createBusiness)
// router.get('/', getBusinesses)
// router.patch('/:businessId', updateBusiness)

export default router