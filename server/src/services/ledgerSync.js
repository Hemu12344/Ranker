// Optional HTTPS connector. One immutable posting per order event. Export no personal data.
import {createHmac} from 'node:crypto'
import mongoose from 'mongoose'
import Business from '../models/Business.js'
import Workspace from '../models/workspace.js'
import StoreOrder from '../models/StoreOrder.js'
import {websiteTier} from './premiumWebsite.js'
import {settlement} from './orderBooks.js'

const oid=mongoose.Schema.Types.ObjectId
export const Posting=mongoose.model('LedgerPosting',new mongoose.Schema({
 _id:String,workspaceId:oid,businessId:oid,order:oid,amount:Number,state:String
},{timestamps:true}))
Posting.schema.index({workspaceId:1,businessId:1,updatedAt:-1})
export function configured(scope,e=process.env){
 const endpoint=URL.parse(e.LEDGER_ENDPOINT||'')
 return e.LEDGER_APPROVED==='true'&&e.GROWBHAYA_PILOT_STAGING!=='true'&&
  String(scope.workspaceId)===e.LEDGER_WORKSPACE_ID&&String(scope.businessId)===e.LEDGER_BUSINESS_ID&&
  !!endpoint&&endpoint.protocol==='https:'&&!endpoint.port&&!endpoint.username&&!endpoint.password&&!endpoint.search&&!endpoint.hash&&
  /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(endpoint.hostname)&&endpoint.hostname===e.LEDGER_APPROVED_HOST&&
  !!e.LEDGER_SECRET&&e.LEDGER_SECRET.length>=32&&e.LEDGER_SECRET!==e.JWT_SECRET&&
  /^\d{4}-\d{2}-\d{2}$/.test(e.LEDGER_FROM||'')&&Number.isFinite(Date.parse(e.LEDGER_FROM))
}
export async function postEntry(body,http=fetch,e=process.env){
 if(!configured(body,e))throw Error('Accounting connector unavailable')
 const payload=JSON.stringify(body)
 const timestamp=String(Date.now())
 const signature=createHmac('sha256',e.LEDGER_SECRET).update(timestamp+'.'+payload).digest('hex')
 const result=await http(e.LEDGER_ENDPOINT,{method:'POST',body:payload,redirect:'error',signal:AbortSignal.timeout(6000),
  headers:{'Content-Type':'application/json','Idempotency-Key':body.key,'X-Posting-Time':timestamp,'X-Posting-Signature':signature}})
 if(!result.ok||(await result.json()).accepted!==body.key)throw Error('Posting not acknowledged')
}
export async function syncLedger(http=fetch,e=process.env){
 const {LEDGER_WORKSPACE_ID:workspaceId,LEDGER_BUSINESS_ID:businessId}=e
 const scope={workspaceId,businessId}
 if(!configured(scope,e)||!await Business.exists({_id:businessId,workspaceId,isActive:true})||
    websiteTier(await Workspace.findOne({_id:workspaceId,status:'active'}).lean())!=='advanced')return
 const cursor=StoreOrder.find({...scope,fulfilledAt:{$gte:new Date(e.LEDGER_FROM)},testOrder:{$ne:true},status:'fulfilled',
  paymentStatus:{$in:['paid','refunded']}}).select('testOrder fulfilledAt refundedAt refundedMinor cash paymentStatus paymentMode totalMinor status').lean().cursor()
 for await(const order of cursor){
  const entry=settlement(order)
  if(!entry)continue
  for(const kind of entry.refund?['sale','refund']:['sale']){
   const key='gb-'+entry.id+'-'+kind
   const amount=kind==='sale'?entry.total:entry.refund
   const claim=await Posting.updateOne({_id:key},{$setOnInsert:{...scope,order:order._id,state:'pending',amount}},{upsert:true})
   if(!claim.upsertedCount){
    const record=await Posting.findById(key).lean()
    if(record.amount!==amount)await Posting.updateOne({_id:key},{$set:{state:'review'}})
    if(record.state!=='posted'||record.amount!==amount)break
    continue
   }
   try{
    const journal=kind==='sale'?entry.journal.slice(0,2):entry.journal.slice(2)
    const date=kind==='sale'?order.fulfilledAt:order.refundedAt
    if(!date)throw Error('Missing posting date')
    await postEntry({...scope,key,kind,date,currency:'INR',unit:'paise',journal},http,e)
    await Posting.updateOne({_id:key},{$set:{state:'posted'}})
   }catch{
    await Posting.updateOne({_id:key},{$set:{state:'review'}})
    break
   }
  }
 }
}
