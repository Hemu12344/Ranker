import mongoose from 'mongoose'
import {createHash,randomUUID} from 'node:crypto'
import {getPlanStatus} from '../config/entitlements.js'

// Provisional opt-in allowances. Independent from paid scans and legacy plans.
export const shopLimits=Object.freeze({trial:3,starter:10,growth:30,agency:60,enterprise:120})
const schema=new mongoose.Schema({
  _id:String,
  entries:[{_id:false,token:String,digest:String,actor:mongoose.Schema.Types.ObjectId,
    action:String,provider:String,state:String,at:Date}],
})
const Period=mongoose.model('LocalSetupCredits',schema)
const period=(id,now)=>String(id)+':'+now.toISOString().slice(0,7)
const active=now=>({$filter:{input:'$entries',as:'e',cond:{$or:[
  {$eq:['$$e.state','used']},{$gt:['$$e.at',new Date(now.getTime()-120000)]}
]}}})
export async function shopBalance(workspace,now=new Date()) {
  const limit=getPlanStatus(workspace,now).allowed?shopLimits[workspace.plan]:0
  const [row]=await Period.aggregate([{$match:{_id:period(workspace._id,now)}},{$project:{count:{$size:active(now)}}}])
  return {limit,remaining:Math.max(0,limit-(row?.count||0)),period:now.toISOString().slice(0,7)}
}
export async function meteredDraft(req,action,provider,input,work) {
  const now=new Date()
  const workspace=req.workspace
  if(!getPlanStatus(workspace,now).allowed)return null
  const limit=shopLimits[workspace.plan]
  if(!limit)return null
  const _id=period(workspace._id,now)
  const token=randomUUID()
  const digest=createHash('sha256').update(JSON.stringify([_id,action,provider,input])).digest('hex')
  const entry={token,digest,actor:req.user._id,action,provider,state:'reserved',at:now}
  try {await Period.updateOne({_id},{$setOnInsert:{entries:[]}},{upsert:true})}
  catch(e){if(e.code!==11000)throw e}
  // A single workspace/month document serializes all providers. Reservations
  // expire after two minutes if a worker disappears. No prompt or reply stored.
  const slot=await Period.updateOne({_id,
    $expr:{$lt:[{$size:active(now)},limit]},
    entries:{$not:{$elemMatch:{digest,at:{$gt:new Date(now.getTime()-120000)}}}}
  },[{$set:{entries:{$concatArrays:[active(now),{$literal:[entry]}]}}}],{updatePipeline:true})
  if(!slot.modifiedCount)return null
  try {
    const result=await work()
    const settled=await Period.updateOne({_id,entries:{$elemMatch:{token,state:'reserved'}}},{$set:{'entries.$.state':'used'}})
    if(!settled.modifiedCount)throw Error('Reservation expired')
    return result
  } catch(e) {
    await Period.updateOne({_id},{$pull:{entries:{token,state:'reserved'}}})
    throw e
  }
}
