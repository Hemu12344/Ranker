import mongoose from 'mongoose'
import Workspace from '../models/workspace.js'
import UsageEvent from '../models/UsageEvent.js'
import PLAN_LIMITS from '../config/planLimits.js'
import { getPlanStatus } from '../config/entitlements.js'
export const getWorkspacePlanStatus = getPlanStatus
const periodKey=()=>new Date().toISOString().slice(0,7)
export const reserveScanUsage=async({workspaceId,businessId,scanId,providers,promptsCount})=>{
 let outcome
 const responseUnits=promptsCount*providers.length
 if(!Number.isInteger(responseUnits)||responseUnits<=0||responseUnits>30)return {allowed:false,status:'invalid_usage',message:'Invalid scan usage calculation.'}
 await mongoose.connection.transaction(async session=>{
  const workspace=await Workspace.findById(workspaceId).session(session)
  const status=getPlanStatus(workspace)
  if(!status.allowed){outcome=status;return}
  const existing=await UsageEvent.findOne({workspaceId,scanId}).session(session)
  if(existing&&existing.status!=='released'){outcome={allowed:false,status:'already_reserved',message:'Usage already reserved.'};return}
  const limits=PLAN_LIMITS[workspace.plan],period=periodKey()
  if(workspace.usagePeriodKey!==period){workspace.usagePeriodKey=period;workspace.monthlyScansUsed=0;workspace.monthlyResponsesUsed=0}
  const usage=()=>({scansUsed:workspace.monthlyScansUsed||0,responsesUsed:workspace.monthlyResponsesUsed||0,scanLimit:limits.scans,responseLimit:limits.responses})
  if(workspace.monthlyScansUsed>=limits.scans||workspace.monthlyResponsesUsed+responseUnits>limits.responses){
   outcome={allowed:false,status:'quota_exceeded',message:'Your plan usage limit has been reached.',usage:usage()};return
  }
  workspace.monthlyScansUsed++;workspace.monthlyResponsesUsed+=responseUnits
  await workspace.save({session})
  const fields={workspaceId,businessId,scanId,periodKey:period,scanUnits:1,responseUnits,providers,promptsCount,status:'reserved'}
  if(existing){Object.assign(existing,fields);await existing.save({session})}
  else await UsageEvent.create([fields],{session})
  outcome={allowed:true,status:'reserved',periodKey:period,responseUnits,limits,usage:usage()}
 })
 return outcome
}
export const updateUsageEventStatus=async({workspaceId,scanId,status})=>{
 if(!['completed','failed'].includes(status))return
 await UsageEvent.updateOne({workspaceId,scanId,status:'reserved'},{$set:{status}})
}
export const releaseScanUsage=async({workspaceId,scanId})=>{
 let released=false
 await mongoose.connection.transaction(async session=>{
  const event=await UsageEvent.findOneAndUpdate({workspaceId,scanId,status:'reserved'},{$set:{status:'released'}},{returnDocument: 'after',session})
  if(!event)return
  await Workspace.updateOne({_id:workspaceId,usagePeriodKey:event.periodKey},{$inc:{monthlyScansUsed:-event.scanUnits,monthlyResponsesUsed:-event.responseUnits}},{session})
  released=true
 })
 return {released,message:released?'Scan usage reservation released.':'No active reservation found.'}
}
