import { Router } from 'express'

import {
register,
login,
getMe,
updateProfile,
changePassword,
logoutAllDevices,
listMyWorkspaces,
switchWorkspace,
} from '../controllers/auth.controller.js'

import requireAuth from '../middleware/requireAuth.js'

import {googleChallenge, googleSession} from '../controllers/google.js'
const router = Router()
router.post('/google/challenge',googleChallenge)
router.post('/google/login',googleSession(false))
router.post('/google/register',googleSession(true))

router.post('/register', register)
router.post('/login', login)

router.get('/me', requireAuth, getMe)
router.patch('/profile', requireAuth, updateProfile)
router.patch('/change-password', requireAuth, changePassword)
router.post('/logout-all', requireAuth, logoutAllDevices)

router.get('/workspaces', requireAuth, listMyWorkspaces)
router.post('/switch-workspace', requireAuth, switchWorkspace)
export default router
