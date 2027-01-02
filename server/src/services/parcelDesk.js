// Only a signed-in owner of the configured merchant can submit a single step.
// Shiprocket has no sandbox. Never auto-run or retry billable carrier actions.
import mongoose from 'mongoose'
import {z} from 'zod'
import {rateLimit} from 'express-rate-limit'
import {randomUUID} from 'node:crypto'
import StoreOrder from '../models/StoreOrder.js'
import {connected} from './carrierStatus.js'
const endpoint='https://apiv2.shiprocket.in/v1/external/'
const id=z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const line=z.string().trim().min(1).max(30).regex(/^[\p{L}\p{M} .'-]+$/u)
const size=z.number().min(.5).max(200)
const base={approved:z.literal(true),revision:z.iso.datetime(),amountMinor:z.number().int().positive()}
export const parcelInput=z.discriminatedUnion('action',[
 z.object({...base,action:z.literal('create'),email:z.email().max(150),city:line,state:line,
  length:size,breadth:size,height:size,weight:z.number().min(.01).max(50)}).strict(),
 z.object({...base,action:z.literal('assign'),courierId:id,acceptCharge:z.literal(true)}).strict(),
 z.object({...base,action:z.literal('release'),remoteId:id}).strict(),
 ...['pickup','manifest','label'].map(action=>z.object({...base,action:z.literal(action)}).strict())
])
export function parcelEnabled(scope,env=process.env){
 return connected(scope,env)&&env.STAGE_BUNDLE!=='true'&&env.SHIPROCKET_BOOKING==='approved'&&
  !!env.SHIPROCKET_PICKUP?.trim()&&!!env.SHIPROCKET_DOCUMENT_HOSTS?.trim()
}
export function eligible(order){
 return order?.status==='confirmed'&&order.fulfillmentMethod==='delivery'&&order.deliveryProgress==='preparing'&&
   !order.testOrder&&!order.refundPending&&!order.refundedMinor&&order.currency==='INR'&&
   order.totalMinor>0&&order.totalMinor<5000000&&!order.pointsUsed&&
   /^\+91[6-9]\d{9}$/.test(order.customerPhone)&&/^[1-9]\d{5}$/.test(order.deliveryPin)&&
   order.deliveryAddress?.trim().length>=3&&order.deliveryAddress.length<=190&&
   (order.cash&&!order.paymentMode&&order.paymentStatus==='unpaid'||
    order.paymentMode==='live'&&order.paymentStatus==='paid'&&!!order.gatewayPaymentId)
}
const channelID=o=>'GB-'+o._id
export function shipmentBody(o,input,pickup){
 if(!eligible(o)||!pickup?.trim())throw Error('Parcel unavailable')
 const subtotal=o.items.reduce((sum,i)=>sum+i.unitPriceMinor*i.quantity,0)
 const net=subtotal-(o.discountMinor||0)
 if(net<=0||net+(o.shippingMinor||0)!==o.totalMinor)throw Error('Check order totals')
 const [name,...rest]=o.customerName.trim().split(/\s+/)
 return {order_id:channelID(o),order_date:new Date(+new Date(o.createdAt)+19800000).toISOString().slice(0,16).replace('T',' '),
  pickup_location:pickup.trim(),billing_customer_name:name,billing_last_name:rest.join(' '),
  billing_email:input.email,billing_phone:o.customerPhone.slice(3),billing_address:o.deliveryAddress,
  billing_pincode:o.deliveryPin,billing_city:input.city,billing_state:input.state,billing_country:'India',shipping_is_billing:true,
  order_items:o.items.map(i=>({name:[i.name,i.variantLabel].filter(Boolean).join(' '),sku:i.sku,units:i.quantity,selling_price:i.unitPriceMinor/100})),
  payment_method:o.cash?'COD':'Prepaid',sub_total:net/100,shipping_charges:(o.shippingMinor||0)/100,total_discount:(o.discountMinor||0)/100,
  length:input.length,breadth:input.breadth,height:input.height,weight:input.weight}
}
export function checkRemote(o,data,cancelled=false){
 const ship=data?.shipments,parcel=o.parcel
 const ok=data&&data.id===parcel.remoteId&&data.channel_order_id===channelID(o)&&
  (cancelled&&!parcel.shipmentId||ship?.id===parcel.shipmentId&&ship.order_id===data.id)&&
  String(data.payment_method).toLowerCase()===(o.cash?'cod':'prepaid')&&
  String(data.others?.shipping_pincode||data.customer_pincode)===o.deliveryPin&&
  String(data.others?.shipping_phone||data.customer_phone).replace(/^(?:\+?91)?(?=\d{10}$)/,'')===o.customerPhone.slice(3)&&
  /^\d+(?:\.\d{1,2})?$/.test(String(data.total))&&Math.round(+data.total*100)===o.totalMinor&&
  (cancelled?/^cancelled$/i.test(data.status)&&(!o.shipment?.awb||ship?.awb===o.shipment.awb):
   !!data.status&&!/cancel|rto|return|delivered|lost|disposed/i.test(String(data.status))&&
   (o.shipment?.awb?ship.awb===o.shipment.awb:!ship.awb))
 if(!ok)throw Error('Carrier order mismatch')
}
async function call(path,body,env,transport){
 const response=await transport(endpoint+path,{headers:{Authorization:'Bearer '+env.SHIPROCKET_TOKEN,'Content-Type':'application/json'},
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(9000)})
 if(!response.ok)throw Error('Check carrier dashboard')
 return response.json()
}
export function trustedDocument(link,env){
 const u=new URL(link)
 if(u.protocol!=='https:'||u.username||u.password||u.port||!u.pathname.toLowerCase().endsWith('.pdf')||
   !env.SHIPROCKET_DOCUMENT_HOSTS.split(',').map(v=>v.trim()).includes(u.hostname))throw Error('Unapproved document host')
 return u.href
}
const fields=o=>({remoteId:o.parcel?.remoteId,shipmentId:o.parcel?.shipmentId})
export function canSubmit(o,action){
 if(!eligible(o)||o.parcel?.lock||o.parcel?.review)return false
 if(action==='create')return !o.parcel&&!o.shipment&&!o.parcelCancellation
 if(!o.parcel?.shipmentId)return false
 if(action==='assign')return o.parcel.step==='created'&&!o.shipment
 if(!o.shipment?.awb)return false
 return action==='pickup'?o.parcel.step==='assigned':action==='manifest'?o.parcel.step==='pickup':
  action==='label'&&['assigned','pickup','ready'].includes(o.parcel.step)
}
export async function carrierStep(o,input,env,transport,stillCurrent){
 const request=(path,body)=>call(path,body,env,transport)
 const {action}=input
 if(action==='create'){
  const out=await request('orders/create/adhoc',shipmentBody(o,input,env.SHIPROCKET_PICKUP))
  if(out.status!=='NEW'||out.awb_code)throw Error()
  return {parcel:{remoteId:id.parse(out.order_id),shipmentId:id.parse(out.shipment_id),step:'created'}}
 }
 const p=fields(o)
 const remote=await request('orders/show/'+p.remoteId)
 checkRemote(o,remote.data)
 if(!await stillCurrent())throw Error()
 if(action==='assign'){
  const out=await request('courier/assign/awb',{shipment_id:p.shipmentId,courier_id:input.courierId,is_return:0})
  const d=out?.response?.data
  if(out.awb_assign_status!==1||d?.shipment_id!==p.shipmentId||d.order_id!==p.remoteId||
    Number(d.courier_company_id)!==input.courierId||!z.string().regex(/^[a-zA-Z0-9_-]{3,80}$/).safeParse(d.awb_code).success)throw Error()
  const carrier=z.string().trim().min(1).max(100).parse(d.courier_name)
  return {parcel:{...p,step:d.pickup_scheduled_date?'pickup':'assigned'},
    shipment:{carrier,awb:d.awb_code,url:'https://shiprocket.co/tracking/'+d.awb_code}}
 }
 const body={shipment_id:[p.shipmentId]}
 if(action==='pickup'){
  const out=await request('courier/generate/pickup',body)
  if(out.pickup_status!==1||!out.response?.pickup_scheduled_date)throw Error()
  return {parcel:{...p,step:'pickup'}}
 }
 if(action==='manifest'){
  const out=await request('manifests/generate',body)
  if(out.status!==1)throw Error()
  return {parcel:{...p,step:'ready'},document:out.manifest_url?trustedDocument(out.manifest_url,env):null}
 }
 if(action!=='label')throw Error()
 const out=await request('courier/generate/label',body)
 if(out.label_created!==1)throw Error()
 return {parcel:{...p,step:o.parcel.step},document:trustedDocument(out.label_url,env)}
}
export async function bookStep(scope,orderId,input,actor,env=process.env,transport=fetch){
 const key={...scope,_id:orderId}
 const o=await StoreOrder.findOne(key).lean()
 if(!o||!parcelEnabled(scope,env))return {status:404}
 if(o.totalMinor!==input.amountMinor||o.updatedAt.toISOString()!==input.revision)return {status:409}
 // Release only after an owner has cancelled in the carrier portal. Never
 // auto-rebook an order or infer that a wallet charge has been reversed.
 if(input.action==='release'){
  if(!o.parcel||o.status!=='confirmed'||o.deliveryProgress!=='preparing'||
    (o.parcel.lock&&!(o.parcel.at<Date.now()-90000))||
    (o.parcel.remoteId&&o.parcel.remoteId!==input.remoteId))return {status:409}
  try{
   const out=await call('orders/show/'+input.remoteId,null,env,transport)
   checkRemote({...o,parcel:{...o.parcel,remoteId:input.remoteId}},out.data,true)
   const done=await StoreOrder.updateOne({...key,updatedAt:o.updatedAt,parcel:{$exists:true},deliveryProgress:'preparing',status:'confirmed'},
    {$unset:{parcel:1,shipment:1},$set:{parcelCancellation:{remoteId:input.remoteId,at:new Date(),actor}}})
   if(done.modifiedCount===1)return {status:200,step:'released'}
  }catch{ /* keep the hold until independently confirmed */ }
  return {status:409}
 }
 if(!canSubmit(o,input.action))return {status:409}
 const lock=randomUUID()
 const current={...key,'parcel.lock':lock}
 const claimed=await StoreOrder.findOneAndUpdate({...key,updatedAt:o.updatedAt,'parcel.lock':{$exists:false},
   'parcel.review':{$ne:true},parcelCancellation:{$exists:false},...(o.parcel?{'parcel.step':o.parcel.step}:{parcel:{$exists:false}})},
   {$set:{'parcel.lock':lock,'parcel.action':input.action,'parcel.actor':actor,'parcel.at':new Date()}},{returnDocument:'after'})
 if(!claimed)return {status:409}
 const guard={...current,updatedAt:claimed.updatedAt,refundPending:{$ne:true},refundedMinor:0,status:'confirmed',deliveryProgress:'preparing'}
 try{
  const result=await carrierStep(o,input,env,transport,()=>StoreOrder.exists(guard))
  const updated=await StoreOrder.updateOne(guard,{$set:{parcel:{...result.parcel,at:new Date(),actor,action:input.action},
   ...(result.shipment?{shipment:result.shipment}:{})}})
  if(updated.modifiedCount!==1)throw Error()
  return {status:200,step:result.parcel.step,document:result.document}
 }catch{
  // An ambiguous provider outcome requires human review. Do not put label
  // links, personal addresses or provider messages into audit records.
  await StoreOrder.updateOne(current,{$set:{'parcel.review':true},$unset:{'parcel.lock':1}})
  return {status:409}
 }
}
export function registerParcels(router,store,owner,plan){
 router.post('/manage/:id/orders/:orderId/parcel',owner,plan,store,rateLimit({windowMs:60000,limit:12}),async(req,res)=>{
  const parsed=parcelInput.safeParse(req.body)
  if(!parsed.success||!mongoose.isObjectIdOrHexString(req.params.orderId))return res.sendStatus(400)
  const result=await bookStep(req.pageScope,req.params.orderId,parsed.data,req.user._id)
  if(result.status!==200)return res.status(result.status).json({message:'Refresh and check the order in Shiprocket before any further action.'})
  res.json({step:result.step,document:result.document})
 })
}
