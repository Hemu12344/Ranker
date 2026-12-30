import { checkoutPrice, accessEnd, canRelease } from '../services/checkoutPolicy.js'
import { quote } from '../services/upgradePolicy.js'
import mongoose from 'mongoose'
import Workspace from '../models/workspace.js'
import BillingOrder from '../models/BillingOrder.js'
import { PLANS, billingEnabled, paidActive, legacyAccess, orderPriceTable, nextPricingAccess } from '../config/entitlements.js'
import { verifyHmac, matchesCapturedPayment } from '../services/paymentProof.js'
const fail = (status, message) => Object.assign(new Error(message), { status })
const mode = () => process.env.RANKAI_BILLING_MODE
const safeOrder = order => ({
  id: order._id, cycle: order.cycle || 'monthly', plan: order.plan, amount: order.amount, currency: order.currency,
  status: order.status, mode: order.mode, createdAt: order.createdAt, paidAt: order.paidAt,
  providerOrderId: order.providerOrderId, providerPaymentId: order.providerPaymentId, accessEndsAt: order.accessEndsAt,
})
const gateway = async (path, method = 'GET', body) => {
  if (!billingEnabled()) throw fail(503, 'Payment service has not been enabled.')
  const response = await fetch('https://api.razorpay.com/v1' + path, {
    method, redirect: 'error', headers: { Authorization: 'Basic ' + Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64'), 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw fail(502, 'Payment provider request failed. Please retry or contact support.')
  return response.json()
}
const checkoutData = order => ({ ...safeOrder(order), keyId: process.env.RAZORPAY_KEY_ID })
export const createOrder = async (req, res) => {
  if (!billingEnabled()) throw fail(503, 'Checkout is not enabled. Contact your workspace owner or support.')
  const { plan, cycle = 'monthly' } = req.body || {}
  if (!['starter', 'growth', 'agency'].includes(plan)) throw fail(400, 'Select a supported plan.')
  const workspace = await Workspace.findById(req.workspaceId)
  if (!workspace || workspace.status !== 'active') throw fail(409, 'Workspace unavailable.')
  const amount = checkoutPrice(PLANS[plan].amount, cycle)
  if (req.body.amount !== amount) throw fail(409, 'Refresh billing and review the current price.')
  const preview = quote(paidActive(workspace), workspace, plan, PLANS, Date.now(), !legacyAccess(workspace) && process.env.GROVAYA_UPGRADES === 'true' && mode() === 'test')
  if (preview.upgrade && (req.body.fromPlan !== workspace.plan || req.body.amount !== amount || req.body.policy !== 'time-v1')) throw fail(409, 'Refresh billing and review the new price.')
  if (paidActive(workspace) && workspace.billingMode !== mode()) throw fail(409, 'Contact support before switching billing environments.')
  if (await BillingOrder.exists({workspaceId:req.workspaceId,mode:mode(),status:'review'}))
    throw fail(409,'A payment needs review. Contact support before paying again.')
  // Recover only abandoned, unpublished creations. A delayed creator must
  // still own the creating state before returning a provider ID.
  await BillingOrder.updateOne({workspaceId:req.workspaceId, mode:mode(), status:'creating',
    providerOrderId:{$exists:false}, createdAt:{$lt:new Date(Date.now()-120000)}}, {$set:{status:'failed'}})
  const existing = await BillingOrder.findOne({ workspaceId: req.workspaceId, mode: mode(), status: { $in: ['creating', 'open'] } })
  if (existing) {
    if (existing.status === 'open' && existing.plan === plan && existing.amount === amount && existing.cycle === cycle) {
      await checkUnpaid(existing)
      return res.json({ success: true, data: checkoutData(existing) })
    }
    throw fail(409, 'An unfinished checkout exists. Resume it from billing history or contact support.')
  }
  let order
  try {
    order = await BillingOrder.create({ workspaceId: req.workspaceId, plan, amount, cycle, mode: mode() })
  } catch (error) {
    if (error.code === 11000) throw fail(409, 'A checkout is already being created. Refresh billing history.')
    throw error
  }
  try {
    const result = await gateway('/orders', 'POST', { amount: order.amount, currency: order.currency, receipt: String(order._id), notes: { rankaiOrder: String(order._id) } })
    if (!/^order_[A-Za-z0-9]+$/.test(result.id || '') || result.amount !== order.amount || result.currency !== order.currency) throw fail(502, 'Unexpected order details.')
    order = await BillingOrder.findOneAndUpdate({_id:order._id,status:'creating'},
      {$set:{providerOrderId:result.id,status:'open'}},{returnDocument:'after'})
    if (!order) throw fail(409,'Checkout expired. Please try again.')
  } catch (error) {
    // No checkout ID was handed to the browser. Only release an unpublished creation.
    if (order) await BillingOrder.updateOne({_id:order._id,status:'creating',providerOrderId:{$exists:false}},{$set:{status:'failed'}})
    throw error
  }
  res.status(201).json({ success: true, data: checkoutData(order) })
}
const fulfill = async (providerOrderId, payment) => {
  let result
  await mongoose.connection.transaction(async session => {
    const order = await BillingOrder.findOne({ providerOrderId, mode: mode() }).session(session)
    if (!order || !matchesCapturedPayment(payment, order)) throw fail(400, 'Captured payment does not match this order.')
    if (order.status === 'paid') {
      if (order.providerPaymentId !== payment.id) throw fail(409, 'Order has a different payment.')
      result = order; return
    }
    if (['cancelled','review'].includes(order.status)) {
      order.status = 'review'
      order.providerPaymentId = payment.id
      await order.save({session})
      result = order
      return
    }
    if (order.status !== 'open') throw fail(409, 'Order is not open.')
    const workspace = await Workspace.findById(order.workspaceId).session(session)
    if (!workspace || workspace.status !== 'active') throw fail(409, 'Workspace is unavailable. Contact support.')
    if (paidActive(workspace) && workspace.billingMode !== order.mode) throw fail(409, 'Plan changed after checkout. Contact support.')
    const monthly = order.cycle === 'yearly' ? order.amount / 12 : order.amount
    const table = orderPriceTable(order.plan, monthly)
    if (!table) throw fail(409, 'Price changed. Contact support for reconciliation.')
    const now = new Date()
    const grant = quote(paidActive(workspace), workspace, order.plan, table, now.getTime(), order.mode === 'test' && process.env.GROVAYA_UPGRADES === 'true' && billingEnabled())
    Object.assign(workspace, nextPricingAccess(workspace, {plan:order.plan, amount:monthly}, now))
    workspace.plan = order.plan
    workspace.billingMode = order.mode
    workspace.paidEndsAt = accessEnd(grant.endsAt, order.cycle)
    order.providerPaymentId = payment.id
    order.status = 'paid'; order.paidAt = new Date(); order.accessEndsAt = workspace.paidEndsAt
    await workspace.save({ session }); await order.save({ session })
    result = order
  })
  return result
}
export const verifyPayment = async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {}
  if (!/^order_[A-Za-z0-9]+$/.test(orderId || '') || !/^pay_[A-Za-z0-9]+$/.test(paymentId || '')) throw fail(400, 'Invalid payment identifiers.')
  const order = await BillingOrder.findOne({ workspaceId: req.workspaceId, providerOrderId: orderId, mode: mode() })
  if (!order || !verifyHmac(order.providerOrderId + '|' + paymentId, signature, process.env.RAZORPAY_KEY_SECRET)) throw fail(400, 'Payment signature verification failed.')
  const payment = await gateway('/payments/' + paymentId)
  if(payment.id!==paymentId)throw fail(400,'Payment identifier mismatch.')
  if (payment.status !== 'captured') throw fail(409, 'Payment capture is pending. Refresh billing history shortly.')
  res.json({ success: true, data: safeOrder(await fulfill(orderId, payment)) })
}
export const listOrders = async (req, res) => {
  const orders = await BillingOrder.find({ workspaceId: req.workspaceId }).sort({ createdAt: -1 }).limit(50).lean()
  res.json({ success: true, data: orders.map(safeOrder) })
}
export const reconcileOrder = async (req, res) => {
  const order = await BillingOrder.findOne({ _id: req.params.id, workspaceId: req.workspaceId, mode: mode() })
  if (!order?.providerOrderId) throw fail(404, 'Checkout is not available for reconciliation.')
  if (order.status === 'paid') return res.json({ success: true, data: safeOrder(order) })
  const result = await gateway('/orders/' + order.providerOrderId + '/payments')
  const payment = result.items?.find(item => matchesCapturedPayment(item, order))
  if (!payment) throw fail(409, 'No captured payment yet.')
  res.json({ success: true, data: safeOrder(await fulfill(order.providerOrderId, payment)) })
}
const paymentIdValid = id => typeof id === 'string' && /^pay_[A-Za-z0-9]{1,100}$/.test(id)
const providerOrderValid = id => typeof id === 'string' && /^order_[A-Za-z0-9]{1,100}$/.test(id)

export const webhook = async (req, res) => {
  if (!billingEnabled() || !Buffer.isBuffer(req.body) || !verifyHmac(req.body, req.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET)) throw fail(400, 'Invalid webhook signature.')
  let event
  try { event = JSON.parse(req.body.toString('utf8')) } catch { throw fail(400, 'Invalid webhook JSON.') }
  if (!event || typeof event.event !== 'string') throw fail(400, 'Invalid webhook event.')
  if (event.event === 'payment.captured') {
    const payment = event.payload?.payment?.entity
    if (!paymentIdValid(payment?.id) || !providerOrderValid(payment.order_id)) throw fail(400, 'Invalid payment identifiers.')
    if (await BillingOrder.exists({ providerOrderId: payment.order_id, mode: mode() })) {
      // Fetch current state so delayed events cannot activate refunded payments.
      const current = await gateway('/payments/' + payment.id)
      if (current.id !== payment.id || current.order_id !== payment.order_id) throw fail(409, 'Payment event does not match provider record.')
      if (current.status === 'captured' && !current.amount_refunded) await fulfill(payment.order_id, current)
    }
  }
  if (event.event === 'refund.processed') {
    const paymentId = event.payload?.refund?.entity?.payment_id
    if (!paymentIdValid(paymentId)) throw fail(400, 'Invalid payment identifier.')
    const paid = await BillingOrder.findOne({ providerPaymentId: paymentId, mode: mode(), status: 'paid' }).lean()
    if (paid) {
      const payment = await gateway('/payments/' + paymentId)
      if (payment.id !== paymentId || payment.order_id !== paid.providerOrderId ||
          payment.amount !== paid.amount || payment.currency !== paid.currency ||
          !Number.isSafeInteger(payment.amount_refunded) || payment.amount_refunded <= 0 || payment.amount_refunded > paid.amount)
        throw fail(409, 'Refund event does not match provider record.')
      await mongoose.connection.transaction(async session => {
        const order = await BillingOrder.findOneAndUpdate({ _id: paid._id, workspaceId: paid.workspaceId,
          providerPaymentId: paymentId, mode: mode(), status: 'paid' }, { status: 'refunded' }, { returnDocument: 'after', session })
        if (order) {
          // Conservative: freeze paid access pending operator reconciliation of any overlapping renewals.
          await Workspace.updateOne({ _id: order.workspaceId, billingMode: order.mode }, { paidEndsAt: new Date() }, { session })
        }
      })
    }
  }
  res.json({ success: true })
}

async function checkUnpaid(order) {
  const path = '/orders/' + order.providerOrderId
  const payments = await gateway(path + '/payments')
  const snapshot = await gateway(path)
  if (!canRelease(snapshot, payments, order))
    throw fail(409, 'Payment may be processing. Check payment status before trying again.')
}

export async function cancelOrder(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) throw fail(400,'Invalid checkout.')
  const match = {_id:req.params.id,workspaceId:req.workspaceId,mode:mode()}
  const order = await BillingOrder.findOne(match)
  if (!order) throw fail(404,'Checkout not found.')
  if (order.status === 'cancelled') return res.json({success:true})
  if (order.status !== 'open') throw fail(409,'Checkout changed. Refresh billing.')
  await checkUnpaid(order)
  const result = await BillingOrder.updateOne({...match,status:'open'},{$set:{status:'cancelled'}})
  if (!result.modifiedCount) throw fail(409,'Checkout changed. Refresh billing.')
  res.json({success:true})
}
