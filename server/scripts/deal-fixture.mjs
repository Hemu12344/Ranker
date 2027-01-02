import mongoose from 'mongoose'
import {randomUUID,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import request from 'supertest'
import api from '../src/app.js'
import {ist,Deal} from '../src/services/dealBook.js'
import Workspace from '../src/models/workspace.js'
import User from '../src/models/user.js'
import Business from '../src/models/Business.js'
import BillingOrder from '../src/models/BillingOrder.js'
import {Lead} from '../src/routes/leads.js'
import {createToken} from '../src/controllers/auth.controller.js'
import {ownerMembership} from '../src/config/guidedRegistration.js'

assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.RENDER)
process.env.JWT_SECRET=randomBytes(32).toString('hex')
process.env.AI_PROVIDER_MODE='hold'
process.env.GUIDED_REGISTRATION='true'
await mongoose.connect('mongodb://127.0.0.1:27017/deals_'+randomUUID()+'?replicaSet=rs0')
async function account(superUser=false){
 const owner=new mongoose.Types.ObjectId()
 const workspace=await Workspace.create({name:'Test',guidedStart:'local',owner,plan:'trial',trialEndsAt:new Date(Date.now()+86400000)})
 const user=new User({_id:owner,name:'Test',email:randomUUID()+'@example.invalid',emailVerified:true,password:randomUUID(),
  platformRole:superUser?'super_admin':'user',memberships:[ownerMembership(workspace)]})
 await User.insertMany([user])
 const shop=await Business.create({name:'Test',workspaceId:workspace._id,category:'Art',city:'Kutch',localOffer:'Handmade pottery',entryChannel:'store'})
 const call=(method,path,body)=>request(api)[method]('/api/'+path).set('Authorization','Bearer '+createToken(user,workspace.id)).send(body)
 return {owner,workspace,shop,call}
}
try{
 await Promise.all(Object.values(mongoose.models).map(m=>m.init()))
 const {call,workspace,shop}=await account()
 const other=await account()
 const admin=await account(true)
 const path='presence/manage/'+shop.id+'/estimates'
 const today=ist(),validUntil=ist(new Date(),7)
 const payload={source:'Referral',request:randomUUID(),items:[{description:'Pottery',quantity:2,unitMinor:34550}],nextDate:today,validUntil}
 await other.call('get',path).expect(404)
 await call('post',path+'/assist',{text:'2 mugs',approval:{provider:'openai',version:'0'.repeat(20),consent:true}}).expect(409)
 await call('post',path,{...payload,totalMinor:1}).expect(400)
 const attempts=await Promise.all([call('post',path,payload),call('post',path,payload)])
 assert.deepEqual(attempts.map(r=>r.status).sort(),[200,201])
 const id=attempts[0].body.id
 await call('post',path,{...payload,source:'Other'}).expect(409)
 const change=(action,revision,extra={})=>call('post',path+'/change',{id,action,revision,...extra})
 await change('accepted',0).expect(409)
 await change('sent',0).expect(200)
 await change('accepted',1).expect(200)
 await change('received',2,{amountMinor:69101,confirmed:true}).expect(409)
 await change('received',2,{amountMinor:35000}).expect(400)
 const payments=await Promise.all([change('received',2,{amountMinor:35000,confirmed:true}),change('received',2,{amountMinor:35000,confirmed:true})])
 assert.deepEqual(payments.map(r=>r.status).sort(),[200,409])
 await change('received',3,{amountMinor:34100,confirmed:true}).expect(200)
 await change('returned',4,{amountMinor:70000,confirmed:true}).expect(409)
 await change('returned',4,{amountMinor:10000,confirmed:true}).expect(200)
 const first=(await call('get',path).expect(200)).body
 assert.equal(first.used,1)
 assert.deepEqual(first.channels,[{source:'Referral',received:69100,returned:10000,net:59100}])
 assert.deepEqual(first.totals,{open:1,due:1,awaiting:10000,received:69100,returned:10000,paid:0})
 assert(!JSON.stringify(first).includes('bodyHash'))
 const lead=await Lead.create({workspaceId:workspace.id,businessId:shop.id,phone:'+919876543210',stage:'New',source:'Offline',name:'Test'})
 const linked=await call('post',path,{...payload,request:randomUUID(),leadId:lead.id}).expect(201)
 await call('post','campaigns/'+shop.id+'/leads/'+lead.id+'/contact',{action:'stop',revision:0}).expect(200)
 await call('post',path+'/check',{id:linked.body.id,revision:0}).expect(409)
 const last=await Promise.all([1,2].map(()=>call('post',path,{...payload,request:randomUUID()})))
 assert.deepEqual(last.map(r=>r.status).sort(),[201,429])
 assert.equal(await Deal.countDocuments(),3)
 await call('post',path,payload).expect(200)
 console.log('PASS estimate scope, opt-outs, idempotent drafts, quota race, partial receipts, duplicate taps and returns')
 const ask='subscriptions/plan-question',manage='platform/plan-questions'
 const question={action:'ask',consent:true,topic:'estimate',target:'growth',language:'hi',revision:0}
 await call('post',ask,{...question,consent:false}).expect(400)
 await call('post',ask,question).expect(201)
 await call('post',ask,question).expect(409)
 assert.equal((await other.call('get',ask)).body.row,null)
 await call('get',manage).expect(403)
 const revision=(await call('get',ask)).body.row.revision
 const receipt={workspaceId:workspace.id,amount:29900,plan:'growth',status:'paid',paidAt:new Date(),mode:'test'}
 await BillingOrder.create(receipt)
 const stats=async()=>(await admin.call('get',manage).expect(200)).body.stats
 assert.equal((await stats()).paidSince,0)
 await BillingOrder.create({...receipt,mode:'live'})
 assert.equal((await stats()).paidSince,1)
 await BillingOrder.updateOne({mode:'live'},{$set:{status:'refunded'}})
 assert.equal((await stats()).paidSince,0)
 const answer='Review your plan under Plans and usage before deciding.'
 await admin.call('patch',manage+'/'+workspace.id,{revision,answer}).expect(200)
 await admin.call('patch',manage+'/'+workspace.id,{revision,answer}).expect(409)
 assert.equal((await call('get',ask)).body.row.answer,answer)
 await call('post',ask,{action:'withdraw',revision:revision+1}).expect(200)
 assert.equal((await stats()).requests,0)
 assert.equal((await Workspace.findById(workspace.id)).plan,'trial')
 console.log('PASS opt-in plan help, in-app answer, withdrawal, operator scope, excluded synthetic test and refunded billing')
 // Synthetic model, no external traffic. Exercise the real reservation, route and parser.
 const saved=globalThis.fetch
 let calls=0
 globalThis.fetch=async(url,opts)=>{
  calls++
  assert.equal(new URL(url).hostname,'api.openai.com')
  assert(!opts.body.includes(shop.id)&&!opts.body.includes(workspace.id))
  const text=JSON.stringify({items:[{description:'Vase',quantity:'2',price:'599'},{description:'Trays',quantity:'',price:'893'}]})
  return {ok:true,json:async()=>({usage:{input_tokens:65,output_tokens:40},
   output:[{type:'message',content:[{type:'output_text',text}]}]})}
 }
 try{
  Object.assign(process.env,{AI_SETUP_WORKSPACES:workspace.id,AI_SPEND_WORKSPACES:workspace.id,AI_SETUP_PROVIDERS:'openai',
   OPENAI_API_KEY:randomBytes(32).toString('hex'),OPENAI_MODEL:'sample',AI_PROVIDER_MODE:'metered',
   AI_SPEND_POLICY:JSON.stringify({version:'test',plans:{trial:100000},planTokens:{trial:100000},providers:{openai:100000},
   providerTokens:{openai:100000},rates:{'openai/sample':{input:10,output:10,fixed:3}}})})
  const {assistant}= (await call('get',path).expect(200)).body
  assert.equal(assistant?.provider,'openai')
  const approval={...assistant,consent:true}
  const text='Vase 2 pieces Rs 599 and Trays'
  await call('post',path+'/assist',{text,approval:{...approval,consent:false}}).expect(400)
  await call('post',path+'/assist',{text:'Call +91 99999 99999',approval}).expect(400)
  const result=await call('post',path+'/assist',{text,approval}).expect(200)
  assert.equal(result.body.items[0].price,'599')
  assert.equal(result.body.items[1].price,'')
  assert.equal(calls,1)
  assert.equal(await Deal.countDocuments(),3)
  console.log('PASS metered synthetic extraction, private input rejection, consent, invented price cleared and no automatic save')
 }finally{globalThis.fetch=saved}
}finally{
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
