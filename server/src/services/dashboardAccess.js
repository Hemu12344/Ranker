import mongoose from 'mongoose'
import {z} from 'zod'
import User from '../models/user.js'
import Workspace from '../models/workspace.js'
import Audit from '../models/PlatformAudit.js'

// This controls the dashboard presentation only. Product entitlements and
// permissions for each tool remain independent of this approval.
const version=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER-1)
const requestSchema=z.object({revision:version}).strict()
const decisionSchema=z.object({revision:version,action:z.enum(['approve','decline','revoke'])}).strict()
const choices={
  request:{from:['locked','declined','revoked'],to:'pending'},
  approve:{from:['pending'],to:'approved'},
  decline:{from:['pending'],to:'declined'},
  revoke:{from:['approved'],to:'revoked'},
}

export const dashboardLocked = access => Boolean(access && access.status !== 'approved')
export async function enrollLocalOwner(userId, workspaceId, session) {
  const member={workspace:workspaceId,status:'active',role:'owner',advancedDashboard:{$exists:false}}
  const result=await User.updateOne({_id:userId,memberships:{$elemMatch:member}},
    {$set:{'memberships.$.advancedDashboard':{status:'locked',revision:0,changedAt:new Date()}}},{session})
  if (!result.modifiedCount) throw Object.assign(Error('Membership changed. Reload first.'),{status:409})
}

async function transition({actor,userId,workspaceId,action,revision}) {
  const {from,to}=choices[action]
  return mongoose.connection.transaction(async session=>{
    const member={workspace:workspaceId,role:'owner',status:'active',
      'advancedDashboard.status':{$in:from},'advancedDashboard.revision':revision}
    const next={status:to,revision:revision+1,changedAt:new Date()}
    if (!await Workspace.exists({_id:workspaceId,status:'active'}).session(session)) return null
    const prior=await User.findOneAndUpdate({_id:userId,status:'active',memberships:{$elemMatch:member}},
      {$set:{'memberships.$.advancedDashboard':next}},
      {returnDocument:'before',session,runValidators:true}).select('memberships').lean()
    if (!prior) return null
    const before=prior.memberships.find(m=>String(m.workspace)===String(workspaceId)).advancedDashboard
    if (action==='revoke') {
      await mongoose.model('ExperiencePreference').updateOne({userId,workspaceId},{$set:{mode:'simple'}},{session})
    }
    await Audit.create([{actor,workspace:workspaceId,action:'dashboard_'+action,
      reason:'Advanced dashboard access for this membership',before:{userId,...before},after:{userId,...next}}],{session})
    return next
  })
}
const stale=res=>res.status(409).json({message:'Request changed. Refresh to see its current status.'})
export async function requestDashboard(req,res) {
  const input=requestSchema.safeParse(req.body)
  if (!input.success) return res.sendStatus(400)
  if (!req.dashboardAccess) return res.sendStatus(403)
  const result=await transition({actor:req.user._id,userId:req.user._id,workspaceId:req.workspaceId,
    action:'request',revision:input.data.revision})
  return result ? res.json({data:result}) : stale(res)
}

export async function decideDashboard(req,res) {
  const {userId,workspaceId}=req.params
  const input=decisionSchema.safeParse(req.body)
  if (!input.success || ![userId,workspaceId].every(id=>/^[a-f0-9]{24}$/.test(id))) return res.sendStatus(400)
  if (String(req.user._id)===userId || String(req.workspaceId)===workspaceId) return res.sendStatus(403)
  const result=await transition({actor:req.user._id,userId,workspaceId,...input.data})
  return result ? res.json({data:result}) : stale(res)
}

export async function dashboardQueue(req,res) {
  const page=Math.min(10000,Math.max(1,Math.trunc(+req.query.page||1)))
  const status=req.query.status==='approved'?'approved':'pending'
  const rows=await User.aggregate([
    {$match:{status:'active','memberships.advancedDashboard.status':status}},
    {$unwind:'$memberships'},
    {$match:{'memberships.status':'active','memberships.role':'owner','memberships.advancedDashboard.status':status}},
    {$sort:{'memberships.advancedDashboard.changedAt':-1,_id:1,'memberships.workspace':1}},
    {$skip:(page-1)*25},{$limit:26},
    {$lookup:{from:Workspace.collection.name,localField:'memberships.workspace',foreignField:'_id',as:'workspace'}},
    {$project:{_id:0,userId:'$_id',name:1,email:1,workspaceId:'$memberships.workspace',
      workspace:{$arrayElemAt:['$workspace.name',0]},access:'$memberships.advancedDashboard'}},
  ])
  res.set('Cache-Control','no-store').json({rows:rows.slice(0,25),more:rows.length>25})
}
