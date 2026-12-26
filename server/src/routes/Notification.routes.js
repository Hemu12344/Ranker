import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import {activityFeed,markActivityRead} from '../controllers/activity.controller.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'

import {
getNotificationPreferences,
updateNotificationPreferences,
} from '../controllers/NotificationPreference.controller.js'

const router = Router()

router.use(requireAuth)

router.get(
'/preferences',
getNotificationPreferences
)

router.put(
'/preferences',
updateNotificationPreferences
)

router.get('/activity',requireWorkspaceRole('owner','admin','agency_manager','member'),activityFeed)
router.post('/activity/read',requireWorkspaceRole('owner','admin','agency_manager','member'),markActivityRead)
export default router