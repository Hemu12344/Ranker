import {createHash,randomUUID} from 'node:crypto'
import mongoose from 'mongoose'

// One small document per provider coordinates all API instances. Queued
// requests carry their own brief on the next poll. We retain only a digest,
// an opaque ticket and the workspace, never a prompt, photo or answer.
const schema=new mongoose.Schema({_id:String,jobs:[mongoose.Schema.Types.Mixed],starts:[Date],expires:Date,pausedUntil:Date})
schema.index({expires:1},{expireAfterSeconds:0})
const Lane=mongoose.model('ThemeLane',schema)
function setting(name,standard,limit){
 const value=Number(process.env[name]??standard)
 if(!Number.isInteger(value)||value<1||value>limit)throw Error('Invalid theme queue limits')
 return value
}
const remaining=(field,test)=>({$filter:{input:field,as:'j',cond:test}})
export async function enterLane({workspace,actor,provider,version,brief,businessId,ticket}){
 const width=setting('AI_THEME_CONCURRENCY',6,64)
 const rpm=setting('AI_THEME_RPM',60,1200)
 const id=ticket||randomUUID()
 const digest=createHash('sha256').update(JSON.stringify([actor,businessId,version,brief])).digest('hex')
 const jobs=Lane.collection
 const key={_id:provider}
 if(!ticket){
  try{await jobs.updateOne(key,{$setOnInsert:{jobs:[],starts:[]}},{upsert:true})}
  catch(error){if(error.code!==11000)throw error}
 }
 // The resume predicate and the claim are a single Mongo write. Two tabs
 // submitting the same ticket can never both obtain a running slot.
 const match=ticket?{...key,jobs:{$elemMatch:{id,workspace,digest,running:false}}}:key
 const until={$add:['$$NOW',45000]}
 const self={$eq:['$$j.id',id]}
 const stamp=ticket?
  {$map:{input:'$jobs',as:'j',in:{$cond:[self,{$mergeObjects:['$$j',{until}]},'$$j']}}}:
  {$cond:[{$or:[{$in:[workspace,'$jobs.workspace']},{$gte:[{$size:'$jobs'},160]}]},'$jobs',
    {$concatArrays:['$jobs',[{workspace,id,digest,until,running:false,born:'$$NOW'}]]}]}
 const result=await jobs.findOneAndUpdate(match,[
  {$set:{jobs:remaining('$jobs',{$and:[{$gt:['$$j.until','$$NOW']},{$or:['$$j.running',{$gt:['$$j.born',{$subtract:['$$NOW',900000]}]}]}]}),
    starts:remaining('$starts',{$gt:['$$j',{$subtract:['$$NOW',60000]}]}),expires:{$add:['$$NOW',1800000]}}},
  {$set:{jobs:stamp}},
  {$set:{canRun:{$and:[{$lte:[{$ifNull:['$pausedUntil','$$NOW']},'$$NOW']},{$in:[id,{$slice:['$jobs.id',width]}]},
     {$lt:[{$size:remaining('$jobs','$$j.running')},width]},{$lt:[{$size:'$starts'},rpm]}]}}},
  {$set:{
    jobs:{$map:{input:'$jobs',as:'j',in:{$cond:[{$and:[self,'$canRun']},
      {$mergeObjects:['$$j',{running:true,until:{$add:['$$NOW',100000]}}]},'$$j']}}},
    starts:{$cond:['$canRun',{$concatArrays:['$starts',['$$NOW']]},'$starts']}}},
  {$unset:'canRun'}
 ],{returnDocument:'after',includeResultMetadata:false,projection:{'jobs.id':1,'jobs.running':1}})
 const pos=result?.jobs.findIndex(j=>j.id===id)??-1
 if(pos<0)return {status:ticket?409:429}
 if(!result.jobs[pos].running){
  const position=result.jobs.slice(0,pos+1).filter(j=>!j.running).length
  return {status:202,queue:{ticket:id,position,retryMs:Math.min(9000,1500+position*110)}}
 }
 return {status:200,release:(cooldown=0)=>jobs.updateOne(key,{
  $pull:{jobs:{id,workspace}},
  ...(cooldown?{$max:{pausedUntil:new Date(Date.now()+Math.min(300000,cooldown))}}:{})
 })}
}
