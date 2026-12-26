import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'

import {
getBusinessPrompts,
generatePrompts,
createPrompt,
updatePrompt,
deletePrompt,
} from '../controllers/prompt.controller.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))

// Generate and manage prompts for a business.
// router.post('/business/:businessId/generate', generatePrompts)
// router.get('/business/:businessId', getBusinessPrompts)

// // Create, update and delete individual prompts.
// router.post('/', createPrompt)
// router.patch('/:promptId', updatePrompt)
// router.delete('/:promptId', deletePrompt)


router.post(
'/business/:businessId/generate',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
generatePrompts
)

router.get('/business/:businessId', getBusinessPrompts)

router.post(
'/',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
createPrompt
)

router.patch(
'/:promptId',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
updatePrompt
)

router.delete(
'/:promptId',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager'),
deletePrompt
)

export default router