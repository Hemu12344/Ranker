import {quoteChoice,assistQuote} from "./quoteAssistant.js"
// Private estimates for direct business. They never create an order, capture
// payment or change the gateway, the CRM outcome or an invoice.
import {createHash} from 'node:crypto'
import mongoose from 'mongoose'
import {z} from 'zod'
import {PLANS} from '../config/entitlements.js'
import {setupAllowed} from '../config/guidedRegistration.js'
import {shopLimits} from './shopCredits.js'
import {Lead,stopped} from '../routes/leads.js'
import {rateLimit} from 'express-rate-limit'

const oid=mongoose.Schema.Types.ObjectId
const schema=new mongoose.Schema({
 workspaceId:oid,businessId:oid,owner:oid,request:String,bodyHash:String,leadId:oid,source:String,stage:String,
 revision:Number,period:String,validUntil:String,nextDate:String,totalMinor:Number,receivedMinor:Number,
 items:[new mongoose.Schema({description:String,quantity:Number,unitMinor:Number},{_id:false})],
 journal:[new mongoose.Schema({event:String,at:Date,amountMinor:Number},{_id:false})]
},{timestamps:true,versionKey:false})
schema.index({workspaceId:1,request:1},{unique:true})
schema.index({workspaceId:1,businessId:1,stage:1,nextDate:1,_id:1})
schema.index({workspaceId:1,businessId:1,leadId:1})
export const Deal=mongoose.model('OwnerEstimate',schema)
const Meter=mongoose.model('EstimatePeriod',new mongoose.Schema({_id:String,count:Number}))
export const capacities={trial:3,starter:30,growth:120,agency:500,enterprise:1000}
export const plans=()=>Object.entries(capacities).map(([id,max])=>({id,max,credits:shopLimits[id],name:PLANS[id].name,price:PLANS[id].amount}))
export const ist=(at=new Date(),offset=0)=>new Date(+at+19800000+offset*86400000).toISOString().slice(0,10)
const date=z.string().regex(/^20\d\d-\d\d-\d\d$/).refine(s=>Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s)
const id=z.string().regex(/^[a-f0-9]{24}$/)
const source=z.enum(['Offline','Referral','Website','Instagram','Google Business Profile','WhatsApp','Other'])
const amount=z.number().int().positive().max(100000000)
const item=z.object({
 description:z.string().trim().min(1).max(90).regex(/^[^<>\p{Cc}\u202a-\u202e\u2066-\u2069]+$/u),
 quantity:z.number().int().min(1).max(1000),unitMinor:amount
}).strict()
export const proposal=z.object({request:z.uuid(),leadId:id.optional(),source,
 items:z.array(item).min(1).max(12),validUntil:date,nextDate:date}).strict()
const base={id,revision:z.number().int().nonnegative()}
export const update=z.discriminatedUnion('action',[
 ...['sent','accepted','declined','reopen'].map(action=>z.object({...base,action:z.literal(action)}).strict()),
 z.object({...base,action:z.literal('later'),nextDate:date}).strict(),
 ...['received','returned'].map(action=>z.object({...base,action:z.literal(action),amountMinor:amount,confirmed:z.literal(true)}).strict())
])
export function estimate(values,now=new Date()){
 const data=proposal.safeParse(values)
 if(!data.success)return null
 const {validUntil,nextDate,items}=data.data
 if(validUntil<ist(now)||validUntil>ist(now,90)||nextDate<ist(now)||nextDate>validUntil)return null
 const totalMinor=items.reduce((sum,i)=>sum+i.quantity*i.unitMinor,0)
 return totalMinor>100000000?null:{...data.data,totalMinor}
}
export function transition(row,change,now=new Date()){
 const {stage,receivedMinor,totalMinor}=row
 const {action,amountMinor,nextDate}=change
 const today=ist(now),valid=row.validUntil>=today
 if(row.journal.length>=200)return null
 if(action==='sent'&&stage==='draft'&&valid)return {stage:'sent'}
 if(action==='accepted'&&stage==='sent'&&valid)return {stage:'accepted',nextDate:today}
 if(action==='declined'&&['draft','sent','accepted'].includes(stage)&&!receivedMinor)return {stage:'declined',nextDate:''}
 if(action==='reopen'&&stage==='declined'&&valid)return {stage:'draft',nextDate:today}
 if(action==='later'&&['draft','sent','accepted'].includes(stage)&&nextDate>=today&&
   nextDate<=(stage==='accepted'?ist(now,90):row.validUntil))return {nextDate}
 if(action==='received'&&stage==='accepted'&&amountMinor<=totalMinor-receivedMinor){
  const balance=receivedMinor+amountMinor
  return {receivedMinor:balance,...(balance===totalMinor?{stage:'paid',nextDate:''}:{})}
 }
 if(action==='returned'&&['accepted','paid'].includes(stage)&&amountMinor<=receivedMinor)
  return {receivedMinor:receivedMinor-amountMinor,stage:'accepted',nextDate:today}
 return null
}
function key(req){return {...req.pageScope,owner:req.user._id}}
const periodKey=(req,day)=>String(req.workspaceId)+'/'+day.slice(0,7)
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
const enabled=req=>req.localShop&&req.workspaceRole==='owner'&&String(req.workspace.owner)===String(req.user._id)&&
 setupAllowed(req)&&['store','website',undefined].includes(req.entryChannel)&&Object.hasOwn(capacities,req.workspace.plan)
async function contact(req,leadId){
 if(!leadId)return {blocked:false}
 const lead=await Lead.findOne({...req.pageScope,_id:leadId}).select('phone source stage').lean()
 return {blocked:!lead||['Won','Lost'].includes(lead.stage)||!!lead.phone&&await stopped(req,lead.phone),source:lead?.source}
}
export async function createDeal(req){
 const raw=proposal.safeParse(req.body)
 if(!raw.success)return {status:400}
 const lookup={...key(req),request:raw.data.request},bodyHash=hash(raw.data)
 const replay=async()=>{const saved=await Deal.findOne(lookup).select('bodyHash').lean()
  return !saved?null:saved.bodyHash===bodyHash?{status:200,id:saved._id}:{status:409}}
 const prior=await replay()
 if(prior)return prior
 const now=new Date(),data=estimate(raw.data,now)
 if(!data)return {status:400}
 const lead=await contact(req,data.leadId)
 if(lead.blocked)return {status:409}
 if(lead.source)data.source=lead.source
 const period=periodKey(req,ist(now)),limit=capacities[req.workspace.plan]
 try{await Meter.updateOne({_id:period},{$setOnInsert:{count:0}},{upsert:true})}
 catch(e){if(e.code!==11000)throw e}
 try{
  const result=await mongoose.connection.transaction(async session=>{
   const held=await Meter.updateOne({_id:period,count:{$lt:limit}},{$inc:{count:1}},{session})
   if(!held.modifiedCount)return {status:429}
   const [row]=await Deal.create([{...data,...key(req),period,bodyHash,stage:'draft',revision:0,receivedMinor:0,
    journal:[{at:now,event:'draft'}]}],{session})
   return {status:201,id:row._id}
  })
  return result.status===429?(await replay())||result:result
 }catch(e){if(e.code!==11000)throw e;return (await replay())||{status:409}}
}
export async function changeDeal(req){
 const parsed=update.safeParse(req.body)
 if(!parsed.success)return 400
 const {id,revision,action,amountMinor}=parsed.data
 const lookup={...key(req),_id:id,revision}
 const row=await Deal.findOne(lookup).lean()
 if(!row)return 409
 if(['sent','later','reopen'].includes(action)&&(await contact(req,row.leadId)).blocked)return 409
 const at=new Date(),next=transition(row,parsed.data,at)
 if(!next)return 409
 const result=await Deal.updateOne(lookup,{$set:next,$inc:{revision:1},$push:{journal:{at,event:action,amountMinor}}})
 return result.modifiedCount?200:409
}
const views=['focus','open','due','paid','declined','all']
const query=z.object({view:z.enum(views).default('focus'),page:z.coerce.number().int().min(1).max(100000).default(1),leadId:id.optional()}).strict()
export async function book(req,options){
 const day=ist(),period=periodKey(req,day)
 const scope=key(req)
 const match={workspaceId:new mongoose.Types.ObjectId(scope.workspaceId),businessId:new mongoose.Types.ObjectId(scope.businessId),owner:new mongoose.Types.ObjectId(scope.owner)}
 const open={$in:['draft','sent','accepted']}
 const active={stage:open}
 const due={...active,nextDate:{$lte:day}}
 const filter={focus:active,open:active,due,paid:{stage:'paid'},declined:{stage:'declined'},all:{}}[options.view]
 const limit=options.view==='focus'?1:10
 const criteria={...scope,...filter,...(options.leadId?{leadId:options.leadId}:{})}
 const [rows,used,summary,events]=await Promise.all([
  Deal.find(criteria).select('-owner -request -period -bodyHash -workspaceId -businessId').sort({nextDate:1,totalMinor:-1,_id:-1})
   .skip((options.page-1)*limit).limit(limit+1).lean(),
  Meter.findById(period).lean(),
  Deal.aggregate([{$match:match},{$group:{_id:'$stage',count:{$sum:1},
   outstanding:{$sum:{$subtract:['$totalMinor','$receivedMinor']}},
   due:{$sum:{$cond:[{$lte:['$nextDate',day]},1,0]}}}}]),
  Deal.aggregate([{$match:{...match,'journal.at':{$gte:new Date(day.slice(0,7)+'-01T00:00:00+05:30')}}},
    {$unwind:'$journal'},{$match:{'journal.event':{$in:['received','returned']},'journal.at':{$gte:new Date(day.slice(0,7)+'-01T00:00:00+05:30')}}},
    {$group:{_id:{event:'$journal.event',source:'$source'},amount:{$sum:'$journal.amountMinor'}}}])
 ])
 const totals={open:0,due:0,awaiting:0,received:0,returned:0,paid:0}
 for(const row of summary){
  if(open.$in.includes(row._id)){totals.open+=row.count;totals.due+=row.due}
  if(row._id==='accepted')totals.awaiting=row.outstanding
  if(row._id==='paid')totals.paid=row.count
 }
 const sources=new Map()
 for(const {_id:{event,source},amount} of events){
  totals[event]+=amount
  if(!sources.has(source))sources.set(source,{source,received:0,returned:0,net:0})
  const channel=sources.get(source)
  channel[event]+=amount
  channel.net=channel.received-channel.returned
 }
 const channels=[...sources.values()].sort((a,b)=>b.net-a.net||a.source.localeCompare(b.source))
 const list=await Promise.all(rows.slice(0,limit).map(async row=>({...row,blocked:(await contact(req,row.leadId)).blocked})))
 return {day,assistant:quoteChoice(req),plan:req.workspace.plan,plans:plans(),used:used?.count||0,totals,channels,rows:list,more:rows.length>limit,
  rehearsal:process.env.STAGE_BUNDLE==='true'}
}
export function registerDeals(router,active){
 const path='/manage/:id/estimates'
 const owner=(req,res,next)=>enabled(req)?next():res.sendStatus(404)
 const writes=rateLimit({limit:35,windowMs:60000})
 router.get(path,owner,active,async(req,res)=>{
  const parsed=query.safeParse(req.query)
  if(!parsed.success)return res.sendStatus(400)
  res.set('Cache-Control','private, no-store')
  res.json(await book(req,parsed.data))
 })
 router.post(path,owner,active,writes,async(req,res)=>{
  const result=await createDeal(req)
  res.status(result.status).json({id:result.id})
 })
 router.post(path+'/assist',owner,active,rateLimit({windowMs:60000,limit:4}),assistQuote)
 router.post(path+'/change',owner,active,writes,async(req,res)=>{
  res.sendStatus(await changeDeal(req))
 })
 router.post(path+'/check',owner,active,writes,async(req,res)=>{
  const data=z.object(base).strict().safeParse(req.body)
  if(!data.success)return res.sendStatus(400)
  const row=await Deal.findOne({...key(req),_id:data.data.id,revision:data.data.revision}).lean()
  if(!row||row.stage==='declined'||(['draft','sent'].includes(row.stage)&&row.validUntil<ist())||(await contact(req,row.leadId)).blocked)return res.sendStatus(409)
  res.json({ok:true})
 })
}
