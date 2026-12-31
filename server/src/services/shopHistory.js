import mongoose from 'mongoose'
import {isDeepStrictEqual} from 'node:util'
import {rateLimit} from 'express-rate-limit'
import {z} from 'zod'
import {enrolled} from '../config/merchantPilot.js'
import {simpleSetupEnabled} from '../config/simpleSetup.js'
import PlatformAudit from '../models/PlatformAudit.js'
import {premiumError,websiteTier} from './premiumWebsite.js'
import {reverseTestLaunch} from './managedRehearsal.js'

const day=86400000
const snapshot=new mongoose.Schema({
  workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true},
  businessId:{type:mongoose.Schema.Types.ObjectId,required:true},
  page:{type:mongoose.Schema.Types.ObjectId,required:true},
  kind:{type:String,enum:['public','undo'],required:true},
  revision:{type:Number,required:true},savedAt:{type:Date,required:true},
  expiresAt:{type:Date,required:true},name:{type:String,required:true},
  profile:{type:mongoose.Schema.Types.Mixed,required:true,select:false},
})
snapshot.index({workspaceId:1,businessId:1,page:1,kind:1,revision:-1},{unique:true})
snapshot.index({expiresAt:1},{expireAfterSeconds:0})
const Version=mongoose.model('ShopPageVersion',snapshot)
const scope=(req,page)=>({...req.pageScope,page:page._id})
export const historyEnabled=id=>simpleSetupEnabled(id)&&enrolled(id,process.env.SHOP_HISTORY_WORKSPACES)

async function store(req,page,kind,profile,revision,session){
  const savedAt=new Date()
  const expiresAt=new Date(+savedAt+(kind==='public'?30:1)*day)
  await Version.create([{...scope(req,page),kind,profile,revision,savedAt,expiresAt,name:profile.name}],{session})
}

// Only the outgoing public profile is archived. The destination address, quote,
// inventory, customer records and payment connections belong to other workflows.
export async function archiveOutgoing(req,page,nextLive,session){
  if(!page.live||isDeepStrictEqual(page.live,nextLive))return
  await store(req,page,'public',page.live,page.revision,session)
  const filter={...scope(req,page),kind:'public'}
  const keep=await Version.find(filter).select('_id').sort({revision:-1}).limit(3).session(session).lean()
  await Version.deleteMany({...filter,_id:{$nin:keep.map(x=>x._id)}},{session})
}
const command=z.object({revision:z.number().int().positive(),approved:z.literal(true)}).strict()
const eligible=(req,page)=>({...scope(req,page),expiresAt:{$gt:new Date()},
  $or:[{kind:'public'},{kind:'undo',revision:page.revision}]})
const unavailable=res=>res.status(409).json({code:'STALE_VERSION',message:'The page or saved copy changed. Refresh and review again.'})
export function registerShopHistory(router,{Presence,owner,active,draftProfile,view}){
  const path='/manage/:id/history'
  const guards=[owner,active,(req,res,next)=>{
    if(!req.localShop||!req.dashboardAccess||!historyEnabled(req.workspaceId))return res.sendStatus(404)
    next()
  }]
  router.get(path,...guards,async(req,res)=>{
    const page=await Presence.findOne(req.pageScope).select('revision').lean()
    if(!page)return res.sendStatus(404)
    const versions=await Version.find(eligible(req,page)).select('kind revision name savedAt expiresAt')
      .sort({revision:-1}).limit(4).lean()
    res.json({revision:page.revision,versions})
  })
  const valid=(req,res,next)=>/^[a-f0-9]{24}$/.test(req.params.copy)?next():res.sendStatus(404)
  router.get(path+'/:copy',...guards,valid,async(req,res)=>{
    const page=await Presence.findOne(req.pageScope).select('revision').lean()
    if(!page)return res.sendStatus(404)
    const row=await Version.findOne({...eligible(req,page),_id:req.params.copy}).select('+profile').lean()
    if(!row)return res.sendStatus(404)
    res.json({revision:page.revision,profile:row.profile})
  })
  const limit=rateLimit({windowMs:60000,limit:10,keyGenerator:req=>String(req.workspaceId)})
  router.post(path+'/:copy/restore',...guards,valid,limit,async(req,res)=>{
    const input=command.safeParse(req.body)
    if(!input.success)return res.sendStatus(400)
    const {revision}=input.data
    const result=await mongoose.connection.transaction(async session=>{
      const page=await Presence.findOne({...req.pageScope,revision}).select('revision draft').session(session).lean()
      if(!page)return null
      const row=await Version.findOne({...eligible(req,page),_id:req.params.copy}).select('+profile').session(session).lean()
      if(!row)return null
      const parsed=draftProfile.safeParse(row.profile)
      if(!parsed.success)return null
      if(premiumError(parsed.data.website,websiteTier(req.workspace),req.workspace))return {blocked:true}
      const saved=await Presence.findOneAndUpdate({...req.pageScope,_id:page._id,revision},
        {$set:{draft:parsed.data},$inc:{revision:1},$unset:{launchQuote:1}},{session,returnDocument:'after'})
      if(!saved)return null
      await Version.deleteMany({...scope(req,page),kind:'undo'},{session})
      if(row.kind==='public'&&page.draft)await store(req,page,'undo',page.draft,saved.revision,session)
      if(process.env.NODE_ENV!=='production')await reverseTestLaunch(req,session,revision)
      await PlatformAudit.create([{workspace:req.workspaceId,actor:req.user._id,
        action:row.kind==='public'?'local_history_restore':'local_history_undo',
        reason:'Owner confirmed a private copy. Live site unchanged.',
        before:{revision},after:{businessId:req.pageScope.businessId,version:row._id,revision:saved.revision}}],{session})
      return {page:view(saved,req.workspace)}
    })
    if(!result)return unavailable(res)
    if(result.blocked)return res.status(402).json({code:'VERSION_TIER',message:'This saved website requires a higher plan.'})
    res.json(result.page)
  })
}
