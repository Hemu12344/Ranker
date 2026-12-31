import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import mongoose from 'mongoose'
import PlatformAudit from '../models/PlatformAudit.js'
import {enrolled,quoteEnabled} from '../config/merchantPilot.js'

// Local, synchronous adapters. No provider URL, identity document, card or
// external webhook endpoint. The process key only signs in-memory test events.
const key=randomBytes(32)
const Lease=mongoose.model('TestAddressLease',new mongoose.Schema({
  _id:String,quoteId:String,expiresAt:Date
}))
const Receipt=mongoose.model('TestLaunchReceipt',new mongoose.Schema({
  _id:String,workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
  actor:mongoose.Schema.Types.ObjectId,address:String,revision:Number,amountMinor:Number,
  expiresAt:Date,state:{type:String,enum:['reserved','reversed']},steps:[String],
},{timestamps:true}))
export const rehearsalEnabled=id=>quoteEnabled(id)&&enrolled(id,process.env.MANAGED_LAUNCH_WORKSPACES)
const sign=event=>createHmac('sha256',key).update(JSON.stringify(event)).digest()
export function testPaymentMatches(event,signature,expected){
  return Buffer.isBuffer(signature)&&signature.length===32&&timingSafeEqual(sign(event),signature)&&
    JSON.stringify(event)===JSON.stringify(expected)
}
const visible=r=>({state:r.state,steps:r.steps,receipt:r._id,expiresAt:r.expiresAt})
async function record(req,session,receipt){
  await PlatformAudit.create([{actor:req.user._id,workspace:req.workspaceId,
    action:'test_launch_'+receipt.state,reason:'Private managed launch rehearsal',
    after:{businessId:req.pageScope.businessId,quote:receipt._id,revision:receipt.revision,amountMinor:receipt.amountMinor}}],{session})
}

export async function reverseTestLaunch(req,session,revision){
  const receipt=await Receipt.findOneAndUpdate({...req.pageScope,revision,state:'reserved'},
    {$set:{state:'reversed'}},{session,returnDocument:'after'})
  if(!receipt)return
  await Lease.deleteOne({_id:receipt.address,quoteId:receipt._id},{session})
  await record(req,session,receipt)
}

export async function rehearse(req,session,q){
  if(!rehearsalEnabled(req.workspaceId)||q.state!=='approved'||String(q.decidedBy)!==String(req.user._id))return null
  if(q.rehearsal)return q
  const {address,year,currency,custom}=q.terms.customer
  if(custom?!/^[a-z0-9-]+\.test$/.test(address):!address.startsWith('/p/'))return null
  const event={sandbox:true,quote:q.id,revision:q.revision,workspace:String(req.workspaceId),
    business:String(req.pageScope.businessId),currency,amountMinor:year.totalMinor}
  const payment={...event,currency:'INR'}
  if(!testPaymentMatches(payment,sign(payment),event))return null
  // Primary key enforces a single holder even on first use. A failed reservation
  // rolls the whole transaction back. Old leases expire with the test quote.
  const prior=await Lease.findById(address).session(session).lean()
  if(prior&&+prior.expiresAt>Date.now())return null
  await Lease.updateOne({_id:address},{$set:{quoteId:q.id,expiresAt:q.expiresAt}},{session,upsert:true})
  const [receipt]=await Receipt.create([{_id:q.id,...req.pageScope,address,amountMinor:year.totalMinor,
    revision:q.revision,actor:req.user._id,expiresAt:q.expiresAt,state:'reserved',
    steps:['owner','payment',...(custom?['address','dns']:[]),'https','hosting']}],{session})
  await record(req,session,receipt)
  return {...q,rehearsal:visible(receipt)}
}
