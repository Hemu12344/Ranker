import {verificationStep} from '../services/registrationChecks.js'
import {createHmac,randomInt,randomUUID} from 'node:crypto'
import User from '../models/user.js'
import {getTransporter} from '../utils/emailService.js'
import {createToken} from '../controllers/auth.controller.js'

export function digest(user,id,code){
 return createHmac('sha256',process.env.JWT_SECRET)
 .update(JSON.stringify(['email',String(user._id),user.email,user.tokenVersion||0,id,code])).digest('hex')
}
const identity=user=>({_id:user._id,status:'active',email:user.email,
 ...(user.emailVerified?{signupEmailAt:null}:{emailVerified:{$ne:true}}),tokenVersion:user.tokenVersion||{$in:[0,null]}})
export async function sendCode(req,res){
 const user=req.user
 if(user.phoneVerifiedAt)return res.sendStatus(403)
 if(verificationStep(user)!=='email')return res.status(409).json({message:'Already verified. Reload your session.'})
 const now=Date.now(),id=randomUUID(),code=String(randomInt(1000000)).padStart(6,'0')
 const changed=await User.updateOne({...identity(user),$or:[{'otp.sent':{$exists:false}},{'otp.sent':{$lte:new Date(now-60000)}}]},
 {$set:{otp:{id,digest:digest(user,id,code),sent:new Date(now),until:new Date(now+600000),tries:0}}})
 if(!changed.modifiedCount){
  res.setHeader('Retry-After','60')
  return res.status(429).json({success:false,code:'OTP_RESEND_COOLDOWN',retryAfter:60,message:'Use the latest email or wait one minute before resending.'})
 }
 try{
  const language=req.body?.language||req.workspace.guidedLanguage
  const [subject,text]=language==='hi'
   ?['Growbhaya ईमेल की पुष्टि करें','आपका Growbhaya कोड है '+code+'। यह 10 मिनट तक मान्य है। इसे किसी को न बताएँ। अगर आपने कोड नहीं माँगा, तो इस ईमेल को अनदेखा करें।']
   :language==='hinglish'
   ?['Growbhaya email confirm karein','Aapka Growbhaya code hai '+code+'. Ye 10 minute tak valid hai. Kisi ko na batayein. Agar aapne code nahi manga toh is email ko ignore karein.']
   :['Verify your Growbhaya email','Your Growbhaya verification code is '+code+'. It expires in 10 minutes. Do not share it. If you did not request this, ignore this email.']
  await getTransporter().sendMail({from:process.env.MAIL_FROM,to:{address:user.email,name:''},subject,text})
 }catch{
  await User.updateOne({_id:user._id,'otp.id':id},{$unset:{otp:1}})
  return res.status(503).json({success:false,code:'OTP_DELIVERY_FAILED',message:'Email could not be sent. Please try again.'})
 }
 res.json({message:'Code sent. Check your inbox and spam folder.'})
}
export async function checkCode(req,res){
 const code=req.body?.code,user=req.user
 if(verificationStep(user)!=='email')return res.sendStatus(403)
 if(typeof code!=='string'||!/^\d{6}$/.test(code))return res.status(400).json({message:'Enter six digits.'})
 const challenge=await User.findOneAndUpdate({...identity(user),'otp.tries':{$lt:5},'otp.until':{$gt:new Date()}},{$inc:{'otp.tries':1}},{returnDocument:'after'}).select('+otp')
 if(challenge){
  const updated=await User.findOneAndUpdate({...identity(user),'otp.id':challenge.otp.id,'otp.until':{$gt:new Date()},'otp.digest':digest(user,challenge.otp.id,code)},
   {$set:{emailVerified:true,signupEmailAt:new Date(),
     ...(process.env.OTP_ENROLLMENT==='all'&&user.platformRole==='user'?{dualVerification:true}:{})},$unset:{otp:1},$inc:{tokenVersion:1}},{returnDocument:'after'})
  if(updated)return res.json({token:createToken(updated,req.workspaceId,{mfaVerified:req.mfaVerified,authTime:req.authTime??null}),message:'Email verified.'})
 }
 res.status(400).json({message:'Invalid or expired code. After five attempts, request another code.'})
}

