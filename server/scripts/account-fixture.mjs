import {Lead} from '../src/routes/leads.js'
import {meteredDraft,shopBalance} from '../src/services/shopCredits.js'
import {createToken} from '../src/controllers/auth.controller.js'
// Synthetic accounts, local replica set, mock SMTP and no external provider calls.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mock} from 'node:test'
import {setTimeout as delay} from 'node:timers/promises'
import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import request from 'supertest'
import api from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
import PlatformAudit from '../src/models/PlatformAudit.js'
import SetupBudget from '../src/models/SetupBudget.js'
import {totp} from '../src/services/mfaCrypto.js'

assert.equal(process.env.NODE_ENV,'test')
const key=()=>randomBytes(32).toString('hex')
Object.assign(process.env,{
 JWT_SECRET:key(),MFA_ENCRYPTION_KEY:key(),MAIL_PROVIDER:'smtp',SMTP_HOST:'fixture.invalid',
 SMTP_PORT:'2525',SMTP_USER:'fixture',SMTP_PASS:'fixture',
 CLIENT_URL:'https://shop.example/,https://secondary.example',
})
const email='owner@example.invalid',password=key()
let message
mock.method(nodemailer,'createTransport',()=>({sendMail:async mail=>{
 assert.equal(mail.to.address,email)
 message=mail.text
}}))
const auth='/api/auth', account='/api/account'
const post=(url,body,token)=>{
 const call=request(api).post(url)
 if(token)call.set('Authorization','Bearer '+token)
 return call.send(body)
}
const get=(url,token)=>request(api).get(url).set('Authorization','Bearer '+token)
const patch=(token,body)=>request(api).patch('/api/experience').set('Authorization','Bearer '+token).send(body)
await mongoose.connect('mongodb://127.0.0.1:27017/account_'+key().slice(0,16)+'?replicaSet=rs0',{serverSelectionTimeoutMS:15000})
try{
 const registered=(await post(auth+'/register',{name:'Local Owner',workspaceName:'Grocery',email,password}).expect(201)).body.data
 assert.equal(registered.workspace.name,'Grocery')
 await get('/api/businesses',registered.token).expect(403)
 await post(account+'/verify',{},registered.token).expect(200)
 const code=message.match(/code is (\d{6})/)[1]
 const verified=(await post(account+'/otp',{code},registered.token).expect(200)).body.token
 await get(auth+'/me',registered.token).expect(401)
 const other=await Workspace.create({name:'Second workspace'})
 const change=()=>post(auth+'/switch-workspace',{workspaceId:other.id},verified)
 await change().expect(403)
 await User.updateOne({_id:registered.user.id},{$push:{memberships:{workspace:other._id,role:'client_viewer',status:'active'}}})
 await patch(verified,{mode:'advanced',language:'hi'}).expect(200)
 const switched=(await change().expect(200)).body.data.token
 assert.equal((await get('/api/experience',switched).expect(200)).body.data,null)
 await patch(switched,{mode:'simple',language:'hinglish'}).expect(200)
 await patch(switched,{workspaceId:registered.workspace.id}).expect(400)
 await post('/api/businesses',{name:'Shop',category:'Food',city:'Mathura'},switched).expect(403)
 const prefs=(await get('/api/experience',verified).expect(200)).body.data
 assert.equal(prefs.mode,'advanced')
 assert.equal(prefs.language,'hi')
 const confirm=(body,token=verified)=>post('/api/experience/simple/confirm',body,token)
 const input={name:'Test shop',city:'Mathura',offer:'Milk and bread',category:'Grocery',language:'hinglish',approved:true}
 const me=async()=> (await get(auth+'/me',verified).expect(200)).body.data.workspace
 process.env.SIMPLE_SETUP_WORKSPACES=''
 assert.equal((await me()).simpleSetup,undefined)
 await confirm(input).expect(404)
 process.env.SIMPLE_SETUP_WORKSPACES=registered.workspace.id
 assert.equal((await me()).simpleSetup.first,true)
 assert.equal((await me()).simpleSetup.orders,false)
 const briefPath='/api/experience/simple/brief'
 await post(briefPath,{text:'Demo',consent:false,provider:'claude'},verified).expect(400)
 await post(briefPath,{text:'Demo',consent:true,provider:'claude'},switched).expect(403)
 assert.equal((await me()).simpleSetup.credits.remaining,3)
 const creditReq={workspace:await Workspace.findById(registered.workspace.id),user:{_id:new mongoose.Types.ObjectId(registered.user.id)}}
 const use=(input,work=async()=>true)=>meteredDraft(creditReq,'brief','gemini',input,work)
 await assert.rejects(use('failed',async()=>{throw Error('timeout')}))
 assert.equal((await shopBalance(creditReq.workspace)).remaining,3)
 const duplicate=await Promise.all([use('same'),use('same')])
 assert.equal(duplicate.filter(Boolean).length,1)
 const calls=await Promise.all(Array.from({length:8},(_,i)=>use(i)))
 assert.equal(calls.filter(Boolean).length,2)
 assert.equal((await get('/api/experience/simple/credits',verified)).body.remaining,0)
 assert.equal((await shopBalance({...creditReq.workspace.toObject(),plan:'starter',billingMode:'manual',paidEndsAt:new Date(Date.now()+60000)})).remaining,7)
 console.log('PASS: failed provider releases credit, duplicates, concurrent cap and upgrade carryover')
 await confirm(input,switched).expect(403)
 await confirm({...input,workspaceId:other.id}).expect(400)
 await confirm({...input,approved:false}).expect(400)
 await confirm({...input,city:'281001'}).expect(400)
 assert.equal(await Business.countDocuments({}),0)
 const resultsSetup=await Promise.all([confirm(input),confirm(input)])
 assert.deepEqual(resultsSetup.map(r=>r.status).sort(),[200,201])
 const businessId=resultsSetup[0].body.businessId
 assert.equal(resultsSetup[1].body.businessId,businessId)
 assert.equal((await me()).simpleSetup.first,false)
 assert.equal((await me()).plan,'trial')
 assert.equal(await Business.countDocuments({}),1)
 assert.equal(await Business.countDocuments({workspaceId:other._id}),0)
 assert.equal((await Business.findById(businessId)).description,input.offer)
 assert.equal(await PlatformAudit.countDocuments({action:'confirm_first_shop'}),1)
 assert.equal((await get('/api/experience',verified)).body.data.language,'hinglish')
 assert.equal((await me()).advancedAccess.status,'locked')
 assert.equal((await get(auth+'/me',switched)).body.data.workspace.advancedAccess,undefined)
 await patch(verified,{businessType:'agency',mode:'advanced'}).expect(403)
 await patch(verified,{advancedAccess:'approved'}).expect(400)
 await get('/api/competitors/business/'+businessId,verified).expect(200)
 await get('/api/tools/geo-board/'+businessId,verified).expect(200)
 const taskPath='/api/presence/manage/'+businessId+'/today'
 const task=async()=> (await get(taskPath,verified).expect(200)).body
 assert.deepEqual(await task(),{task:'startSite'})
 await get(taskPath,switched).expect(403)
 await get('/api/presence/manage/'+new mongoose.Types.ObjectId()+'/today',verified).expect(404)
 await Lead.create({workspaceId:other._id,businessId,stage:'New'})
 assert.deepEqual(await task(),{task:'startSite'})
 const enquiry=await Lead.create({workspaceId:registered.workspace.id,businessId,stage:'New',name:'Private lead'})
 assert.deepEqual(await task(),{task:'newLead'})
 await Lead.updateOne({_id:enquiry.id},{$set:{stage:'Contacted'}})
 assert.deepEqual(await task(),{task:'startSite'})
 await Lead.create({workspaceId:other._id,businessId,source:'Website',stage:'Lost'})
 const summary=async()=> (await get(taskPath+'?summary=1',verified).expect(200)).body.summary
 assert.equal((await summary()).week.enquiries,0)
 await Lead.updateOne({_id:enquiry.id},{$set:{source:'Website'}})
 const report=await summary()
 assert.equal(report.week.enquiries,1)
 assert.equal(report.day.enquiries,1)
 assert.ok(!('netMinor' in report.day))
 assert.ok(!JSON.stringify(report).includes('Private lead'))
 console.log('PASS: owner next step ignores unrelated workspaces, hides lead details and tracks follow-up')
 const reach='/api/tools/simple-reach/'+businessId
 await get(reach,switched).expect(403)
 assert.equal((await get(reach,verified).expect(200)).body.data.website,'')
 await post('/api/seo/business/'+businessId+'/run',{},verified).expect(201)
 const platform='/api/platform/dashboard-access'
 const ask=revision=>post('/api/experience/advanced-request',{revision},verified)
 await get(platform,verified).expect(403)
 await post('/api/experience/advanced-request',{revision:0,workspaceId:other.id},verified).expect(400)
 await post('/api/experience/advanced-request',{revision:0},switched).expect(403)
 await ask(0).expect(200)
 await ask(0).expect(409)
 await patch(verified,{mode:'advanced'}).expect(403)
 const operator=await User.create({email:'operator@example.invalid',name:'Test operator',password:key(),emailVerified:true,
  platformRole:'super_admin',memberships:[{workspace:other._id,role:'owner',status:'active'}]})
 const adminToken=createToken(operator,other.id)
 const decide=(action,revision,actor=adminToken,workspace=registered.workspace.id)=>
   request(api).patch(platform+'/'+registered.user.id+'/'+workspace).set('Authorization','Bearer '+actor).send({action,revision})
 const pending=(await get(platform,adminToken).expect(200)).body.rows
 assert.equal(pending.length,1)
 assert.equal(pending[0].workspaceId,registered.workspace.id)
 await decide('approve',1,verified).expect(403)
 await decide('approve',1,adminToken,other.id).expect(403)
 await decide('decline',1).expect(200)
 await decide('approve',1).expect(409)
 await ask(2).expect(200)
 const approvals=await Promise.all([decide('approve',3),decide('approve',3)])
 assert.deepEqual(approvals.map(r=>r.status).sort(),[200,409])
 assert.equal((await me()).advancedAccess.status,'approved')
 assert.equal((await get(platform+'?status=approved',adminToken)).body.rows.length,1)
 await patch(verified,{mode:'advanced'}).expect(200)
 await confirm(input).expect(200)
 assert.equal((await get('/api/experience',verified)).body.data.mode,'advanced')
 await decide('revoke',4).expect(200)
 assert.equal((await get('/api/experience',verified)).body.data.mode,'simple')
 await patch(verified,{mode:'advanced'}).expect(403)
 assert.equal((await me()).plan,'trial')
 assert.equal(await PlatformAudit.countDocuments({action:'dashboard_approve'}),1)
 assert.equal(await PlatformAudit.countDocuments({action:'dashboard_revoke'}),1)
 console.log('PASS: same SEO, GEO and competitor APIs while locked, operator approval, stale decision, isolation and revoke')
 await confirm({...input,name:'Changed'}).expect(409)
 const manage='/api/presence/manage/'+businessId
 const shopWrite=(data,token=verified)=>request(api).put(manage).set('Authorization','Bearer '+token).send(data)
 const profile={name:'Sample shop',location:'Mathura',hours:'',about:'Synthetic sample',theme:'Plum',whatsapp:'',catalogue:['Mineral water']}
 const release={action:'publish',revision:1,profile,ownerApproved:true}
 await shopWrite({...release,revision:0}).expect(409)
 const shopDraft=(await shopWrite({action:'draft',revision:0,profile}).expect(201)).body
 assert.deepEqual(await task(),{task:'continueSite'})
 await shopWrite({action:'publish',revision:1,profile}).expect(409)
 await shopWrite({...release,profile:{...profile,name:'Changed after review'}}).expect(409)
 const staff=await User.create({email:'editor@example.invalid',name:'Test editor',password:key(),emailVerified:true,
  memberships:[{workspace:registered.workspace.id,role:'admin',status:'active'}]})
 await shopWrite(release,createToken(staff,registered.workspace.id)).expect(403)
 {
  const quotePath=manage+'/launch-quote'
  await get(quotePath,verified).expect(404)
  process.env.MANAGED_QUOTE_WORKSPACES=registered.workspace.id
  await get(quotePath,createToken(staff,registered.workspace.id)).expect(403)
  await get(quotePath,switched).expect(403)
  const choices=(await get(quotePath,verified).expect(200)).body
  assert.equal(choices.addresses.length,4)
  assert.equal(choices.quote,null)
  const ask={action:'quote',revision:1,address:choices.addresses[1]}
  await post(quotePath,{...ask,totalMinor:1},verified).expect(400)
  await post(quotePath,{...ask,address:'real-domain.com'},verified).expect(409)
  const issued=(await post(quotePath,ask,verified).expect(200)).body.quote
  assert.equal(issued.year.totalMinor,543508)
  assert.equal(issued.internal,undefined)
  assert.equal(issued.autoRenew,false)
  const approve={action:'approve',revision:1,id:issued.id,approved:true}
  await post(quotePath,{...approve,approved:false},verified).expect(400)
  const approvals=await Promise.all(Array.from({length:20},()=>post(quotePath,approve,verified)))
  assert.ok(approvals.every(row=>row.status===200&&row.body.quote?.state==='approved'))
  assert.equal(await PlatformAudit.countDocuments({action:'sandbox_launch_approve'}),1)
  await post(quotePath,{...ask,address:choices.addresses[2]},verified).expect(409)
  const simulate={...approve,action:'rehearse'}
  await post(quotePath,simulate,verified).expect(404)
  process.env.MANAGED_LAUNCH_WORKSPACES=registered.workspace.id
  await post(quotePath,{...simulate,amountMinor:1},verified).expect(400)
  await post(quotePath,simulate,switched).expect(403)
  const receipts=await Promise.all(Array.from({length:10},()=>post(quotePath,simulate,verified)))
  assert.ok(receipts.every(r=>r.status===200&&r.body.quote.rehearsal.receipt===issued.id))
  assert.equal(await PlatformAudit.countDocuments({action:'test_launch_reserved'}),1)
  assert.equal(await mongoose.model('TestAddressLease').countDocuments(),1)
  await get('/api/presence/public/'+shopDraft.slug,verified).expect(404)
  await post(quotePath,{...approve,action:'cancel'},verified).expect(200)
  await post(quotePath,simulate,verified).expect(409)
  assert.equal(await mongoose.model('TestAddressLease').countDocuments(),0)
  assert.equal(await PlatformAudit.countDocuments({action:'test_launch_reversed'}),1)
  assert.equal((await mongoose.model('TestLaunchReceipt').findById(issued.id)).state,'reversed')
  console.log('PASS: private launch rehearsal, scoped receipt, replay, reversal and address release')
  await post(quotePath,approve,verified).expect(409)
  const fresh=(await post(quotePath,ask,verified).expect(200)).body.quote
  assert.notEqual(fresh.id,issued.id)
  await mongoose.model('Presence').updateOne({slug:shopDraft.slug},{$set:{'launchQuote.expiresAt':new Date(0)}})
  await post(quotePath,{...approve,id:fresh.id},verified).expect(409)
  const nextQuote=(await post(quotePath,ask,verified).expect(200)).body.quote
  await get('/api/presence/public/'+shopDraft.slug,verified).expect(404)
  console.log('PASS: mock pricing, scope, 20 approvals, cancellation and expiry without publication')
  const simultaneous=await Promise.all([shopWrite(release),shopWrite(release)])
  assert.deepEqual(simultaneous.map(r=>r.status).sort(),[200,409])
  await post(quotePath,{...approve,id:nextQuote.id},verified).expect(409)
  assert.equal((await get(quotePath,verified)).body.quote,null)
 }
 assert.deepEqual(await task(),{task:'checkReach'})
 assert.equal(await PlatformAudit.countDocuments({action:'local_website_publish','after.approvedRevision':1}),1)
 await shopWrite({action:'unpublish',revision:2}).expect(200)
 await shopWrite(release).expect(409)
 await get('/api/presence/public/'+shopDraft.slug,verified).expect(404)
 console.log('PASS: exact saved draft, owner review, admin and revision denial, concurrent publish and rollback')
 process.env.SIMPLE_SETUP_WORKSPACES=''
 await get(taskPath,verified).expect(404)
 await confirm(input).expect(404)
 assert.equal(await Business.countDocuments({}),1)
 console.log('PASS: owner-only private creation, one concurrent grant, replay after mode switch and rollback')
 {
 const adaptive='/api/experience/entry'
 const profile={intent:'web',website:'bakery.example.com',name:'Test bakery',category:'Bakery',city:'Agra',country:'India',language:'hi',approved:true}
 const entry=body=>post(adaptive+'/confirm',body,verified)
 process.env.SIMPLE_SETUP_WORKSPACES=registered.workspace.id
 process.env.ADAPTIVE_ENTRY_WORKSPACES=''
 await entry(profile).expect(404)
 process.env.ADAPTIVE_ENTRY_WORKSPACES=registered.workspace.id
 await entry(profile).expect(403)
 await post(adaptive+'/preview',{website:profile.website,consent:false},verified).expect(403)
 await post(adaptive+'/preview',{website:'localhost',consent:true},verified).expect(403)
 await post(adaptive+'/confirm',profile,switched).expect(403)
 const entryWorkspace=await Workspace.create({name:'First brand'})
 await User.updateOne({_id:registered.user.id},{$push:{memberships:{workspace:entryWorkspace._id,role:'owner',status:'active'}}})
 const brand=(await post(auth+'/switch-workspace',{workspaceId:entryWorkspace.id},verified).expect(200)).body.data.token
 process.env.SIMPLE_SETUP_WORKSPACES=process.env.ADAPTIVE_ENTRY_WORKSPACES=[registered.workspace.id,entryWorkspace.id].join(',')
 const startProfile=body=>post(adaptive+'/confirm',body,brand)
 await startProfile({...profile,workspaceId:registered.workspace.id}).expect(400)
 await startProfile({...profile,approved:false}).expect(400)
 await post(adaptive+'/preview',{website:profile.website,consent:false},brand).expect(400)
 await post(adaptive+'/preview',{website:'localhost',consent:true},brand).expect(400)
 const attempts=await Promise.all(Array.from({length:20},()=>SetupBudget.reserve(entryWorkspace.id,'homepage')))
 assert.equal(attempts.filter(Boolean).length,5)
 await post(adaptive+'/preview',{website:profile.website,consent:true},brand).expect(429)
 const started=await Promise.all([startProfile(profile),startProfile(profile)])
 assert.deepEqual(started.map(r=>r.status).sort(),[200,201])
 assert.equal(started[0].body.businessId,started[1].body.businessId)
 const savedBrand=await Business.findById(started[0].body.businessId)
 assert.equal(String(savedBrand.workspaceId),entryWorkspace.id)
 assert.equal(savedBrand.website,'https://bakery.example.com/')
 assert.equal(savedBrand.localOffer,undefined)
 assert.equal((await Workspace.findById(entryWorkspace.id)).plan,'trial')
 assert.equal((await get('/api/experience',brand)).body.data.businessType,'medium')
 assert.equal(await PlatformAudit.countDocuments({workspace:entryWorkspace._id,action:'confirm_first_web'}),1)
 await startProfile({...profile,intent:'team'}).expect(409)
 await post(adaptive+'/preview',{website:profile.website,consent:true},brand).expect(409)
 await patch(brand,{language:'hinglish'}).expect(200)
 await startProfile(profile).expect(200)
 assert.equal((await get('/api/experience',brand)).body.data.language,'hinglish')
 console.log('PASS: budget, role, private website setup, concurrent retry, plan and workspace isolation')
 process.env.SIMPLE_SETUP_WORKSPACES=process.env.ADAPTIVE_ENTRY_WORKSPACES=''
 }
 await User.updateOne({_id:registered.user.id,'memberships.workspace':other._id},{$set:{'memberships.$.status':'suspended'}})
 await get('/api/experience',switched).expect(401)
 console.log('PASS: registration, email verification, token rotation, workspace switch, locale isolation and revocation')

 message=null
 await post(account+'/forgot',{email}).expect(200)
 for(let i=0;i<100&&!message;i++)await delay(50)
 const link=new URL(message.split('\n')[1])
 assert.equal(link.origin,'https://shop.example')
 assert.equal(link.pathname,'/account/reset')
 const reset={kind:'reset',token:link.hash.slice(1),password:key()}
 await post(account+'/confirm',reset).expect(200)
 await post(account+'/confirm',reset).expect(400)
 await get(auth+'/me',verified).expect(401)
 const login=async()=> (await post(auth+'/login',{email,password:reset.password}).expect(200)).body.data
 const session=await login()
 const setup=(await post(auth+'/mfa/setup',{},session.token).expect(200)).body
 const confirmation={id:setup.id,code:totp(setup.secret,Math.floor(Date.now()/30000))}
 const codes=(await post(auth+'/mfa/confirm',confirmation,session.token).expect(200)).body.codes
 await get(auth+'/me',session.token).expect(401)
 const challenge=await login()
 assert.ok(challenge.mfaRequired&&!challenge.token)
 const proof={challenge:challenge.challenge,code:codes[0]}
 const token=(await post(auth+'/mfa/verify',proof).expect(200)).body.data.token
 await post(auth+'/mfa/verify',proof).expect(400)
 await get(auth+'/me',token).expect(200)
 const settings=(await get('/api/site',token).expect(200)).body
 const publish=()=>request(api).put('/api/platform/site').set('Authorization','Bearer '+token)
   .send({revision:settings.revision,content:{...settings.content,pauseSignup:true}})
 await publish().expect(403)
 await get('/api/platform/metrics',token).expect(403)
 await User.updateOne({_id:registered.user.id},{$set:{platformRole:'super_admin'}})
 assert.equal((await get('/api/platform/metrics',token).expect(200)).body.operations.apex,true)
 await publish().expect(200)
 await publish().expect(409)
 assert.equal((await get('/api/site',token).expect(200)).body.content.pauseSignup,true)
 const history=await PlatformAudit.find({action:'publish_site'}).lean()
 assert.equal(history.length,1)
 assert.equal(history[0].before.pauseSignup,false)
 assert.equal(history[0].after.pauseSignup,true)
 await User.updateOne({_id:registered.user.id},{$set:{platformRole:'user'}})
 await publish().expect(403)
 console.log('PASS: platform role required, one audited settings change, stale update and revoked role rejected')
 await post(auth+'/logout-all',{},token).expect(200)
 await get(auth+'/me',token).expect(401)
 console.log('PASS: single-use recovery, MFA enrollment, second factor, replay rejection and logout')

 const first=registered.workspace.id
 const results=await Promise.all(Array.from({length:20},()=>SetupBudget.reserve(first,'suggestions')))
 assert.equal(results.filter(Boolean).length,8)
 assert.equal(await SetupBudget.reserve(other.id,'suggestions'),true)
 assert.equal(await SetupBudget.reserve(first,'places'),true)
 assert.equal(await SetupBudget.reserve(first,'unknown'),false)
 const row=await SetupBudget.findById('suggestions:'+first)
 assert.equal(row.attempts.length,8)
 await SetupBudget.updateOne({_id:row.id},{$set:{attempts:[new Date(Date.now()-3600001),...row.attempts.slice(1)]}})
 assert.equal(await SetupBudget.reserve(first,'suggestions'),true)
 assert.equal(await SetupBudget.reserve(first,'suggestions'),false)
 console.log('PASS: 20 simultaneous reservations admit exactly 8, scoped by workspace and tool, rolling expiry')
}finally{
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
