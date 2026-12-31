// New random loopback database and memory-only providers. No live destinations.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mock} from 'node:test'
import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import request from 'supertest'

assert.equal(process.env.NODE_ENV,'test')
const random=()=>randomBytes(32).toString('hex')
Object.assign(process.env,{JWT_SECRET:random(),MOBILE_OTP_SECRET:random(),LOGIN_EMAIL_OTP:'true',
  OTP_ENROLLMENT:'new',LOGIN_MOBILE_ENABLED:'true',SMS_LIVE_APPROVED:'false',
  MAIL_PROVIDER:'smtp',SMTP_HOST:'fixture.invalid',SMTP_PORT:'2525',SMTP_USER:'fake',SMTP_PASS:'fake'})
const {default:api}=await import('../src/app.js')
const {default:User}=await import('../src/models/user.js')
const {default:Workspace}=await import('../src/models/workspace.js')
const {LoginMobile,mobileKey}=await import('../src/services/loginIdentity.js')
const {linkPhone}=await import('../src/services/registrationChecks.js')
const {LoginCode}=await import('../src/routes/loginCode.js')
const db='login_'+random().slice(0,20)
await mongoose.connect('mongodb://127.0.0.1:27017/'+db+'?replicaSet=rs0')
const post=(path,body)=>request(api).post('/api/auth/login'+path).send(body)
const phone='9000000015',email='sample@example.invalid',password=random()
let messages=0,code
try{
  mock.method(nodemailer,'createTransport',()=>({sendMail:async data=>{
    assert.equal(data.to.address,email)
    code=data.text.match(/\d{6}/u)[0]
    messages++
  }}))
  api.locals.sendDualCode=async data=>{
    assert.equal(data.destination,'+91'+phone)
    code=data.code
    messages++
  }
  const workspace=await Workspace.create({name:'Demo'})
  const user=await User.create({name:'Test owner',email,password,emailVerified:true,
    signupEmailAt:new Date(),signupMobileAt:new Date(),dualVerification:true,
    memberships:[{workspace:workspace._id,status:'active',role:'owner'}]})
  const ref=mobileKey(phone)
  await mongoose.connection.transaction(session=>linkPhone(ref,user,session))
  await assert.rejects(mongoose.connection.transaction(session=>linkPhone(ref,{_id:new mongoose.Types.ObjectId()},session)),
    e=>e.code==='PHONE_IN_USE')
  assert.equal((await LoginMobile.findById(ref)).user.toString(),user.id)
  const send=async identifier=>(await post('/code/send',{identifier,language:'en',consent:true}).expect(200)).body
  const issue=async identifier=>{
    await LoginCode.updateMany({},{$set:{sent:new Date(0)}})
    const {challenge}=await send(identifier)
    for(let n=0;n<50&&!await LoginCode.exists({challenge,delivered:true});n++)await new Promise(resolve=>setTimeout(resolve,20))
    assert.ok(await LoginCode.exists({challenge,delivered:true}))
    return {challenge,code}
  }
  await post('/code/send',{identifier:email,language:'en',consent:false}).expect(400)
  assert.deepEqual(Object.keys(await send('unknown@example.invalid')).sort(),['challenge','wait'])
  assert.equal(messages,0)
  await post('',{phone,password}).expect(200)
  await post('',{email,password}).expect(200)
  await post('',{phone:'9000000099',password}).expect(401)
  await post('',{email,phone,password}).expect(400)
  const first=await issue(email)
  await send(email)
  assert.equal(messages,1)
  await post('/code/verify',{...first,workspaceId:String(workspace._id)}).expect(400)
  const race=await Promise.all([0,1].map(()=>post('/code/verify',first)))
  assert.deepEqual(race.map(r=>r.status).sort(),[200,400])
  await post('/code/verify',first).expect(400)
  const expired=await issue(phone)
  await LoginCode.updateOne({challenge:expired.challenge},{$set:{expires:new Date(0)}})
  await post('/code/verify',expired).expect(400)
  const wrong=await issue(phone)
  for(let n=0;n<5;n++)await post('/code/verify',{...wrong,code:wrong.code==='000001'?'000002':'000001'}).expect(400)
  await post('/code/verify',wrong).expect(400)
  const changed=await issue(email)
  await User.updateOne({_id:user._id},{$inc:{tokenVersion:1}})
  await post('/code/verify',changed).expect(400)
  const lostAccess=await issue(email)
  await User.updateOne({_id:user._id},{$set:{'memberships.0.status':'suspended'}})
  await post('/code/verify',lostAccess).expect(400)
  await User.updateOne({_id:user._id},{$set:{'memberships.0.status':'active',mfaEnabled:true}})
  const mfa=await issue(phone)
  const result=(await post('/code/verify',mfa).expect(200)).body.data
  assert.equal(result.mfaRequired,true)
  assert.ok(!result.token)
  assert.ok((await post('',{phone,password}).expect(200)).body.data.mfaRequired)
  const before=messages
  await User.updateOne({_id:user._id},{$set:{platformRole:'super_admin'}})
  await LoginCode.updateMany({},{$set:{sent:new Date(0)}})
  await send(email)
  await send(phone)
  assert.equal(messages,before)
  process.env.LOGIN_MOBILE_ENABLED='false'
  await post('/code/send',{identifier:phone,language:'en',consent:true}).expect(503)
  await post('',{phone,password}).expect(401)
  assert.equal(await mongoose.model('PlatformAudit').countDocuments({actor:user._id,action:'login_code_verified'}),2)
  console.log('PASS single-field sign-in, consent, linking, cooldown, races, expiry, retries, session changes, workspace, MFA, platform and rollback')
}finally{
  assert.equal(mongoose.connection.name,db)
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
