import {randomInt} from 'node:crypto'
import {z} from 'zod'
import mongoose from 'mongoose'
import {rateLimit} from 'express-rate-limit'
import {PLANS} from '../config/entitlements.js'
import BillingOrder from '../models/BillingOrder.js'
import PlatformAudit from '../models/PlatformAudit.js'
import Workspace from '../models/workspace.js'

// One private conversation per workspace. Never email, start a checkout or
// grant access. A request is not a sale. Expired requests do not appear.
const oid=mongoose.Schema.Types.ObjectId
const schema=new mongoose.Schema({
 _id:oid,owner:oid,from:String,target:String,topic:String,language:String,status:String,revision:Number,
 requestedAt:Date,answeredAt:Date,answer:String,expires:{type:Date,expires:0},sandbox:Boolean
},{versionKey:false})
schema.index({sandbox:1,status:1,requestedAt:1})
export const Request=mongoose.model('OwnerPlanQuestion',schema)
const topics=['estimate','launch','billing','setup']
const revision=z.number().int().nonnegative()
const ask=z.discriminatedUnion('action',[
 z.object({action:z.literal('ask'),target:z.enum(['starter','growth','agency','enterprise']),
   topic:z.enum(topics),language:z.enum(['en','hi','hinglish']),consent:z.literal(true),revision}).strict(),
 z.object({action:z.literal('withdraw'),revision}).strict()
])
const reply=z.object({revision,answer:z.string().trim().min(8).max(380).regex(/^[^<>\p{Cc}\u202a-\u202e\u2066-\u2069]+$/u)
 .refine(t=>!/(?:https?:|www\.|@|\bupi\b|\botp\b|password|\d{8}|पासवर्ड|ओटीपी)/iu.test(t))}).strict()
function sandbox(){return process.env.STAGE_BUNDLE==='true'}
function current(req){
 return {_id:req.workspaceId,owner:req.user._id,sandbox:sandbox(),expires:{$gt:new Date()}}
}
export function registerQuestions(router,owner){
 const path='/plan-question'
 const guard=(req,res,next)=>{
  res.set('Cache-Control','private, no-store')
  if(String(req.workspace?.owner)!==String(req.user._id)||req.workspaceRole!=='owner')return res.sendStatus(404)
  next()
 }
 router.get(path,owner,guard,async(req,res)=>{
  const row=await Request.findOne(current(req)).select('-owner -_id').lean()
  res.json({row,sandbox:sandbox()})
 })
 router.post(path,owner,guard,rateLimit({windowMs:60000,limit:10}),async(req,res)=>{
  const parsed=ask.safeParse(req.body)
  if(!parsed.success)return res.sendStatus(400)
  const {action,revision,target,topic,language}=parsed.data
  if(action==='withdraw'){
   const removed=await Request.deleteOne({...current(req),revision})
   return res.sendStatus(removed.deletedCount?200:409)
  }
  if(revision!==0)return res.sendStatus(409)
  try{
   // Avoid replay after withdrawal on a stale tab by assigning a fresh CAS value.
   const record={owner:req.user._id,sandbox:sandbox(),from:req.workspace.plan,target,topic,language,status:'waiting',
    revision:randomInt(1,2**47),
    requestedAt:new Date(),expires:new Date(Date.now()+30*86400000)}
   await Request.findOneAndReplace({_id:req.workspaceId,$or:[{expires:{$lte:new Date()}},{owner:{$ne:req.user._id}}]},
    {_id:req.workspaceId,...record},{upsert:true,returnDocument:'after'})
   res.sendStatus(201)
  }catch(e){if(e.code===11000)return res.sendStatus(409);throw e}
 })
}
export function registerAnswers(router){
 const path='/plan-questions'
 router.get(path,async(req,res)=>{
  res.set('Cache-Control','private, no-store')
  const parsed=z.object({page:z.coerce.number().int().min(1).max(100000).default(1)}).strict().safeParse(req.query)
  if(!parsed.success)return res.sendStatus(400)
  const scope={sandbox:false,expires:{$gt:new Date()}}
  const list=await Request.aggregate([{$match:scope},
   {$lookup:{from:Workspace.collection.name,localField:'_id',foreignField:'_id',as:'workspace'}},
   {$unwind:'$workspace'},{$match:{'workspace.status':'active',$expr:{$eq:['$owner','$workspace.owner']}}},
   {$lookup:{from:BillingOrder.collection.name,let:{id:'$_id',at:'$requestedAt'},pipeline:[
    {$match:{mode:'live',status:'paid',currency:'INR',$expr:{$and:[{$eq:['$workspaceId','$$id']},{$gte:['$paidAt','$$at']}]}}},
    {$limit:1},{$project:{_id:1}}],as:'receipts'}},
   {$project:{target:1,topic:1,language:1,revision:1,requestedAt:1,status:1,answer:1,from:1,paidSince:{$gt:[{$size:'$receipts'},0]}}},
   {$sort:{status:-1,requestedAt:1,_id:1}},
   {$facet:{rows:[{$skip:(parsed.data.page-1)*20},{$limit:20}],
    stats:[{$group:{_id:null,requests:{$sum:1},waiting:{$sum:{$cond:[{$eq:['$status','waiting']},1,0]}},
     paidSince:{$sum:{$cond:['$paidSince',1,0]}}}}]}}])
  const {rows,stats}=list[0]
  res.json({rows:rows.map(r=>({...r,planName:PLANS[r.target].name})),stats:stats[0]||{requests:0,waiting:0,paidSince:0}})
 })
 router.patch(path+'/:id',async(req,res)=>{
  const data=reply.safeParse(req.body)
  if(!data.success||!mongoose.isObjectIdOrHexString(req.params.id))return res.sendStatus(400)
  const {revision,answer}=data.data
  const sent=await mongoose.connection.transaction(async session=>{
   const w=await Workspace.findOne({_id:req.params.id,status:'active'}).select('owner').session(session)
   if(!w)return false
   const row=await Request.findOneAndUpdate({_id:w._id,owner:w.owner,revision,status:'waiting',expires:{$gt:new Date()},sandbox:false},
    {$set:{status:'answered',answeredAt:new Date(),answer},$inc:{revision:1}},{session})
   if(!row)return false
   await PlatformAudit.create([{workspace:w._id,actor:req.user._id,action:'plan_question_answered',reason:'Private plan guidance',after:{target:row.target,topic:row.topic}}],{session})
   return true
  })
  res.sendStatus(sent?200:409)
 })
}
