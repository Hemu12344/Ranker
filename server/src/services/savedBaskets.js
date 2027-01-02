import mongoose from 'mongoose'
import {randomUUID} from 'node:crypto'
import {z} from 'zod'
import StoreProduct from '../models/StoreProduct.js'

// A buyer id is unique across stores. Still bind every query to the store.
// Never retain delivery details, totals, discounts or payment credentials.
const schema=new mongoose.Schema({
 _id:mongoose.Schema.Types.ObjectId,workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
 revision:String,expires:{type:Date,expires:0},
 items:[new mongoose.Schema({productId:mongoose.Schema.Types.ObjectId,quantity:Number,priceMinor:Number},{_id:false})]
},{versionKey:false})
export const Basket=mongoose.model('SavedBasket',schema)
const item=z.object({productId:z.string().regex(/^[a-f0-9]{24}$/),quantity:z.number().int().min(1).max(100)}).strict()
const changes=z.discriminatedUnion('action',[
 z.object({action:z.literal('delete'),revision:z.uuid()}).strict(),
 z.object({action:z.literal('save'),revision:z.uuid().nullable(),approved:z.literal(true),
  items:z.array(item).min(1).max(20).refine(rows=>new Set(rows.map(i=>i.productId)).size===rows.length)}).strict()
])
const key=req=>({...req.storeScope,_id:req.buyer._id})
const catalog=(scope,items)=>StoreProduct.find({...scope,active:true,_id:{$in:items.map(i=>i.productId)}}).select('stock priceMinor').lean()
async function view(scope,basket){
 if(!basket)return {revision:null,items:[]}
 const {revision,items,expires}=basket
 const live=new Map((await catalog(scope,items)).map(p=>[String(p._id),p]))
 return {revision,expires,items:items.map(({productId,quantity,priceMinor})=>{
  const row=live.get(String(productId))
  return {productId,quantity,available:!!row&&row.stock>=quantity,priceMinor:row?.priceMinor,changed:!!row&&row.priceMinor!==priceMinor}
 })}
}
// Mounted after the store and verified buyer middleware.
export function registerBaskets(router,path,limit){
 router.get(path,limit,async(req,res)=>{
  const row=await Basket.findOne({...key(req),expires:{$gt:new Date()}}).lean()
  res.json(await view(req.storeScope,row))
 })
 router.post(path,limit,async(req,res)=>{
  const body=changes.safeParse(req.body)
  if(!body.success)return res.sendStatus(400)
  const {action,revision,items}=body.data
  const match={...key(req),revision,expires:{$gt:new Date()}}
  if(action==='delete'){
   const result=await Basket.deleteOne(match)
   if(!result.deletedCount)return res.sendStatus(409)
   return res.json({revision:null,items:[]})
  }
  const rows=await catalog(req.storeScope,items)
  const lines=items.map(i=>{
   const product=rows.find(p=>String(p._id)===i.productId)
   return product?.stock>=i.quantity?{...i,priceMinor:product.priceMinor}:null
  })
  if(lines.includes(null))return res.sendStatus(422)
  const update={revision:randomUUID(),expires:new Date(Date.now()+604800000),items:lines}
  try{
   const row=await Basket.findOneAndUpdate(revision?match:{...key(req),expires:{$lte:new Date()}},
    {$set:update},{returnDocument:'after',upsert:!revision}).lean()
   if(!row)return res.sendStatus(409)
   res.json(await view(req.storeScope,row))
  }catch(err){
   if(err.code===11000)return res.sendStatus(409)
   throw err
  }
 })
}
