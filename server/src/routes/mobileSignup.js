import {Router} from 'express'
import {createHmac,randomInt,randomUUID} from 'node:crypto'
import mongoose from 'mongoose'
import {z} from 'zod'
import {mobilePilot} from '../config/mobileSignup.js'
import User from '../models/user.js'
import Workspace from '../models/workspace.js'
import Audit from '../models/PlatformAudit.js'
import {createToken} from '../controllers/auth.controller.js'
import {issueMfaChallenge} from '../services/mfaSession.js'

// One challenge slot per mobile across sign-in and sign-up. TTL is housekeeping,
// never the expiry check. No plaintext OTP, mobile or provider payload in Mongo.
const slotSchema=new mongoose.Schema({
  _id:String, challenge:{type:String,index:true}, digest:String, purpose:String, tries:Number,
  sent:Date, expires:Date, discardAt:{type:Date,expires:0}, delivered:Boolean,
})
export const MobileChallenge=mongoose.model('MobileChallenge',slotSchema)
const Owner=mongoose.model('MobileOwner',new mongoose.Schema({
  _id:String, user:{type:mongoose.Schema.Types.ObjectId,required:true},
  workspace:{type:mongoose.Schema.Types.ObjectId,required:true},
}))
const Daily=mongoose.model('MobileDaily',new mongoose.Schema({
  _id:String, count:Number, discardAt:{type:Date,expires:0},
}))
const locale=z.enum(['hi','en','hinglish'])
const request=z.object({phone:z.string().regex(/^[6-9][0-9]{9}$/),language:locale,consent:z.literal(true)}).strict()
const answer=z.object({challenge:z.uuid(),code:z.string().regex(/^[0-9]{6}$/)}).strict()

// Only a server-injected test transport. A public request cannot select a
// gateway, destination country, delivery bypass, price or verification result.
const tag=(...values)=>createHmac('sha256',process.env.MOBILE_OTP_SECRET)
  .update(JSON.stringify(values)).digest('hex')
const failure=(res,status,code)=>res.status(status).json({code})
const unavailable=res=>failure(res,503,'MOBILE_UNAVAILABLE')
const invalid=res=>failure(res,400,'MOBILE_INVALID')

async function reserve(key,max,day,session) {
  const result=await Daily.findOneAndUpdate({_id:day+':'+key},{
    $inc:{count:1},$setOnInsert:{discardAt:new Date((day+2)*86400000)},
  },{upsert:true,returnDocument:'after',session})
  if(result.count>max)throw new Error('MOBILE_LIMIT')
}

async function start(req,res,purpose) {
  const parsed=request.safeParse(req.body)
  if(!parsed.success)return invalid(res)
  const {phone,language}=parsed.data
  const destination='+91'+phone
  const ref=tag('mobile',destination)
  const now=Date.now(),day=Math.floor(now/86400000)
  const challenge=randomUUID(),code=String(randomInt(1000000)).padStart(6,'0')
  try {
    await mongoose.connection.transaction(async session=>{
      await MobileChallenge.updateOne({_id:ref,sent:{$lte:new Date(now-60000)}},{$set:{
        challenge,purpose,digest:tag('otp',challenge,purpose,code),tries:0,delivered:false,
        sent:new Date(now),expires:new Date(now+300000),discardAt:new Date(now+600000),
      }},{upsert:true,session})
      await reserve(ref,5,day,session)
      await reserve('total',50,day,session)
    })
  } catch(e) {
    if(e.code!==11000&&e.message!=='MOBILE_LIMIT')throw e
    const wait=e.code===11000?60:Math.ceil(((day+1)*86400000-now)/1000)
    res.set('Retry-After',String(wait))
    return failure(res,429,'MOBILE_LIMIT')
  }
  try {
    await req.app.locals.sendPilotCode({destination,language,code})
  } catch { return unavailable(res) }
  const sent=await MobileChallenge.updateOne({_id:ref,challenge},{$set:{delivered:true}})
  if(!sent.modifiedCount)return unavailable(res)
  res.json({challenge,wait:60})
}

async function finish(req,res,purpose) {
  const parsed=answer.safeParse(req.body)
  if(!parsed.success)return invalid(res)
  const {challenge,code}=parsed.data
  const identity={challenge,purpose,delivered:true,expires:{$gt:new Date()}}
  const result=await mongoose.connection.transaction(async session=>{
    const slot=await MobileChallenge.findOneAndUpdate({...identity,tries:{$lt:5}},
      {$inc:{tries:1}},{returnDocument:'after',session})
    if(!slot)return null
    const consumed=await MobileChallenge.updateOne({...identity,_id:slot._id,digest:tag('otp',challenge,purpose,code)},
      {$set:{delivered:false},$unset:{digest:1}},{session})
    if(!consumed.modifiedCount)return null

    const mapping=await Owner.findById(slot._id).session(session)
    let user,workspace
    if(mapping) {
      user=await User.findOne({_id:mapping.user,phoneVerifiedAt:{$type:'date'},platformRole:'user',status:'active',
        memberships:{$elemMatch:{workspace:mapping.workspace,status:'active',role:'owner'}}}).session(session)
      workspace=await Workspace.findOne({_id:mapping.workspace,mobileLocal:true,owner:mapping.user,status:'active'}).session(session)
      if(!user||!workspace)return null
      if(user.mfaEnabled)return issueMfaChallenge(user,workspace._id,{session})
    } else {
      if(purpose!=='register')return {missing:true}
      workspace=new Workspace({name:'Growbhaya',mobileLocal:true})
      // Existing e-mail addresses and their unique index remain untouched.
      // A non-address identifier cannot be registered or recovered via e-mail.
      const id=new mongoose.Types.ObjectId()
      user=new User({_id:id,name:'Owner',email:'mobile:'+id,password:randomUUID()+randomUUID(),
        phoneVerifiedAt:new Date(),memberships:[{workspace:workspace._id,role:'owner',status:'active',
          advancedDashboard:{status:'locked',revision:0,changedAt:new Date()}}]})
      workspace.owner=id
      await workspace.save({session})
      await user.save({session})
      await Owner.create([{_id:slot._id,user:id,workspace:workspace._id}],{session})
    }
    await Audit.create([{actor:user._id,workspace:workspace._id,action:mapping?'mobile_login':'mobile_signup',
      reason:'Owner verified mobile possession'}],{session})
    return {token:createToken(user,workspace._id),created:!mapping}
  })
  if(!result)return invalid(res)
  if(result.missing)return failure(res,409,'MOBILE_SIGNUP_REQUIRED')
  return res.json({data:result})
}

const mobile=Router()
mobile.use((req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(!mobilePilot()||typeof req.app.locals.sendPilotCode!=='function')return res.sendStatus(404)
  next()
})
mobile.get('/ready',(_req,res)=>res.json({available:true}))
for(const purpose of ['register','login']){
  mobile.post('/'+purpose+'/send',(req,res)=>start(req,res,purpose))
  mobile.post('/'+purpose+'/verify',(req,res)=>finish(req,res,purpose))
}
mobile.use((_error,_req,res,_next)=>unavailable(res))
export default mobile
