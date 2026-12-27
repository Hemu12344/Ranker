import leads from './leads.js'
import {Router} from 'express'
import mongoose from 'mongoose'
import {z} from 'zod'
import Business from '../models/Business.js'
import auth from '../middleware/requireAuth.js'
import roles from '../middleware/requireWorkspaceRole.js'
import {requireActivePlan} from '../middleware/requireEntitlement.js'
const schema=new mongoose.Schema({
 workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true}, businessId:{type:mongoose.Schema.Types.ObjectId,required:true},
 headline:String,caption:String,contact:String,style:String,language:String,source:String,
 enquiries:Number,sales:Number,revision:{type:Number,default:0}
},{timestamps:true})
schema.index({workspaceId:1,businessId:1,updatedAt:-1})
export const Campaign=mongoose.model('Campaign',schema)
const count=z.number().int().min(0).max(10000000)
const data=z.object({
 headline:z.string().trim().min(1).max(64),caption:z.string().trim().min(1).max(650),
 contact:z.string().trim().max(42),style:z.enum(['Indigo','Citrus','Forest']),
 language:z.enum(['English','Hinglish','Hindi']),source:z.enum(['WhatsApp','Instagram','Google Business Profile','Offline']),
 enquiries:count,sales:count
}).strict()
const router=Router()
router.use(auth,roles('owner','admin','agency_manager'))
const scope=req=>({workspaceId:req.workspaceId,businessId:req.params.business})
router.use('/:business',async(req,res,next)=>{
 const {_id,workspaceId}={_id:req.params.business,workspaceId:req.workspaceId}
 if(!mongoose.isObjectIdOrHexString(_id)||!await Business.exists({_id,workspaceId,isActive:true}))return res.status(404).json({message:'Active business not found.'})
 res.set('Cache-Control','no-store')
 next()
})
router.get('/:business',async(req,res)=>{
 const items=await Campaign.find(scope(req)).sort({updatedAt:-1}).limit(50).lean()
 res.json({items})
})
async function save(req,res){
 const editing=!!req.params.id
 const payload=editing?data.extend({revision:count}):data
 const parsed=payload.safeParse(req.body)
 if(!parsed.success||parsed.data.sales>parsed.data.enquiries)return res.status(400).json({message:'Check your text and totals. Converted enquiries cannot exceed enquiries.'})
 if(!editing)return res.status(201).json(await Campaign.create({...scope(req),...parsed.data}))
 if(!mongoose.isObjectIdOrHexString(req.params.id))return res.sendStatus(404)
 const {revision,...values}=parsed.data
 const item=await Campaign.findOneAndUpdate({...scope(req),_id:req.params.id,revision},{$set:values,$inc:{revision:1}},{returnDocument:'after'})
 if(!item)return res.status(409).json({message:'This campaign changed. Reload before editing it again.'})
 res.json(item)
}
router.post('/:business',requireActivePlan,save)
router.patch('/:business/:id',requireActivePlan,save)
router.delete('/:business/:id',async(req,res)=>{
 if(!mongoose.isObjectIdOrHexString(req.params.id))return res.sendStatus(404)
 const result=await Campaign.deleteOne({...scope(req),_id:req.params.id})
 res.sendStatus(result.deletedCount?204:404)
})
const actionSchema=new mongoose.Schema({
 workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
 done:[Number],contact:String,hours:String,quote:String,review:String
},{timestamps:true})
actionSchema.index({workspaceId:1,businessId:1},{unique:true})
export const ActionPlan=mongoose.model('ActionPlan',actionSchema)
const action=z.union([
 z.object({day:z.number().int().min(1).max(7),complete:z.boolean()}).strict(),
 z.object({contact:z.string().trim().max(42),hours:z.string().trim().max(120)}).strict(),
 z.object({quote:z.string().trim().max(90)}).strict(),
 z.object({review:z.string().trim().max(400)}).strict(),
 z.object({restart:z.literal(true)}).strict()
])
router.get('/:business/plan/current',async(req,res)=>{
 res.json(await ActionPlan.findOne(scope(req))||{done:[]})
})
router.patch('/:business/plan/current',requireActivePlan,async(req,res)=>{
 const parsed=action.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Invalid plan update.'})
 const v=parsed.data
 const op=v.day?{[v.complete?'$addToSet':'$pull']:{done:v.day}}:{$set:v.restart?{done:[],review:''}:v}
 const doc=await ActionPlan.findOneAndUpdate(scope(req),op,{upsert:true,returnDocument:'after',setDefaultsOnInsert:false})
 res.json(doc)
})
router.use('/:business/leads',leads(Campaign))
export default router

const contentSchema=new mongoose.Schema({
 workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true},
 businessId:{type:mongoose.Schema.Types.ObjectId,required:true},
 day:String,headline:String,caption:String,source:String,language:String,
 subject:String,topic:Number,stage:String,revision:Number
},{timestamps:true})
contentSchema.index({workspaceId:1,businessId:1,day:1},{unique:true})
export const ContentDay=mongoose.model('ContentDay',contentSchema)
const calendarDay=z.string().regex(/^20\d\d-\d\d-\d\d$/).refine(s=>{
 const d=new Date(s)
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s
})
const post=data.pick({headline:true,caption:true,language:true}).extend({
 source:z.enum(['Google Business Profile','Instagram','WhatsApp']),
 subject:z.string().trim().min(1).max(120),topic:z.number().int().min(0).max(9),
 stage:z.enum(['Draft','Ready','Posted']),revision:count
}).strict()
router.get('/:business/content/calendar',async(req,res)=>{
 const start=calendarDay.safeParse(req.query.start)
 if(!start.success)return res.status(400).json({message:'Choose a valid start date.'})
 const end=new Date(Date.parse(start.data)+29*86400000).toISOString().slice(0,10)
 const items=await ContentDay.find({...scope(req),day:{$gte:start.data,$lte:end}}).sort({day:1}).limit(30).lean()
 res.json({items})
})
router.put('/:business/content/:day',requireActivePlan,async(req,res)=>{
 const parsed=post.safeParse(req.body)
 if(!calendarDay.safeParse(req.params.day).success||!parsed.success)
   return res.status(400).json({message:'Check the date, headline and caption.'})
 const key={...scope(req),day:req.params.day}
 const {revision,...values}=parsed.data
 try{
   if(!revision)return res.status(201).json(await ContentDay.create({...key,...values,revision:1}))
   const saved=await ContentDay.findOneAndUpdate({...key,revision},{$set:values,$inc:{revision:1}},{returnDocument:'after'})
   if(saved)return res.json(saved)
 }catch(e){if(e.code!==11000)throw e}
 res.status(409).json({message:'Someone else saved this date. Copy your edits, then reload to see their version.'})
})
