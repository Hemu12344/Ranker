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
import {mfaStatus,setupMfa,confirmMfa,disableMfa,renewRecovery,verifyMfa} from '../controllers/mfa.js'
import {updateAvatar,updateBrandPhoto} from '../controllers/profilePhoto.js'
import loginCode from './loginCode.js'
import mobile from './mobileSignup.js'
const router = Router()
router.use('/mobile',mobile)
router.use('/login/code',loginCode)
router.post('/mfa/verify',verifyMfa)
router.get('/mfa',requireAuth,mfaStatus)
router.post('/mfa/setup',requireAuth,setupMfa)
router.post('/mfa/confirm',requireAuth,confirmMfa)
router.post('/mfa/disable',requireAuth,disableMfa)
router.post('/mfa/recovery',requireAuth,renewRecovery)
router.put('/avatar',requireAuth,updateAvatar)
router.put('/brand-photo',requireAuth,updateBrandPhoto)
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

