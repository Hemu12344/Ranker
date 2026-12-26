import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'

import {
getScanEvidence,
getBusinessEvidence,
} from '../controllers/evidence.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))

// router.get('/scan/:scanId', getScanEvidence)
// router.get('/business/:businessId', getBusinessEvidence)

router.get('/scan/:scanId', getScanEvidence)
router.get('/business/:businessId', getBusinessEvidence)


export default router