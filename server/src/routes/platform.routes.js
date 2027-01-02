import {registerAnswers} from '../services/planDesk.js'
import {setSpendGate,reconcileSpend} from '../services/aiSpend.js'
import {dashboardQueue,decideDashboard} from '../services/dashboardAccess.js'
import {Router} from 'express'
import mongoose from 'mongoose'
import requireAuth from '../middleware/requireAuth.js'
import requirePlatformRole from '../middleware/requirePlatformRole.js'
import Workspace from '../models/workspace.js'
import PlatformAudit from '../models/PlatformAudit.js'
import { PLANS } from '../config/entitlements.js'
const router=Router()
router.use(requireAuth,requirePlatformRole('super_admin'))
registerAnswers(router)
router.patch('/ai-spend',setSpendGate)
router.post('/ai-spend/review',reconcileSpend)
router.get('/dashboard-access',dashboardQueue)
router.patch('/dashboard-access/:userId/:workspaceId',decideDashboard)
router.get('/workspaces',async(req,res)=>{
 const page=Math.min(100000,Math.max(1,Math.trunc(Number(req.query.page)||1)))
 const [rows,total]=await Promise.all([Workspace.find().select('name plan status trialEndsAt paidEndsAt billingMode createdAt').sort({createdAt:-1}).skip((page-1)*50).limit(50).lean(),Workspace.countDocuments()])
 res.json({success:true,data:{rows,page,pages:Math.ceil(total/50)}})
})
router.get('/audit/:id',async(req,res)=>{
 const list=await PlatformAudit.find({workspace:req.params.id}).select('action reason before after createdAt actor').sort({createdAt:-1}).limit(30).lean()
 res.json({success:true,data:list})
})
router.patch('/workspaces/:id',async(req,res)=>{
 const {id}=req.params,{status,plan,days,reason}=req.body||{}
 if(!mongoose.isValidObjectId(id)||typeof reason!=='string'||reason.trim().length<8||reason.length>500)return res.status(400).json({success:false,message:'Provide a valid workspace and a reason of 8–500 characters.'})
 if(String(req.workspaceId)===id)return res.status(403).json({success:false,message:'Use a separate operator workspace; do not modify your active workspace.'})
 if((status!==undefined&& !['active','suspended'].includes(status))||(plan!==undefined&&(!PLANS[plan]||plan==='trial'||!Number.isInteger(days)||days<1||days>365))||(!status&&!plan))return res.status(400).json({success:false,message:'Choose a valid status or paid plan (1–365 days).'})
 let data
 await mongoose.connection.transaction(async session=>{
  const w=await Workspace.findById(id).session(session)
  if(!w)throw Object.assign(Error('Workspace not found.'),{status:404})
  const before={status:w.status,plan:w.plan,billingMode:w.billingMode,paidEndsAt:w.paidEndsAt}
  if(status)w.status=status
  if(plan){
   if(w.billingMode==='live'&&w.paidEndsAt&&new Date(w.paidEndsAt)>new Date())throw Object.assign(Error('Active paid workspace requires billing reconciliation first.'),{status:409})
   w.plan=plan;w.billingMode='manual';w.paidEndsAt=new Date(Date.now()+days*86400000)
  }
  await w.save({session})
  const after={status:w.status,plan:w.plan,billingMode:w.billingMode,paidEndsAt:w.paidEndsAt}
  await PlatformAudit.create([{actor:req.user._id,workspace:w._id,action:plan?'manual_entitlement':'workspace_status',reason:reason.trim(),before,after}],{session})
  data={_id:w._id,name:w.name,...after}
 })
 res.json({success:true,data})
})
export default router
