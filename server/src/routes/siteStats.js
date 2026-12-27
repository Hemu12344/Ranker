import mongoose from 'mongoose'

const schema=new mongoose.Schema({
 workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
 visit:String,started:{type:Date,default:Date.now,expires:35*86400},converted:Boolean
})
schema.index({workspaceId:1,businessId:1,visit:1},{unique:true})
schema.index({workspaceId:1,businessId:1,started:1})
export const SiteVisit=mongoose.model('SiteVisit',schema)

export async function recordVisit({workspaceId,businessId},visit,converted=false){
 const key={workspaceId,businessId,visit}
 const op={$setOnInsert:{started:new Date()},...(converted?{$set:{converted:true}}:{})}
 try{await SiteVisit.updateOne(key,op,{upsert:true})}
 catch(e){
  if(e.code!==11000)throw e
  if(converted)await SiteVisit.updateOne(key,{$set:{converted:true}})
 }
}

export async function totals({workspaceId,businessId},days){
 const [counts]=await SiteVisit.aggregate([
  {$match:{workspaceId:new mongoose.Types.ObjectId(workspaceId),businessId:new mongoose.Types.ObjectId(businessId),
   started:{$gte:new Date(Date.now()-days*86400000)}}},
  {$group:{_id:null,visits:{$sum:1},converted:{$sum:{$cond:['$converted',1,0]}}}}
 ])
 return {visits:counts?.visits||0,converted:counts?.converted||0}
}
