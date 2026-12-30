import {sendCode,checkCode} from './otp.js'
import {Router} from 'express'
import {randomBytes,createHash} from 'node:crypto'
import {rateLimit} from 'express-rate-limit'
import {rateLimitFeedback} from '../middleware/rateLimitFeedback.js'
import mongoose from 'mongoose'
import User from '../models/user.js'
import auth from '../middleware/requireAuth.js'
import {getTransporter} from '../utils/emailService.js'
const Link=mongoose.model('AccountLink',new mongoose.Schema({
 user:mongoose.Schema.Types.ObjectId,kind:String,version:Number,digest:{type:String,unique:true},expires:{type:Date,expires:0}
}))
const hash=t=>createHash('sha256').update(t).digest('hex')
const links=Router()
links.use(rateLimit({limit:12,windowMs:900000,standardHeaders:true,legacyHeaders:false,handler:rateLimitFeedback('account')}))
async function send(user,kind){
 const origin=new URL(process.env.CLIENT_URL||'http://localhost:5173')
 if(process.env.NODE_ENV==='production'&&origin.protocol!=='https:')throw Error('HTTPS required')
 const token=randomBytes(32).toString('hex')
 const action='Reset your Growbhaya password'
 await Link.findOneAndUpdate({user:user._id,kind},{user:user._id,kind,version:user.tokenVersion||0,digest:hash(token),expires:new Date(Date.now()+1800000)},{upsert:true})
 await getTransporter().sendMail({from:process.env.MAIL_FROM,to:{name:'',address:user.email},subject:action,text:action+'\n'+origin.origin+'/account/'+kind+'#'+token+'\nThis single-use link expires in 30 minutes. Ignore it if you did not request it.'})
}
links.post('/forgot',async(req,res)=>{
 const email=req.body?.email
 if(typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return res.status(400).json({message:'Enter a valid email.'})
 const user=await User.findOne({email:email.trim().toLowerCase(),status:'active'})
 if(user)void send(user,'reset').catch(()=>console.error('Reset mail delivery failed'))
 res.json({message:'If the account exists, check your inbox for a link valid for 30 minutes.'})
})
links.post('/verify',auth,sendCode)
links.post('/otp',auth,checkCode)
links.post('/confirm',async(req,res)=>{
 const {kind,token,password}=req.body||{}
 if(kind!=='reset'||typeof token!=='string'||!/^[0-9a-f]{64}$/.test(token))return res.status(400).json({message:'Invalid link.'})
 if(kind==='reset'&&(typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72))return res.status(400).json({message:'Use at least 8 characters and at most 72 UTF-8 bytes.'})
 await mongoose.connection.transaction(async session=>{
  const link=await Link.findOneAndDelete({kind,digest:hash(token),expires:{$gt:new Date()}},{session})
  const user=link&&await User.findOne({_id:link.user,status:'active'}).session(session)
  if(!user||(user.tokenVersion||0)!==link.version)throw Object.assign(Error('Link expired or already used.'),{status:400})
  user.password=password;user.tokenVersion=link.version+1
  await user.save({session})
 })
 res.json({message:'Password changed. Sign in again.'})
})
export default links
