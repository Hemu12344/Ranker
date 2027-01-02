// Optional encrypted inbox for the owner who approved the design. No JWT,
// provider key or raw prompt goes into a queue ticket, URL or application log.
import mongoose from 'mongoose'
import {createCipheriv,createDecipheriv,createHmac,randomBytes,randomUUID} from 'node:crypto'
import {z} from 'zod'
import {runTheme,validateTheme} from './actionDesign.js'
import {withSpendWorkspace} from './aiSpend.js'
import {getPlanStatus} from '../config/entitlements.js'
import {mobilePilot} from '../config/mobileSignup.js'
import User from '../models/user.js'
import Workspace from '../models/workspace.js'

const schema=new mongoose.Schema({
 _id:String,workspace:String,actor:String,version:Number,mfa:Boolean,
 request:String,context:String,provider:String,active:String,state:String,
 due:Date,born:Date,expires:Date,lease:String,ticket:String,position:Number,box:String
},{versionKey:false})
schema.index({expires:1},{expireAfterSeconds:0})
schema.index({active:1},{unique:true,sparse:true})
schema.index({state:1,due:1})
schema.index({workspace:1,actor:1,context:1,born:-1})
export const DesignJob=mongoose.model('DesignJob',schema)
export const jobsEnabled=(env=process.env)=>env.AI_PROVIDER_MODE==='metered'&&env.AI_THEME_JOBS==='true'&&
 env.STAGE_BUNDLE!=='true'&&/^[a-f0-9]{64}$/i.test(env.AI_THEME_JOB_KEY||'')
const hash=v=>createHmac('sha256',Buffer.from(process.env.AI_THEME_JOB_KEY,'hex')).update(JSON.stringify(v)).digest('hex')
const context=({businessId,channel,language,work,products})=>hash([businessId,channel,language,work,products||[]])
const scope=req=>({actor:String(req.user._id),workspace:String(req.workspaceId)})
function crypt(job,value){
 const key=Buffer.from(process.env.AI_THEME_JOB_KEY,'hex')
 const aad=Buffer.from(JSON.stringify([job._id,job.actor,job.workspace,job.request,job.context]))
 if(value!==undefined){
  const iv=randomBytes(12)
  const c=createCipheriv('aes-256-gcm',key,iv)
  c.setAAD(aad)
  const content=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()])
  return Buffer.concat([iv,c.getAuthTag(),content]).toString('base64')
 }
 const box=Buffer.from(job.box,'base64')
 const c=createDecipheriv('aes-256-gcm',key,box.subarray(0,12))
 c.setAAD(aad);c.setAuthTag(box.subarray(12,28))
 return JSON.parse(Buffer.concat([c.update(box.subarray(28)),c.final()]).toString('utf8'))
}
function show(job){
 const {state,provider,born,position}=job
 return {id:job._id,state,provider,born,position:state==='waiting'?position:undefined,
   ...(state==='ready'?{data:crypt(job)}:{})}
}
function allowed(req,res){
 res.set('Cache-Control','private, no-store')
 return jobsEnabled()&&req.workspaceRole==='owner'&&String(req.workspace.owner)===String(req.user._id)
}
export async function submitDesign(req,res){
 if(!allowed(req,res))return res.sendStatus(404)
 const id=z.uuid().safeParse(req.params.job)
 if(!id.success||req.body?.ticket||!req.body?.approval?.consent)return res.sendStatus(400)
 const prepared=await validateTheme(req)
 if(prepared.status!==200)return res.sendStatus(prepared.status)
 const {input,provider}=prepared
 const job={_id:id.data,...scope(req),version:req.user.tokenVersion||0,mfa:req.mfaVerified,
  request:hash(input),context:context(input),provider,active:String(req.workspaceId),
  state:'waiting',born:new Date(),due:new Date(),expires:new Date(Date.now()+86400000)}
 try{
  await DesignJob.create({...job,box:crypt(job,input)})
  res.status(202).json(show(job))
 }catch(error){
  if(error.code!==11000)throw error
  const prior=await DesignJob.findOne({_id:job._id,...scope(req),request:job.request,expires:{$gt:new Date()}}).lean()
  if(!prior)return res.sendStatus(409)
  res.json(show(prior))
 }
}
const inboxInput=z.object({
 work:z.string().max(250),language:z.enum(['hi','hinglish','en']),channel:z.enum(['store','website']),
 businessId:z.string().regex(/^[a-f0-9]{24}$/).optional(),products:z.array(z.string().max(50)).max(8).optional()
}).strict()
export async function inbox(req,res){
 if(!allowed(req,res))return res.sendStatus(404)
 const input=inboxInput.safeParse(req.body)
 if(!input.success)return res.sendStatus(400)
 const rows=await DesignJob.find({...scope(req),context:context(input.data),expires:{$gt:new Date()}}).sort({born:-1}).limit(6).lean()
 res.json({jobs:rows.map(show)})
}
const finished=(state,extra={})=>({$set:{state,...extra},$unset:{
 active:1,ticket:1,due:1,lease:1,position:1,...(state==='ready'?{}:{box:1})}})
export async function processDesign(){
 if(!jobsEnabled())return false
 const lease=randomUUID()
 const job=await DesignJob.findOneAndUpdate({state:'waiting',due:{$lte:new Date()}},
  {$set:{lease,due:new Date(Date.now()+18000)}},{sort:{due:1},returnDocument:'after'}).lean()
 if(!job)return false
 const match={_id:job._id,lease}
 try{
  if(Date.now()-job.born.getTime()>900000)throw Error()
  const [user,workspace]=await Promise.all([
   User.findOne({_id:job.actor,status:'active'}),Workspace.findOne({_id:job.workspace,status:'active'})])
  const member=user?.memberships.find(m=>String(m.workspace)===job.workspace&&m.status==='active')
  if(!workspace||member?.role!=='owner'||String(workspace.owner)!==job.actor||
    (user.tokenVersion||0)!==job.version||(user.mfaEnabled&&!job.mfa)||(user.phoneVerifiedAt&&!mobilePilot())||
    !getPlanStatus(workspace).allowed)throw Error()
  const req={user,workspace,workspaceRole:'owner',workspaceId:workspace._id,dashboardAccess:member.advancedDashboard,body:crypt(job)}
  await withSpendWorkspace(job.workspace,async()=>{
   const prepared=await validateTheme(req)
   if(prepared.status!==200||prepared.provider!==job.provider)throw Error()
   // Only a successful compare-and-swap can begin a paid call. Never take
   // over a running call after a crash, even if the provider response is lost.
   const result=await runTheme(req,prepared,job.ticket,async()=>{
    const r=await DesignJob.updateOne({...match,state:'waiting'},
     {$set:{state:'running',due:new Date(Date.now()+120000)},$unset:{ticket:1,box:1}})
    return r.modifiedCount===1
   })
   if(result.status===202){
    const {ticket,position,retryMs}=result.queue
    await DesignJob.updateOne({...match,state:'waiting'},{$set:{ticket,position,due:new Date(Date.now()+retryMs)}})
   }else if(result.status===409&&job.ticket){
    // A waiting lease can expire while the entire service sleeps.
    // This branch has not claimed a paid call.
    await DesignJob.updateOne({...match,state:'waiting'},{$unset:{ticket:1},$set:{due:new Date()}})
   }else if(result.status===200){
    await DesignJob.updateOne({...match,state:'running'},finished('ready',{box:crypt(job,result.data)}))
   }else await DesignJob.updateOne(match,finished(result.status===503?'review':'stopped'))
  })
 }catch{
  await DesignJob.updateOne(match,finished('review'))
 }
 return true
}
let timer,flight
const pending=new Set()
export async function startDesignWorker(){
 if(!jobsEnabled()||timer)return
 if(process.env.AI_THEME_JOB_KEY===process.env.JWT_SECRET)throw Error('Separate design inbox encryption key required')
 await DesignJob.createIndexes()
 timer=setInterval(()=>{
  if(flight)return
  flight=(async()=>{
   await DesignJob.updateMany({state:'running',due:{$lte:new Date()}},finished('review'))
   const due=await DesignJob.find({state:'waiting',due:{$lte:new Date()}}).select('_id').limit(18).lean()
   for(const _ of due){
    if(pending.size>=48)break
    const task=processDesign().catch(()=>console.error('Design job check failed')).finally(()=>pending.delete(task))
    pending.add(task)
   }
  })().catch(()=>console.error('Design inbox unavailable')).finally(()=>{flight=null})
 },650)
 timer.unref()
}
export async function stopDesignWorker(){clearInterval(timer);timer=null;await flight;await Promise.allSettled([...pending])}
