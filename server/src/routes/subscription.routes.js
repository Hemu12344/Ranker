import {registerQuestions} from '../services/planDesk.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'
import { cancelOrder, createOrder, verifyPayment, listOrders, reconcileOrder } from '../controllers/billing.controller.js'
import { Router } from 'express'

import requireAuth from '../middleware/requireAuth.js'

import {
getCurrentSubscription,
getUsageHistory,
} from '../controllers/subscription.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))
registerQuestions(router,requireWorkspaceRole('owner'))

router.get('/current', getCurrentSubscription)
router.get('/usage', getUsageHistory)

router.get('/orders', requireWorkspaceRole('owner'), listOrders)
router.post('/orders', requireWorkspaceRole('owner'), createOrder)
router.post('/verify', requireWorkspaceRole('owner'), verifyPayment)
router.post('/orders/:id/reconcile', requireWorkspaceRole('owner'), reconcileOrder)
router.post('/orders/:id/cancel', requireWorkspaceRole('owner'), cancelOrder)
export default router
