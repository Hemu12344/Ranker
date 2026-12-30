import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
import BillingOrder from '../src/models/BillingOrder.js'
import { createHmac } from 'node:crypto'
process.env.JWT_SECRET='test-only-secret-for-unit-tests-at-least-32'
process.env.RANKAI_BILLING_MODE='test'
const userId='507f1f77bcf86cd799439011',workspaceId='507f1f77bcf86cd799439012',otherId='507f1f77bcf86cd799439013'
const token=(id=workspaceId)=>jwt.sign({userId,workspaceId:id,tokenVersion:0},process.env.JWT_SECRET,{expiresIn:'15m'})
const auth=()=>({Authorization:'Bearer '+token()})
function mockSession(t,role='owner',plan='trial',expired=false){
 const expires=new Date(Date.now()+(expired?-1:1)*86400000)
 const workspace={_id:workspaceId,status:'active',name:'Test',plan,trialEndsAt:expires,paidEndsAt:expires,billingMode:'test'}
 const user={_id:userId,emailVerified:true,email:'test@example.test',status:'active',platformRole:'user',memberships:[{workspace:workspaceId,role,status:'active'}],tokenVersion:0}
 t.mock.method(User,'findOne',async()=>user)
 t.mock.method(Workspace,'findOne',async()=>workspace)
 return workspace
}
test('API boots and liveness route answers without a database',async()=>{
 const r=await request(app).get('/api/health/live');assert.equal(r.status,200);assert.equal(r.body.success,true)
 const ready=await request(app).get('/api/health');assert.equal(ready.status,503);assert.equal(ready.body.success,false)
})
test('invitation validation is public and invalid token fails without DB lookup',async()=>{
 const r=await request(app).post('/api/workspaces/invitations/validate').send({token:'invalid'});assert.equal(r.status,404)
})
test('protected endpoints deny unauthenticated users',async()=>{
 for(const endpoint of ['/api/tools/portfolio','/api/businesses','/api/subscriptions/current','/api/workspaces/members']){
  const r=await request(app).get(endpoint);assert.equal(r.status,401,endpoint)
 }
})
test('wrong email or malformed registration is rejected before persistence',async()=>{
 const r=await request(app).post('/api/auth/register').send({name:'Test',email:'bad email@example.com',password:'Password123'});assert.equal(r.status,400)
})
test('active trial cannot use paid tools and expired trial cannot start a scan',async t=>{
 mockSession(t,'owner','trial',true)
 const r=await request(app).get('/api/tools/portfolio').set(auth());assert.equal(r.status,402)
 const scan=await request(app).post('/api/scans').set(auth()).send({businessId:otherId});assert.equal(scan.status,402)
})
test('client viewer cannot access raw scans, tools, billing or member writes',async t=>{
 mockSession(t,'client_viewer','agency')
 for(const path of ['/api/scans/business/'+otherId,'/api/tools/portfolio','/api/subscriptions/current','/api/workspaces/members']){
  assert.equal((await request(app).get(path).set(auth())).status,403,path)
 }
 assert.equal((await request(app).patch('/api/businesses/'+otherId).set(auth()).send({name:'No'})).status,403)
})
test('starter access cannot use Growth comparison',async t=>{
 mockSession(t,'owner','starter')
 const r=await request(app).get('/api/tools/compare/'+otherId).set(auth());assert.equal(r.status,402)
})
test('paid tools use authenticated workspace scoped business lookup',async t=>{
 mockSession(t,'owner','starter')
 t.mock.method(Business,'findOne',filter=>{
  assert.equal(String(filter.workspaceId),workspaceId)
  assert.equal(String(filter._id),otherId)
  return {lean:async()=>null}
 })
 const r=await request(app).get('/api/tools/gaps/'+otherId).set(auth());assert.equal(r.status,404)
})
test('non-owner cannot create a checkout',async t=>{
 mockSession(t,'admin','trial')
 const r=await request(app).post('/api/subscriptions/orders').set(auth()).send({plan:'starter'});assert.equal(r.status,403)
})
test('invalid payment signature rejected without gateway call',async t=>{
 mockSession(t,'owner','trial')
 t.mock.method(BillingOrder,'findOne',async filter=>{
  assert.equal(String(filter.workspaceId),workspaceId)
  return {providerOrderId:'order_test'}
 })
 const r=await request(app).post('/api/subscriptions/verify').set(auth()).send({razorpay_order_id:'order_test',razorpay_payment_id:'pay_test',razorpay_signature:'0'.repeat(64)});assert.equal(r.status,400)
})
test('unsigned payment webhook is rejected',async()=>{
 const r=await request(app).post('/api/subscriptions/webhook').set('Content-Type','application/json').send({event:'payment.captured'});assert.equal(r.status,400)
})
test('workspace switch refuses a nonmember workspace',async t=>{
 mockSession(t,'owner','trial')
 const r=await request(app).post('/api/auth/switch-workspace').set(auth()).send({workspaceId:otherId});assert.equal(r.status,403)
})

import Report from '../src/models/report.js'
test('ordinary users cannot access platform admin',async t=>{
 mockSession(t,'owner','growth');const r=await request(app).get('/api/platform/workspaces').set(auth());assert.equal(r.status,403)
})
test('report CSV has actual line breaks and formula injection protection; PDF is generated',async t=>{
 mockSession(t,'client_viewer','trial')
 const report={title:'=untrusted',snapshot:{business:{name:'Example',category:'Services',city:'Mathura'},period:{days:30},generatedAt:new Date(),scans:{total:1,completed:1,failed:0},overview:{totalResponses:1,mentions:0,mentionRate:0,recommendations:0,recommendationRate:null,averagePosition:null},providers:{},competitors:[],recommendations:{items:[]},limitations:['Test limitation']}}
 t.mock.method(Report,'findOne',filter=>{assert.equal(String(filter.workspaceId),workspaceId);return {lean:async()=>report}})
 const csv=await request(app).get('/api/reports/'+otherId+'/download?format=csv').set(auth());assert.equal(csv.status,200);assert.match(csv.text,/\r\n/);assert.match(csv.text,/'=untrusted/)
 const pdf=await request(app).get('/api/reports/'+otherId+'/download?format=pdf').set(auth()).buffer(true).parse((res,cb)=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>cb(null,Buffer.concat(chunks)))})
 assert.equal(pdf.status,200);assert.equal(pdf.body.subarray(0,5).toString(),'%PDF-')
})

import mongoose from 'mongoose'
import {settings} from '../src/routes/control.js'
import Base from '../src/services/ai/providers/base.provider.js'
test('Workspace owners cannot read operator metrics, accounts or payments or publish pages',async t=>{
 mockSession(t)
 for(const path of ['customers','metrics','payments']){
  assert.equal((await request(app).get('/api/platform/'+path).set(auth())).status,403)
 }
 assert.equal((await request(app).put('/api/platform/site').set(auth()).send({})).status,403)
})
test('Public site returns defaults without credentials and validates page keys',async t=>{
 t.mock.method(mongoose.model('SiteConfig'),'findById',()=>({lean:async()=>null}))
 const {body,status}=await request(app).get('/api/site')
 assert.equal(status,200);assert.equal(body.plans.starter.amount,19900);assert.equal(body.plans.growth.amount,29900);assert.equal(body.plans.agency.amount,59900)
 assert.equal(settings.safeParse(body.content).success,true)
 assert.equal(settings.safeParse({...body.content,pages:{secret:{}}}).success,false)
 assert.equal(settings.safeParse({...body.content,headline:'x'.repeat(110)}).success,false)
 assert.equal(JSON.stringify(body).includes(process.env.JWT_SECRET),false)
})
test('Depleted credits stop provider retries',()=>{
 class Tool extends Base {}
 const p=new Tool('openai'),e={status:429,code:'credit_balance_exhausted'}
 assert.equal(p.isRetryable(e),false)
 assert.equal(p.getErrorDetails(e).category,'quota_exhausted')
 assert.equal(p.isRetryable({status:429}),true)
})
test('Client viewers cannot access raw overview aggregate',async t=>{
 mockSession(t,'client_viewer')
 assert.equal((await request(app).get('/api/insights').set(auth())).status,403)
})
test('Account links reject missing auth, malformed token, invalid password and email before persistence',async()=>{
 assert.equal((await request(app).post('/api/account/verify')).status,401)
 for(const body of [{kind:'reset',token:'a'.repeat(64),password:'short'},{kind:'verify',token:'x'},{kind:'other',token:'a'.repeat(64)}]){
 assert.equal((await request(app).post('/api/account/confirm').send(body)).status,400)
 }
 assert.equal((await request(app).post('/api/account/forgot').send({email:{}})).status,400)
})
test('Only platform administrators may revoke accounts, including case insensitive routes',async t=>{
 mockSession(t,'owner')
 for(const prefix of ['customers','CUSTOMERS']){
 assert.equal((await request(app).patch('/api/platform/'+prefix+'/'+otherId).set(auth()).send({action:'suspend',reason:'Test change'})).status,403)
 }
})
test('Operator sees aggregate counters and live filtered receipts',async t=>{
 mockSession(t)
 User.findOne.mock.mockImplementation(async()=>({_id:userId,emailVerified:true,status:'active',platformRole:'super_admin',memberships:[{workspace:workspaceId,role:'owner',status:'active'}],tokenVersion:0}))
 t.mock.method(User,'countDocuments',async()=>7)
 t.mock.method(Workspace,'countDocuments',async()=>4)
 t.mock.method(User,'aggregate',async()=>[])
 t.mock.method(mongoose.model('Scan'),'aggregate',async()=>[])
 t.mock.method(mongoose.model('PlatformAudit'),'find',()=>({select(){return this},populate(){return this},sort(){return this},limit(){return this},lean:async()=>[]}))
 t.mock.method(BillingOrder,'aggregate',async pipe=>{
 assert.equal(pipe[0].$match.mode,'live')
 assert.equal(pipe[0].$match.status,'paid')
 return [{total:99900,count:1}]
 })
 const r=await request(app).get('/api/platform/metrics').set(auth())
 assert.equal(r.status,200);assert.equal(r.body.users,7);assert.equal(r.body.paid,99900)
})

import nodemailer from 'nodemailer'
import {digest} from '../src/routes/otp.js'
import {assess,host} from '../src/routes/search.js'
test('unverified users can read session but cannot access business data, old sessions rejected',async t=>{
 mockSession(t)
 const user=await User.findOne()
 user.emailVerified=false
 assert.equal((await request(app).get('/api/auth/me').set(auth())).status,200)
 assert.equal((await request(app).get('/api/businesses').set(auth())).status,403)
 user.tokenVersion=1
 assert.equal((await request(app).get('/api/auth/me').set(auth())).status,401)
})
test('email OTP delivery, cooldown, wrong code, success, revoked session',async t=>{
 mockSession(t)
 const user=await User.findOne()
 user.emailVerified=false
 Object.assign(process.env,{SMTP_HOST:'test.invalid',SMTP_USER:'mock',SMTP_PORT:'465',SMTP_PASS:'mock'})
 let code,otp
 t.mock.method(nodemailer,'createTransport',()=>({sendMail:async m=>{code=m.text.match(/\d{6}/)[0]}}))
 t.mock.method(User,'updateOne',async(q,u)=>{
  if(otp)return {modifiedCount:0}
  otp=u.$set.otp;return {modifiedCount:1}
 })
 t.mock.method(User,'findOneAndUpdate',(q,u)=>{
  if(u.$inc['otp.tries'])return {select:async()=>++otp.tries<=q['otp.tries'].$lt?{otp}:null}
  if(q['otp.digest']!==otp.digest)return null
  user.emailVerified=true;user.tokenVersion++;return user
 })
 const send=()=>request(app).post('/api/account/verify').set(auth())
 const check=code=>request(app).post('/api/account/otp').set(auth()).send({code})
 assert.equal((await send()).status,200)
 assert.equal(digest(user,otp.id,code),otp.digest)
 assert.equal((await send()).status,429)
 assert.equal((await check(code==='000000'?'111111':'000000')).status,400)
 const r=await check(code)
 assert.equal(r.status,200)
 assert.equal(jwt.verify(r.body.token,process.env.JWT_SECRET).tokenVersion,1)
 assert.equal((await check(code)).status,401)
})
test('manual search enforces workspace and distinguishes sibling domains',async t=>{
 mockSession(t)
 t.mock.method(Business,'findOne',async q=>{assert.equal(String(q.workspaceId),workspaceId);return {website:'www.example.com'}})
 t.mock.method(mongoose.model('SearchSnapshot'),'create',async row=>row)
 const r=await request(app).post('/api/search/'+otherId).set(auth()).send({engine:'google',query:'sweet shops Mathura',urls:['https://example.com.fake.org','https://example.com/shop']})
 assert.equal(r.status,201);assert.equal(r.body.position,2);assert.equal(r.body.source,'manual')
 assert.equal(host('javascript:alert(1)'),null)
 assert.equal(assess('example.com',[{position:1,link:'https://different.org'}]).position,null)
 assert.throws(()=>assess('example.com',[]))
})
test('Google and Bing live adapters enforce quota and do not accept client positions',async t=>{
 mockSession(t)
 process.env.SERPAPI_KEY='fake'
 t.mock.method(Business,'findOne',async()=>({website:'https://example.com'}))
 t.mock.method(mongoose.model('SearchSnapshot'),'create',async row=>row)
 let count=0
 t.mock.method(mongoose.model('SearchBudget'),'findOneAndUpdate',async q=>{
  assert.equal(q.used.$lt,3)
  if(++count>2)throw Object.assign(Error(),{code:11000})
 })
 t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>({organic_results:[{position:1,link:'https://example.com/'+new URL(url).searchParams.get('engine')}]})}))
 const run=body=>request(app).post('/api/search/'+otherId).set(auth()).send({query:'test',...body})
 for(const engine of ['google','bing'])assert.equal((await run({engine})).body.link,'https://example.com/'+engine)
 assert.equal((await run({engine:'bing',position:1})).status,400)
 assert.equal((await run({engine:'bing'})).status,429)
})
test('captured checkout replay grants just one prepaid period',async t=>{
 const ws=mockSession(t)
 Object.assign(process.env,{RAZORPAY_KEY_ID:'rzp_test_x',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'wh'})
 const order={workspaceId,amount:99900,plan:'starter',status:'open',currency:'INR',mode:'test',providerOrderId:'order_demo',save:async()=>{}}
 let writes=0;ws.save=async()=>writes++
 t.mock.method(BillingOrder,'findOne',q=>q.workspaceId?order:{session:async()=>order})
 t.mock.method(Workspace,'findById',()=>({session:async()=>ws}))
 t.mock.method(mongoose.connection,'transaction',fn=>fn({}))
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({id:'pay_demo',order_id:'order_demo',status:'captured',amount:99900,currency:'INR'})}))
 const body={razorpay_order_id:'order_demo',razorpay_payment_id:'pay_demo',razorpay_signature:createHmac('sha256','secret').update('order_demo|pay_demo').digest('hex')}
 for(let i=0;i<2;i++)assert.equal((await request(app).post('/api/subscriptions/verify').set(auth()).send(body)).status,200)
 assert.equal(writes,1);assert.equal(ws.plan,'starter')
})
import Scan from '../src/models/Scan.js'
import Competitor from '../src/models/competitor.js'

test(
  'stored answers respect confirmed aliases and ignore failed results',
  async t => {
    mockSession(t)

    const business = {
  _id: otherId,
  workspaceId,
  name: 'Brijwasi Sweets',
  aliases: [],
}

    t.mock.method(Business, 'findOne', () => ({
      lean: async () => business,
    }))

    t.mock.method(Competitor, 'find', query => {
      assert.equal(
        String(query.workspaceId),
        workspaceId
      )

      assert.equal(
        String(query.businessId),
        otherId
      )

      assert.equal(query.status, 'approved')

      return {
        select: () => ({
          lean: async () => [],
        }),
        lean: async () => [],
      }
    })

    t.mock.method(Scan, 'findOne', query => {
      assert.equal(
        String(query.workspaceId),
        workspaceId
      )

      return {
        lean: async () => ({
          businessId: otherId,
          results: [
            {
              status: 'failed',
            },
            {
              status: 'completed',
              provider: 'gemini',
              rawResponse:
                '* **Brijwasi Mithai Wala:** Mathura peda.',
            },
          ],
        }),
      }
    })

    const run = () =>
      request(app)
        .get('/api/scans/' + otherId + '/review')
        .set(auth())

    const first = await run()

    assert.equal(
      first.status,
      200,
      JSON.stringify(first.body)
    )

    assert.ok(Array.isArray(first.body.rows))
    assert.equal(first.body.rows.length, 1)

    assert.equal(
      first.body.rows[0].current,
      'not_mentioned'
    )

    business.aliases.push('Brijwasi Mithai Wala')

    const second = await run()

    assert.equal(
      second.status,
      200,
      JSON.stringify(second.body)
    )

    assert.equal(second.body.rows.length, 1)

    assert.equal(
      second.body.rows[0].current,
      'mentioned'
    )
  }
)

test('logout-all revokes only the authenticated user and makes its old JWT unusable',async t=>{
 mockSession(t)
 const user=await User.findOne()
 t.mock.method(User,'updateOne',async(filter,update)=>{
  assert.equal(String(filter._id),userId)
  assert.deepEqual(update,{$inc:{tokenVersion:1}})
  user.tokenVersion++
  return {matchedCount:1}
 })
 assert.equal((await request(app).post('/api/auth/logout-all')).status,401)
 assert.equal((await request(app).post('/api/auth/logout-all').set(auth()).send({userId:otherId})).status,200)
 assert.equal((await request(app).get('/api/auth/me').set(auth())).status,401)
})


import {createToken} from '../src/controllers/auth.controller.js'
import {validPhoto} from '../src/controllers/profilePhoto.js'
test('MFA enabled account rejects a primary-only session and preserves proof when switching',async t=>{
 mockSession(t)
 const user=await User.findOne()
 user.mfaEnabled=true
 assert.throws(()=>createToken(user,workspaceId),/Second factor/)
 assert.equal((await request(app).get('/api/auth/me').set(auth())).status,401)
 const authTime=Math.floor(Date.now()/1000)-150
 const verified={Authorization:'Bearer '+createToken(user,workspaceId,{mfaVerified:true,authTime})}
 assert.equal((await request(app).get('/api/auth/me').set(verified)).status,200)
 const switched=await request(app).post('/api/auth/switch-workspace').set(verified).send({workspaceId})
 assert.equal(switched.status,200)
 const claims=jwt.verify(switched.body.data.token,process.env.JWT_SECRET)
 assert.equal(claims.mfa,true)
 assert.equal(claims.authTime,authTime)
})
test('MFA setup rejects anonymous and old primary sessions; malformed challenge cannot start a session',async t=>{
 mockSession(t)
 assert.equal((await request(app).post('/api/auth/mfa/setup')).status,401)
 assert.equal((await request(app).post('/api/auth/mfa/setup').set(auth())).status,403)
 assert.equal((await request(app).post('/api/auth/mfa/verify').send({challenge:'bad',code:'123456'})).status,400)
})
test('business photo permissions and JPEG validation',async t=>{
 mockSession(t,'member')
 assert.equal((await request(app).put('/api/auth/brand-photo').set(auth()).send({photo:''})).status,403)
 assert.equal((await request(app).put('/api/auth/avatar').set(auth()).send({photo:'data:image/svg+xml;base64,AAAA'})).status,400)
 assert.equal(validPhoto('https://example.com/photo.jpg'),false)
 assert.equal(validPhoto('data:image/jpeg;base64,AAAA'),false)
 assert.equal(validPhoto(''),true)
 assert.equal(validPhoto('data:image/jpeg;base64,'+Buffer.from([255,216,255,224,255,217]).toString('base64')),true)
})

import { operatorOverview } from '../src/services/operatorOverview.js'
test('operator status distinguishes configuration from activation and excludes secrets',()=>{
 const env={CLIENT_URL:'https://www.growbhaya.com',SETUP_AI_PROVIDER:'gemini',GEMINI_API_KEY:'sensitive-value',
  SETUP_AI_MODEL:'model',GOOGLE_PLACES_API_KEY:'sensitive-value',STORE_CASH_REWARDS_WORKSPACES:workspaceId+','+workspaceId}
 const data=operatorOverview(env)
 assert.equal(data.links,'www')
 assert.equal(data.setup,'gemini')
 assert.equal(data.pilotCount,1)
 assert.equal(data.liveCheckout,false)
 assert.equal(data.apex,true)
 assert.equal(data.www,true)
 assert.ok(!JSON.stringify(data).includes('sensitive-value'))
 assert.ok(!JSON.stringify(data).includes(workspaceId))
 assert.equal(operatorOverview({}).links,'unset')
 assert.equal(operatorOverview({}).setup,null)
})
