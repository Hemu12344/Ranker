import {Router} from 'express'
import mongoose from 'mongoose'
import {z} from 'zod'
import {requireActivePlan} from '../middleware/requireEntitlement.js'
const schema=new mongoose.Schema({
 workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
 name:String,phone:String,source:String,stage:String,nextDate:String,notes:String,
 campaign:String,label:String,revision:{type:Number,default:0}
},{timestamps:true})
schema.index({workspaceId:1,businessId:1,updatedAt:-1})
export const Lead=mongoose.model('Lead',schema)
const fields=z.object({
 name:z.string().trim().min(1).max(100),
 phone:z.string().trim().regex(/^(?:\+[1-9]\d{6,14})?$/),
 source:z.enum(['WhatsApp','Instagram','Google Business Profile','Offline','Website','Referral','Other']),
 stage:z.enum(['New','Contacted','Qualified','Won','Lost']),
 nextDate:z.string().refine(x=>!x||(/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x)),
 notes:z.string().trim().max(600),campaign:z.string().regex(/^(?:[a-f0-9]{24})?$/)
}).strict()
const scope=req=>({workspaceId:req.workspaceId,businessId:req.params.business})
export default function leads(Campaign){
 const router=Router({mergeParams:true})
 router.get('/',async(req,res)=>{
  const items=await Lead.find(scope(req)).sort({updatedAt:-1}).limit(501).lean()
  res.json({items:items.slice(0,500),limited:items.length>500})
 })
 async function save(req,res){
  const id=req.params.id
  const validation=id?fields.extend({revision:z.number().int().nonnegative()}):fields
  const parsed=validation.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Check your name, international phone number and date.'})
  const {revision,...values}=parsed.data
  if(id&&!mongoose.isObjectIdOrHexString(id))return res.sendStatus(404)
  if(['Won','Lost'].includes(values.stage))values.nextDate=''
  values.label=''
  if(values.campaign){
   const parent=await Campaign.findOne({...scope(req),_id:values.campaign})
   if(!parent)return res.status(400).json({message:'Campaign unavailable. Choose another campaign or unlink it.'})
   values.label=parent.headline
   values.source=parent.source
  }
  if(!id)return res.status(201).json(await Lead.create({...scope(req),...values}))
  const updated=await Lead.findOneAndUpdate({...scope(req),_id:id,revision},{$set:values,$inc:{revision:1}},{returnDocument:'after'})
  if(!updated)return res.status(409).json({message:'Lead changed or removed. Reload before editing.'})
  res.json(updated)
 }
 router.post('/',requireActivePlan,save)
 router.patch('/:id',requireActivePlan,save)
 router.delete('/:id',async(req,res)=>{
  if(!mongoose.isObjectIdOrHexString(req.params.id)||!/^\d+$/.test(req.query.revision||''))return res.sendStatus(400)
  const result=await Lead.deleteOne({...scope(req),_id:req.params.id,revision:Number(req.query.revision)})
  res.sendStatus(result.deletedCount?204:409)
 })
 return router
}
