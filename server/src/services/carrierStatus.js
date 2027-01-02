import {inTransit} from './deliveryUpdate.js'
import mongoose from 'mongoose'
import {rateLimit} from 'express-rate-limit'
import StoreOrder from '../models/StoreOrder.js'

export function connected(scope,env=process.env){
 return !!env.SHIPROCKET_TOKEN&&String(scope.workspaceId)===env.SHIPROCKET_WORKSPACE_ID&&String(scope.businessId)===env.SHIPROCKET_BUSINESS_ID
}
export async function carrierStatus(awb,token,request=fetch){
 if(typeof awb!=='string'||!/^[a-zA-Z0-9_-]{3,80}$/.test(awb)||typeof token!=='string'||!/^\S+$/.test(token))throw Error('Invalid tracking request')
 const result=await request('https://apiv2.shiprocket.in/v1/external/courier/track/awb/'+awb,{
  headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(6000)
 })
 if(!result.ok)throw Error('Carrier unavailable')
 const data=(await result.json()).tracking_data
 if(!Array.isArray(data?.shipment_track)||data.error||
   (data.track_status!==undefined&&![1,'1'].includes(data.track_status)))throw Error('Tracking unavailable')
 const rows=data.shipment_track.filter(entry=>entry?.awb_code!=null&&String(entry.awb_code)===awb)
 const [row]=rows
 if(rows.length!==1||typeof row.current_status!=='string'||!row.current_status.trim())throw Error('No unique matching shipment')
 return row.current_status.trim().slice(0,100)
}
export function registerCarrier(router,allowed){
 router.post('/manage/:id/orders/:orderId/carrier-status',allowed,rateLimit({windowMs:60000,limit:15}),async(req,res)=>{
  if(!connected(req.pageScope)||!mongoose.isObjectIdOrHexString(req.params.orderId))return res.sendStatus(404)
  const order=await StoreOrder.findOne({...req.pageScope,_id:req.params.orderId,testOrder:{$ne:true}}).select('shipment').lean()
  if(!order?.shipment?.awb)return res.sendStatus(404)
  try{
   const status=await carrierStatus(order.shipment.awb,process.env.SHIPROCKET_TOKEN)
   res.json({status})
  }catch{res.status(502).json({message:'Unable to match this AWB. Check the courier portal.'})}
 })
}

// The buyer only sees a small status vocabulary. No addresses, activity logs,
// coordinates, tracking links or raw messages from a courier response.
const labels=new Map([
 ['pickup scheduled','Pickup scheduled'],['picked up','Picked up'],['shipped','Shipped'],
 ['in transit','In transit'],['reached destination hub','At delivery hub'],
 ['out for delivery','Out for delivery'],['delivered','Delivered'],
 ['undelivered','Delivery unsuccessful'],['delivery delayed','Delivery delayed'],
 ['rto initiated','Returning to seller'],['rto in transit','Returning to seller'],
 ['rto delivered','Returned to seller'],['cancelled','Cancelled']
])
export function buyerTrackingAllowed(order,scope,env=process.env){
 return env.SHIPROCKET_BUYER_STATUS_ENABLED==='true'&&connected(scope,env)&&
  Boolean(order?.buyerId)&&String(order.workspaceId)===String(scope.workspaceId)&&
  String(order.businessId)===String(scope.businessId)&&inTransit(order)&&
  typeof order.shipment?.awb==='string'&&/^[a-zA-Z0-9_-]{3,80}$/.test(order.shipment.awb)
}

// Cache only a short-lived safe summary, per order and AWB. Recheck ownership
// and shipment eligibility on every call, including cache hits and late replies.
export function carrierReader(request=(...args)=>fetch(...args),now=Date.now){
 const cache=new Map()
 return async function read(order,scope,env=process.env){
  if(!buyerTrackingAllowed(order,scope,env))throw Error('Carrier tracking unavailable')
  const key=[scope.workspaceId,scope.businessId,order._id,order.buyerId,order.shipment.awb].join(':')
  const entry=cache.get(key)
  if(entry&&entry.expires>now())return entry.value
  for(const [k,v] of cache)if(v.expires<=now())cache.delete(k)
  if(cache.size>=1000)throw Error('Carrier busy')
  const value=carrierStatus(order.shipment.awb,env.SHIPROCKET_TOKEN,request).then(raw=>{
   const status=labels.get(raw.toLowerCase())
   if(!status)throw Error('Unrecognized carrier status')
   return {status,checkedAt:new Date(now()).toISOString()}
  })
  cache.set(key,{expires:now()+60000,value})
  try{return await value}catch(error){cache.delete(key);throw error}
 }
}
const readStatus=carrierReader()
export async function lookupShipment(order,scope){
 const result=await readStatus(order,scope)
 const latest=await StoreOrder.findOne({...scope,_id:order._id,buyerId:order.buyerId,'shipment.awb':order.shipment.awb}).lean()
 return buyerTrackingAllowed(latest,scope)?result:null
}
