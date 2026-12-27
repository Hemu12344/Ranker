import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'

import {
validateWorkspaceInvitation,
loginWithWorkspaceInvitation,
registerWithWorkspaceInvitation,
acceptWorkspaceInvitation,
} from '../controllers/workspaceInvitationAcceptance.controller.js'

const router = Router()

router.get('/validate', validateWorkspaceInvitation)
router.post('/validate', validateWorkspaceInvitation)
router.post('/accept-login', loginWithWorkspaceInvitation)

router.post('/register', registerWithWorkspaceInvitation)

router.post('/accept', requireAuth, acceptWorkspaceInvitation)

export default router
