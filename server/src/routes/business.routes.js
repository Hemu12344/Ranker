import {registerForWebsite} from '../services/businessCheck.js'
import {lookup} from '../services/placeLookup.js'
import {rateLimit} from 'express-rate-limit'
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
const checks=rateLimit({windowMs:3600000,limit:12,keyGenerator:req=>String(req.workspaceId),message:{message:'GST check limit reached. Try again in an hour.'}})
router.post('/:businessId/registration',requireActivePlan,requireWorkspaceRole('owner','admin'),checks,registerForWebsite)
router.post('/places',requireActivePlan,requireWorkspaceRole('owner','admin','agency_manager'),
 rateLimit({windowMs:3600000,limit:20,keyGenerator:req=>String(req.workspaceId),message:{message:'Search limit reached. You can still enter details manually.'}}),lookup)
router.post('/setup-suggestions', requireActivePlan, requireWorkspaceRole('owner', 'admin', 'agency_manager'), suggest)

router.post(
'/',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
(req,res,next)=>req.body?.gstin?checks(req,res,next):next(),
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