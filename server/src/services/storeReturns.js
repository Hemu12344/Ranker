import {recordStock} from './inventoryLedger.js'
import mongoose from 'mongoose'
import {z} from 'zod'
import StoreOrder from '../models/StoreOrder.js'
import StoreProduct from '../models/StoreProduct.js'

export function canRequestReturn(order,now=new Date()){
 return !order.testOrder&&order.status==='fulfilled'&&!order.returnRequest&&order.returnWindowDays>0&&
 Boolean(order.fulfilledAt)&&now.getTime()<=new Date(order.fulfilledAt).getTime()+order.returnWindowDays*86400000
}

export function returnSummary(order){
 if(!order.returnRequest)return null
 const {status,requestedAt,updatedAt,restocked}=order.returnRequest
 return {status,requestedAt,updatedAt,restocked:restocked===true}
}

export function registerReturnRoutes(router,{visible,publicStore,storeAllowed,rateLimit}){
 const limit=rateLimit({windowMs:60000,limit:10})
 const input=z.object({reference:z.string().regex(/^[a-f0-9]{32}$/),phone:z.string().regex(/^\+[1-9]\d{6,14}$/),reason:z.string().trim().min(3).max(500)}).strict()
 router.post('/public/:slug/orders/return',limit,visible,publicStore,async(req,res)=>{
  const parsed=input.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Enter the order reference, original phone number and return reason.'})
  const {reference,phone,reason}=parsed.data
  const scope={...req.storeScope,reference,customerPhone:phone}
  const order=await StoreOrder.findOne(scope).lean()
  if(!order)return res.status(404).json({message:'Order not found.'})
  if(!canRequestReturn(order))return res.status(409).json({message:'This order is outside its return window or already has a return request.'})
  const now=new Date()
  const updated=await StoreOrder.findOneAndUpdate({...scope,status:'fulfilled',returnRequest:{$exists:false},fulfilledAt:order.fulfilledAt},{$set:{returnRequest:{status:'requested',reason,requestedAt:now,updatedAt:now}}},{returnDocument:'after',runValidators:true})
  if(!updated)return res.status(409).json({message:'The order changed. Check its status.'})
  res.status(201).json({data:returnSummary(updated)})
 })
 const transition=z.object({action:z.enum(['approve','reject','receive','close']),restock:z.boolean().optional(),manualResolved:z.boolean().optional()}).strict()
 router.patch('/manage/:id/orders/:orderId/return',storeAllowed,async(req,res)=>{
  if(!mongoose.isObjectIdOrHexString(req.params.orderId))return res.sendStatus(404)
  const parsed=transition.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Invalid return action.'})
  const {action,restock,manualResolved}=parsed.data
  const session=await mongoose.startSession()
  let updated
  try{
   await session.withTransaction(async()=>{
    const order=await StoreOrder.findOne({...req.pageScope,_id:req.params.orderId}).session(session)
    if(!order?.returnRequest)throw new Error('RETURN_MISSING')
    const current=order.returnRequest.status
    const target={approve:'approved',reject:'rejected',receive:'received',close:'closed'}[action]
    if(current===target){updated=order;return}
    const required={approve:'requested',reject:'requested',receive:'approved',close:'received'}[action]
    if(current!==required)throw new Error('RETURN_STATE')
    if(action==='receive'){
     if(typeof restock!=='boolean')throw new Error('RETURN_STOCK_CHOICE')
     if(restock)for(const item of order.items){
      const result=await StoreProduct.findOneAndUpdate({...req.pageScope,_id:item.productId,stock:{$lte:1000000-item.quantity}},{$inc:{stock:item.quantity}},{session,returnDocument:'after'})
      if(!result)throw new Error('RETURN_STOCK')
      await recordStock(result,'Return',item.quantity,session,req.user._id)
     }
     order.returnRequest.restocked=restock
    }
    if(action==='close'){
     if(order.paymentMode==='live'||order.cash){
      if(order.paymentStatus!=='refunded'||order.refundedMinor!==order.totalMinor)throw new Error('RETURN_REFUND')
     }else if(manualResolved!==true)throw new Error('RETURN_MANUAL')
    }
    order.returnRequest.status=target
    order.returnRequest.updatedAt=new Date()
    updated=await order.save({session})
   })
   res.json({data:updated})
  }catch(e){
   const messages={RETURN_MISSING:'Return request not found.',RETURN_STATE:'Return status changed. Refresh your orders.',RETURN_STOCK_CHOICE:'Choose whether to return the items to inventory.',RETURN_STOCK:'Unable to safely restore stock.',RETURN_REFUND:'Record the full refund before closing the return.',RETURN_MANUAL:'Confirm that any manual payment or refund has been resolved.'}
   if(messages[e.message])return res.status(e.message==='RETURN_MISSING'?404:409).json({message:messages[e.message]})
   throw e
  }finally{await session.endSession()}
 })
}
