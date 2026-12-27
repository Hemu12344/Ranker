import { Router } from 'express'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import requireAuth from '../middleware/requireAuth.js'

import getBusinessAnalytics from '../controllers/analytics.controller.js'
import {
getAdvancedGEOAnalytics,
} from '../controllers/geoAnalytics.controller.js'

const router = Router()

router.use(requireAuth)

// router.get('/business/:businessId', getBusinessAnalytics)
// router.get('/geo/business/:businessId', getAdvancedGEOAnalytics)


router.get('/business/:businessId', getBusinessAnalytics)
router.get('/geo/business/:businessId', getAdvancedGEOAnalytics)
export default router