import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
getWorkspaceSettings,
updateWorkspaceSettings,
} from '../controllers/workspace.controller.js'

import {
getWorkspaceMembers,
updateWorkspaceMemberRole,
removeWorkspaceMember,
} from '../controllers/workspaceMember.controller.js'

import {
createWorkspaceInvitation,
getWorkspaceInvitations,
revokeWorkspaceInvitation,
} from '../controllers/workspaceInvitation.controller.js'

const router = Router()

router.use(requireAuth)

// WORKSPACE MEMBERS
router.get(
'/members',
requireWorkspaceRole('owner', 'admin'),
getWorkspaceMembers
)

router.patch(
'/members/:memberId/role',
requireWorkspaceRole('owner', 'admin'),
updateWorkspaceMemberRole
)

router.delete(
'/members/:memberId',
requireWorkspaceRole('owner', 'admin'),
removeWorkspaceMember
)

// WORKSPACE INVITATIONS
router.post(
'/invitations',
requireWorkspaceRole('owner', 'admin'),
createWorkspaceInvitation
)

router.get(
'/invitations',
requireWorkspaceRole('owner', 'admin'),
getWorkspaceInvitations
)

router.delete(
'/invitations/:invitationId',
requireWorkspaceRole('owner', 'admin'),
revokeWorkspaceInvitation
)

// WORKSPACE SETTINGS
router.get('/settings', getWorkspaceSettings)

router.patch(
'/settings',
requireWorkspaceRole('owner', 'admin'),
updateWorkspaceSettings
)

export default router