import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import app from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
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
import {Feedback,ReviewLink,googleLink} from '../src/routes/reputation.js'
const code='a'.repeat(32),manage='/api/reputation/manage/'+otherId,publicPath='/api/reputation/public/'+code
const google='https://g.page/r/Example_123/review'
const post={rating:1,topic:'Pricing',message:'Please show prices.',phone:'',contact:false}
function publicMocks(t,enabled=true,allowed=true){
 t.mock.method(ReviewLink,'findOne',q=>({lean:async()=>enabled&&q.enabled&&q.code===code?{workspaceId,businessId:otherId,google}:null}))
 t.mock.method(Workspace,'findOne',()=>({lean:async()=>({status:allowed?'active':'suspended',plan:'trial',trialEndsAt:new Date(Date.now()+60000)})}))
 t.mock.method(Business,'findOne',q=>({lean:async()=>q.workspaceId===workspaceId&&q.isActive?{name:'Sample',city:'Noida',_id:otherId}:null}))
}
test('only direct Google review links accepted',()=>{
 for(const s of ['',google,'https://search.google.com/local/writereview?placeid=ChIJ_123'])assert.ok(googleLink(s))
 for(const s of ['https://g.page.evil.example/r/foo/review','javascript:foo',google+'?next=example','https://g.page/r/../review'])assert.ok(!googleLink(s))
})
test('public read excludes ids and always shows configured Google option',async t=>{
 publicMocks(t)
 await request(app).get(publicPath).expect(200,{name:'Sample',city:'Noida',google})
})
test('disabled link denies feedback',async t=>{
 publicMocks(t,false)
 await request(app).post(publicPath).send(post).expect(404)
})
test('suspended workspace cannot collect feedback',async t=>{
 publicMocks(t,true,false)
 await request(app).get(publicPath).expect(404)
})
test('both low and high feedback go to the same private inbox',async t=>{
 publicMocks(t)
 const saved=[]
 t.mock.method(Feedback,'create',async x=>saved.push(x))
 for(const rating of [1,5])await request(app).post(publicPath).send({...post,rating}).expect(201,{received:true})
 for(const row of saved){assert.equal(row.workspaceId,workspaceId);assert.equal(row.businessId,otherId);assert.equal(row.status,'New')}
 assert.equal(saved.length,2)
})
test('reject invalid rating, forged business, unsolicited phone and fake state',async t=>{
 publicMocks(t)
 for(const x of [{rating:0},{businessId:userId},{phone:'+919000000000'},{status:'Resolved'}])
  await request(app).post(publicPath).send({...post,...x}).expect(400)
})
test('only admins and owners see feedback',async t=>{
 mockSession(t,'member')
 await request(app).get(manage+'/inbox').set(auth()).expect(403)
 await request(app).get(manage).expect(401)
})
test('active trial may create a link',async t=>{
 mockSession(t)
 t.mock.method(Business,'exists',async()=>true)
 t.mock.method(ReviewLink,'create',async x=>x)
 const r=await request(app).put(manage).set(auth()).send({enabled:true,google,revision:0}).expect(201)
 assert.match(r.body.code,/^[a-f0-9]{32}$/)
})
test('priority query filters only open low ratings in authenticated business',async t=>{
 mockSession(t)
 t.mock.method(Business,'exists',async()=>true)
 t.mock.method(Feedback,'aggregate',async p=>{
  assert.equal(String(p[0].$match.businessId),otherId)
  assert.equal(String(p[0].$match.workspaceId),workspaceId)
  assert.deepEqual(p[2].$facet.items[0].$match,{rating:{$lte:2},status:{$ne:'Resolved'}})
  return [{counts:[],items:[],total:[]}]
 })
 await request(app).get(manage+'/inbox?filter=Priority&page=1&days=30').set(auth()).expect(200,{counts:[],items:[],total:0})
})
test('stale case update fails and cannot change rating',async t=>{
 mockSession(t)
 t.mock.method(Business,'exists',async()=>true)
 t.mock.method(Feedback,'findOneAndUpdate',async q=>{assert.equal(q.businessId,otherId);assert.equal(q.revision,1);return null})
 const input={status:'Resolved',revision:1,note:'Fixed'}
 await request(app).patch(manage+'/inbox/'+userId).set(auth()).send(input).expect(409)
 await request(app).patch(manage+'/inbox/'+userId).set(auth()).send({...input,rating:5}).expect(400)
})
