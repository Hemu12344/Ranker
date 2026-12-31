import mongoose from 'mongoose'
import {z} from 'zod'
import {createHash} from 'node:crypto'
import PlatformAudit from '../models/PlatformAudit.js'
import Business from '../models/Business.js'
import Competitor from '../models/competitor.js'
import Recommendation from '../models/recommendation.js'
import {periods,leadCounts,deskOnly} from './outcomeDesk.js'

// One current sign-off per property. Never send a portfolio, actor identity,
// contacts, prompts or competitor names in the client export.
const Report=mongoose.model('ClientSignoff',new mongoose.Schema({
  _id:String,workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
  revision:Number,digest:String,snapshot:mongoose.Schema.Types.Mixed,
  state:{type:String,enum:['ready','withdrawn']},actor:mongoose.Schema.Types.ObjectId,
},{timestamps:true}))
const digest=snapshot=>createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')
const reportId=(w,b)=>String(w)+':'+String(b)
function counts(Model,workspaceId,ids,status,session){
  return Model.aggregate([{$match:{workspaceId,businessId:{$in:ids},status}},
    {$group:{_id:'$businessId',total:{$sum:1}}}]).session(session||null)
}
async function summaries(workspaceId,items,session){
  const range=periods()
  const ids=items.map(b=>b._id)
  const leads=await leadCounts(workspaceId,ids,range,session)
  const rivals=await counts(Competitor,workspaceId,ids,'approved',session)
  const actions=await counts(Recommendation,workspaceId,ids,'pending',session)
  const count=(rows,id)=>rows.find(r=>String(r._id)===String(id))?.total||0
  return items.map(b=>({
    name:b.name,city:b.city,category:b.category,
    from:range.current.toISOString().slice(0,10),through:new Date(+range.end-1).toISOString().slice(0,10),
    leads:leads(b._id),trackedCompetitors:count(rivals,b._id),openActions:count(actions,b._id),
  }))
}
const command=z.object({action:z.enum(['approve','withdraw','export']),revision:z.number().int().nonnegative(),
  digest:z.string().regex(/^[a-f0-9]{64}$/),approved:z.literal(true)}).strict()
export function clientReports(router,paid){
  const path='/client-reports'
  router.get(path,deskOnly,paid,async(req,res)=>{
    const workspaceId=req.workspaceId
    const items=await Business.find({workspaceId,isActive:true}).sort({_id:1}).limit(101).select('name city category').lean()
    const limited=items.length>100
    if(limited)items.pop()
    const [rows,saved]=await Promise.all([summaries(workspaceId,items),
      Report.find({workspaceId,businessId:{$in:items.map(b=>b._id)}}).select('businessId revision digest state').lean()])
    res.json({limited,items:rows.map((snapshot,i)=>{
      const id=items[i]._id
      const report=saved.find(r=>String(r.businessId)===String(id))
      const hash=digest(snapshot)
      return {id,snapshot,digest:hash,revision:report?.revision||0,
        ready:report?.state==='ready'&&report.digest===hash}
    })})
  })
  router.post(path+'/:businessId',deskOnly,paid,async(req,res)=>{
    const parsed=command.safeParse(req.body)
    if(!parsed.success||!mongoose.isObjectIdOrHexString(req.params.businessId))return res.sendStatus(400)
    const {action,revision,digest:expected}=parsed.data
    if(action!=='export'&&req.workspaceRole!=='owner')return res.sendStatus(403)
    const {workspaceId}=req
    const businessId=new mongoose.Types.ObjectId(req.params.businessId)
    const _id=reportId(workspaceId,businessId)
    const result=await mongoose.connection.transaction(async session=>{
      const b=await Business.findOne({workspaceId,_id:businessId,isActive:true}).session(session).lean()
      if(!b)return null
      const [snapshot]=await summaries(workspaceId,[b],session)
      if(digest(snapshot)!==expected)return null
      const saved=await Report.findById(_id).session(session).lean()
      if((saved?.revision||0)!==revision)return null
      const ready=saved?.state==='ready'&&saved.digest===expected
      if((action==='approve')===ready)return null
      if(action==='export'){
        // Write the same record as withdrawal, serializing concurrent decisions.
        await Report.updateOne({_id},{$currentDate:{updatedAt:true}},{session,timestamps:false})
      }else{
        await Report.updateOne({_id},{$set:{workspaceId,businessId,revision:revision+1,actor:req.user._id,
          digest:expected,snapshot,state:action==='approve'?'ready':'withdrawn'}},{upsert:true,session})
      }
      await PlatformAudit.create([{workspace:workspaceId,actor:req.user._id,action:'client_report_'+action,
        reason:'Single business report decision',after:{businessId,revision,digest:expected}}],{session})
      return action==='export'?{report:snapshot}:{success:true}
    }).catch(e=>{if(e.code===11000)return null;throw e})
    if(!result)return res.sendStatus(409)
    res.json(result)
  })
}
