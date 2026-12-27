import {Router} from 'express'
import {randomBytes} from 'node:crypto'
import {rateLimit} from 'express-rate-limit'
import mongoose from 'mongoose'
import {z} from 'zod'
import auth from '../middleware/requireAuth.js'
import roles from '../middleware/requireWorkspaceRole.js'
import {requireActivePlan} from '../middleware/requireEntitlement.js'
import {getPlanStatus} from '../config/entitlements.js'
import Business from '../models/Business.js'
import Workspace from '../models/workspace.js'

const id=mongoose.Schema.Types.ObjectId
const config=new mongoose.Schema({
 workspaceId:id,businessId:id,code:{type:String,unique:true},enabled:Boolean,google:String,revision:Number
},{timestamps:true})
config.index({workspaceId:1,businessId:1},{unique:true})
const feedback=new mongoose.Schema({
 workspaceId:id,businessId:id,rating:Number,topic:String,message:String,phone:String,
 status:String,note:String,revision:Number
},{timestamps:true})
feedback.index({workspaceId:1,businessId:1,createdAt:-1,_id:-1})
export const ReviewLink=mongoose.model('ReviewLink',config)
export const Feedback=mongoose.model('PrivateFeedback',feedback)

export const googleLink=s=>!s||/^https:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/review\/?$/.test(s)||
 /^https:\/\/search\.google\.com\/local\/writereview\?placeid=[a-zA-Z0-9_-]+$/.test(s)
const version=z.number().int().nonnegative()
const settings=z.object({enabled:z.boolean(),google:z.string().trim().max(250).refine(googleLink),revision:version}).strict()
const submission=z.object({
 rating:z.number().int().min(1).max(5),
 topic:z.enum(['Service','Quality','Pricing','Timing','Other']),
 message:z.string().trim().min(1).max(800),
 phone:z.string().regex(/^(?:\+[1-9]\d{6,14})?$/),
 contact:z.boolean()
}).strict().refine(x=>x.contact===Boolean(x.phone))
const progress=z.object({
 status:z.enum(['New','In progress','Resolved']),note:z.string().trim().max(500),revision:version
}).strict()
const router=Router()
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next()})
const unavailable=res=>res.status(404).json({message:'Feedback collection is unavailable.'})
async function active(req,res,next){
 const {code}=req.params
 if(!/^[a-f0-9]{32}$/.test(code))return unavailable(res)
 const cfg=await ReviewLink.findOne({code,enabled:true}).lean()
 if(!cfg)return unavailable(res)
 const {workspaceId,businessId}=cfg
 const [ws,b]=await Promise.all([
  Workspace.findOne({_id:workspaceId}).lean(),
  Business.findOne({_id:businessId,workspaceId,isActive:true},{name:1,city:1}).lean()
 ])
 if(!b||!getPlanStatus(ws).allowed)return unavailable(res)
 req.scope={workspaceId,businessId}
 req.publicInfo={name:b.name,city:b.city,google:googleLink(cfg.google)?cfg.google:''}
 next()
}
router.get('/public/:code',active,(req,res)=>res.json(req.publicInfo))
router.post('/public/:code',rateLimit({windowMs:900000,limit:8,standardHeaders:'draft-7',legacyHeaders:false,
 message:{message:'Please wait before sending more feedback.'}}),active,async(req,res)=>{
 const parsed=submission.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Choose a rating and enter your feedback. Include an international number only if requesting a reply.'})
 const {rating,topic,message,phone}=parsed.data
 await Feedback.create({...req.scope,rating,topic,message,phone,status:'New',note:'',revision:0})
 res.status(201).json({received:true})
})
router.use('/manage/:id',auth,roles('owner','admin'),async(req,res,next)=>{
 const {workspaceId}=req,businessId=req.params.id
 if(!mongoose.isObjectIdOrHexString(businessId)||!await Business.exists({_id:businessId,workspaceId,isActive:true}))return unavailable(res)
 req.scope={workspaceId,businessId}
 next()
})
const view=x=>({code:x?.code,enabled:!!x?.enabled,google:x?.google||'',revision:x?.revision||0})
const conflict=res=>res.status(409).json({message:'This record changed. Refresh before saving again.'})
router.get('/manage/:id',async(req,res)=>res.json(view(await ReviewLink.findOne(req.scope).lean())))
router.put('/manage/:id',async(req,res)=>{
 const parsed=settings.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Use a direct g.page/r/…/review link or Google write-review link with Place ID.'})
 const {revision,enabled,google}=parsed.data
 if(enabled&&!getPlanStatus(req.workspace).allowed)return res.status(402).json({message:'An active trial or plan is required.'})
 try{
  if(!revision){
   const saved=await ReviewLink.create({...req.scope,enabled,google,code:randomBytes(16).toString('hex'),revision:1})
   return res.status(201).json(view(saved))
  }
  const updated=await ReviewLink.findOneAndUpdate({...req.scope,revision},{$set:{enabled,google},$inc:{revision:1}},{returnDocument:'after'})
  if(updated)return res.json(view(updated))
 }catch(e){if(e.code!==11000)throw e}
 return conflict(res)
})
router.get('/manage/:id/inbox',async(req,res)=>{
 const parsed=z.object({page:z.coerce.number().int().min(1).max(100000),filter:z.enum(['All','Open','Priority','Resolved']),days:z.enum(['30','all'])}).strict().safeParse(req.query)
 if(!parsed.success)return res.sendStatus(400)
 const {page,filter,days}=parsed.data
 const match={workspaceId:new mongoose.Types.ObjectId(req.scope.workspaceId),businessId:new mongoose.Types.ObjectId(req.scope.businessId)}
 if(days==='30')match.createdAt={$gte:new Date(Date.now()-30*86400000)}
 const open={status:{$ne:'Resolved'}}
 const condition={All:{},Open:open,Priority:{...open,rating:{$lte:2}},Resolved:{status:'Resolved'}}[filter]
 const [out]=await Feedback.aggregate([
  {$match:match},{$sort:{createdAt:-1,_id:-1}},
  {$facet:{
   counts:[{$group:{_id:{rating:'$rating',status:'$status',topic:'$topic'},n:{$sum:1}}}],
   total:[{$match:condition},{$count:'n'}],
   items:[{$match:condition},{$skip:(page-1)*10},{$limit:10},{$project:{workspaceId:0,businessId:0}}]
  }}
 ])
 res.json({counts:out.counts,total:out.total[0]?.n||0,items:out.items})
})
router.patch('/manage/:id/inbox/:entry',requireActivePlan,async(req,res)=>{
 const parsed=progress.safeParse(req.body)
 if(!parsed.success||!mongoose.isObjectIdOrHexString(req.params.entry))return res.sendStatus(400)
 const {revision,status,note}=parsed.data
 const saved=await Feedback.findOneAndUpdate({...req.scope,_id:req.params.entry,revision},
  {$set:{status,note},$inc:{revision:1}},{returnDocument:'after'})
 if(!saved)return conflict(res)
 res.json({saved:true})
})
router.delete('/manage/:id/inbox/:entry',async(req,res)=>{
 if(!mongoose.isObjectIdOrHexString(req.params.entry)||!/^\d+$/.test(req.query.revision||''))return res.sendStatus(400)
 const result=await Feedback.deleteOne({...req.scope,_id:req.params.entry,revision:Number(req.query.revision)})
 if(!result.deletedCount)return conflict(res)
 res.sendStatus(204)
})
export default router
