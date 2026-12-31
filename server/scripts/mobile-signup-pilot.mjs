// NODE_ENV=test node scripts/mobile-signup-pilot.mjs [--browser]
// Only a random database on the disposable loopback replica set and a fake outbox.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mock} from 'node:test'
import nodemailer from 'nodemailer'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import express from 'express'
import mongoose from 'mongoose'
import request from 'supertest'

assert.equal(process.env.NODE_ENV,'test')
Object.assign(process.env,{JWT_SECRET:randomBytes(48).toString('hex'),MOBILE_OTP_SECRET:randomBytes(48).toString('hex'),
  MOBILE_SIGNUP_PILOT:'true',SIMPLE_SETUP_WORKSPACES:'*',ADAPTIVE_ENTRY_WORKSPACES:'*',
  MANAGED_QUOTE_WORKSPACES:'*',MANAGED_LAUNCH_WORKSPACES:'*',GOOGLE_CLIENT_ID:'',
  STORE_LIVE_CHECKOUT:'false',RANKAI_BILLING_MODE:'test',SETUP_AI_PROVIDER:'',REGISTRATION_TEST_WORKSPACES:''})
const {default:api}=await import('../src/app.js')
const {MobileChallenge}=await import('../src/routes/mobileSignup.js')
const {mobilePilot}=await import('../src/config/mobileSignup.js')
const {default:Business}=await import('../src/models/Business.js')
const {default:User}=await import('../src/models/user.js')
const {Presence}=await import('../src/routes/presence.js')
const {default:Audit}=await import('../src/models/PlatformAudit.js')
const db='entry_'+randomBytes(12).toString('hex')
await mongoose.connect('mongodb://127.0.0.1:27017/'+db+'?replicaSet=rs0')
const inbox=new Map()
const client=request(api)
const mobile='/api/auth/mobile/'
const send=(phone,purpose='register')=>client.post(mobile+purpose+'/send').send({phone,language:'hi',consent:true})
const verify=(challenge,code,purpose='register')=>client.post(mobile+purpose+'/verify').send({challenge,code})
const phone='9000000001'
const outbox=async({destination,language,code})=>{
  assert.ok(['en','hi','hinglish'].includes(language))
  assert.match(destination,/^\+91900000000[0-9]$/)
  inbox.set(destination.slice(-10),code)
}
const age=challenge=>MobileChallenge.updateOne({challenge},{$set:{sent:new Date(Date.now()-65000)}})
let server
try{
  assert.equal(mobilePilot({...process.env,NODE_ENV:'production'}),false)
  await send(phone).expect(404)
  api.locals.sendPilotCode=outbox
  await send('bad').expect(400)
  await client.post(mobile+'register/send').send({phone,language:'en',consent:false}).expect(400)
  const first=await send(phone).expect(200)
  assert.deepEqual(Object.keys(first.body).sort(),['challenge','wait'])
  await send(phone).expect(429)
  const {challenge}=first.body
  const code=inbox.get(phone)
  const stored=await MobileChallenge.findOne({challenge}).lean()
  assert.equal(stored.phone,undefined)
  assert.equal(stored.code,undefined)
  assert.notEqual(stored.digest,code)
  await verify(challenge,code,'login').expect(400)
  assert.equal(await User.countDocuments(),0)
  const results=await Promise.all([verify(challenge,code),verify(challenge,code)])
  assert.deepEqual(results.map(r=>r.status).sort(),[200,400])
  const {token,created}=results.find(r=>r.status===200).body.data
  assert.equal(created,true)
  const bearer='Bearer '+token
  const me=(await client.get('/api/auth/me').set('Authorization',bearer).expect(200)).body.data
  assert.ok(me.user.mobileVerified&&!me.user.emailVerified&&!me.user.email)
  assert.equal(me.workspace.simpleSetup.adaptive,false)
  assert.equal(me.workspace.advancedAccess.status,'locked')
  await client.patch('/api/experience').set('Authorization',bearer).send({mode:'advanced'}).expect(403)
  await client.post('/api/account/verify').set('Authorization',bearer).send({}).expect(403)
  await client.post('/api/experience/entry/confirm').set('Authorization',bearer).send({}).expect(403)
  await age(challenge)
  const login=await send(phone,'login').expect(200)
  const again=await verify(login.body.challenge,inbox.get(phone),'login').expect(200)
  assert.equal(again.body.data.created,false)
  assert.equal(await User.countDocuments(),1)
  console.log('PASS consent, disabled transport, OTP cooldown, purpose, race, single session grant and returning owner')

  const denied=await send('9000000002').expect(200)
  const attempt=denied.body.challenge
  const right=inbox.get('9000000002')
  for(let i=0;i<5;i++)await verify(attempt,right==='000000'?'111111':'000000').expect(400)
  await verify(attempt,right).expect(400)
  await age(attempt)
  const replacement=await send('9000000002').expect(200)
  await verify(attempt,right).expect(400)
  await MobileChallenge.updateOne({challenge:replacement.body.challenge},{$set:{expires:new Date(0)}})
  await verify(replacement.body.challenge,inbox.get('9000000002')).expect(400)
  api.locals.sendPilotCode=async()=>{throw Error('Provider unavailable')}
  await send('9000000003').expect(503)
  api.locals.sendPilotCode=outbox
  assert.equal(await User.countDocuments(),1)
  const today=Math.floor(Date.now()/86400000)
  const budget=mongoose.model('MobileDaily')
  await budget.updateOne({_id:today+':total'},{$set:{count:50}})
  await send('9000000005').expect(429)
  assert.equal(inbox.has('9000000005'),false)
  await budget.updateOne({_id:today+':total'},{$set:{count:5}})
  console.log('PASS lockout, replacement, expiry and failed delivery')

  const confirm=details=>client.post('/api/experience/simple/confirm').set('Authorization',bearer).send(details)
  const details={approved:true,name:'Meera',offer:'Coffee',category:'Cafe',city:'Agra',language:'hi',siteChoices:['gallery','orders']}
  await confirm({...details,siteChoices:['admin']}).expect(400)
  const result=await confirm(details).expect(201)
  const id=result.body.businessId
  const shop=await Business.findById(id)
  assert.deepEqual([...shop.siteChoices],details.siteChoices)
  assert.equal((await confirm(details).expect(200)).body.businessId,id)
  const path='/api/presence/manage/'+id
  const get=()=>client.get(path).set('Authorization',bearer)
  assert.deepEqual((await get().expect(200)).body.verificationPending,['udyam','aadhaar','gst'])
  const profile={name:'Meera',location:'Agra',about:'Coffee',hours:'',whatsapp:'',theme:'Ocean',catalogue:['Coffee']}
  const save=body=>client.put(path).set('Authorization',bearer).send(body)
  await save({action:'draft',profile,revision:0}).expect(201)
  const quotePath=path+'/launch-quote'
  const quote=async body=>(await client.post(quotePath).set('Authorization',bearer).send(body).expect(200)).body.quote
  const options=(await client.get(quotePath).set('Authorization',bearer).expect(200)).body
  const deal=await quote({action:'quote',address:options.addresses[1],revision:1})
  assert.equal(deal.sandbox,true)
  const approval={id:deal.id,revision:1,approved:true}
  await quote({...approval,action:'approve'})
  const blocked=await client.post(quotePath).set('Authorization',bearer).send({...approval,action:'rehearse'}).expect(409)
  assert.equal(blocked.body.code,'MANAGED_VERIFICATION_REQUIRED')
  assert.equal(await mongoose.model('TestAddressLease').countDocuments(),0)
  const publish={action:'publish',ownerApproved:true,profile,revision:1}
  await save({...publish,verification:true}).expect(400)
  await save(publish).expect(409)
  const receipt={name:'Meera',workspace:String(shop.workspaceId),business:id,owner:me.user.id,
    expiresAt:Date.now()+60000,udyam:true,aadhaar:true,gst:true}
  for(const patch of [{owner:'other'},{workspace:'other'},{business:'other'},{expiresAt:0},{name:'Changed'},{udyam:false},{aadhaar:false},{gst:false}]){
    api.locals.pilotVerification=async()=>({...receipt,...patch})
    await save(publish).expect(409)
  }
  assert.ok(!(await Presence.findOne({businessId:id})).live)
  api.locals.pilotVerification=async()=>receipt
  await save({...publish,ownerApproved:false}).expect(400)
  await save({...publish,ownerApproved:undefined}).expect(409)
  await save(publish).expect(200)
  await save({action:'unpublish',revision:2}).expect(200)
  delete api.locals.pilotVerification
  const events=await Audit.find({actor:me.user.id}).lean()
  assert.ok(events.some(e=>e.action==='mobile_signup'))
  assert.ok(!JSON.stringify(events).includes(phone))
  console.log('PASS private draft, preferences, scoped evidence, three required checks, approval, removal and audit')
  if(process.argv.includes('--browser')){
    let emailCode
    Object.assign(process.env,{MAIL_PROVIDER:'smtp',SMTP_HOST:'fixture.invalid',SMTP_PORT:'2525',SMTP_USER:'fake',SMTP_PASS:'fake'})
    mock.method(nodemailer,'createTransport',()=>({sendMail:async message=>{
      assert.equal(message.to.address,'website@example.invalid')
      emailCode=message.text.match(/(?:code is|code hai|कोड है) (\d{6})/)[1]
    }}))
    const site=express()
    site.get('/fixture/email',(_req,res)=>res.json({code:emailCode}))
    const dist=resolve(process.env.ENTRY_DIST||fileURLToPath(new URL('../../client/dist/',import.meta.url)))
    site.get('/fixture/webotp',(_req,res)=>res.json({code:inbox.get('9000000006')}))
    site.get('/fixture/code',(_req,res)=>res.json({code:inbox.get('9000000004')}))
    site.use((req,res,next)=>req.path.startsWith('/api/')?api(req,res):next())
    site.use(express.static(dist))
    site.get('/*path',(_req,res)=>res.sendFile(dist+'/index.html'))
    server=site.listen(0,'127.0.0.1')
    await once(server,'listening')
    const script=fileURLToPath(new URL('../../client/scripts/mobile-signup-fixture.py',import.meta.url))
    const child=spawn('python3',['-B',script,'http://127.0.0.1:'+server.address().port],{stdio:'inherit'})
    assert.equal((await once(child,'exit'))[0],0)
  }
}finally{
  server?.close()
  assert.equal(mongoose.connection.name,db)
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
