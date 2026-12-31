// Only synthetic workspaces on a local replica set. No credentials or network providers.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import api from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import PlatformAudit from '../src/models/PlatformAudit.js'
import {createToken} from '../src/controllers/auth.controller.js'
import {withSpendWorkspace,budgeted,spendStatus} from '../src/services/aiSpend.js'

assert.equal(process.env.NODE_ENV,'test')
const key=()=>randomBytes(32).toString('hex')
process.env.JWT_SECRET=key()
await mongoose.connect('mongodb://127.0.0.1:27017/commercial_'+key().slice(0,16)+'?replicaSet=rs0',{serverSelectionTimeoutMS:15000})
try{
  const [first,second]=await Workspace.create([{name:'First'},{name:'Second'}])
  const account=(workspace,role='owner',platformRole='user')=>User.create({
    name:'Sample',email:key()+'@example.invalid',password:key(),emailVerified:true,
    platformRole,memberships:[{workspace:workspace._id,role,status:'active'}],
  })
  const owner=createToken(await account(first),first.id)
  const operator=createToken(await account(second,'owner','super_admin'),second.id)
  const get=(path,token=owner)=>request(api).get('/api/'+path).set('Authorization','Bearer '+token)
  const post=(path,body,token=owner)=>request(api).post('/api/'+path).set('Authorization','Bearer '+token).send(body)
  const gate=(body,token=operator)=>request(api).patch('/api/platform/ai-spend').set('Authorization','Bearer '+token).send(body)
  const policy={version:'fixture-v1',plans:{trial:40},providers:{gemini:50,openai:50,claude:50,perplexity:50},
    rates:Object.fromEntries(['gemini','openai','claude','perplexity'].map(x=>[x+'/sample',{fixed:9,input:10,output:10}]))}
  process.env.AI_SPEND_WORKSPACES='*'
  process.env.AI_SPEND_POLICY=JSON.stringify(policy)
  let calls=0
  const run=async()=>{calls++;return {usageMetadata:{promptTokenCount:20,totalTokenCount:35}}}
  const invoke=(w,provider='gemini',work=run,extra={})=>withSpendWorkspace(w.id,()=>budgeted({
    provider,model:'sample',action:'test',prompt:'NEVER RETAIN',maxOutput:100,...extra
  },work))
  const batch=await Promise.allSettled(Array.from({length:20},()=>invoke(first)))
  assert.equal(batch.filter(x=>x.status==='fulfilled').length,4)
  assert.equal(calls,4)
  await assert.rejects(invoke(first,'openai'),{code:'AI_BUDGET'})
  const pause={provider:'gemini',paused:true,revision:0,reason:'Fixture pause'}
  await gate(pause,owner).expect(403)
  await gate(pause).expect(200)
  await gate(pause).expect(409)
  await assert.rejects(invoke(second),{code:'AI_BUDGET'})
  await gate({...pause,revision:1,paused:false}).expect(200)
  await invoke(second)
  await assert.rejects(invoke(second),{code:'AI_BUDGET'})
  await assert.rejects(invoke(second,'claude',run,{model:'unknown'}),{code:'AI_BUDGET'})
  await assert.rejects(invoke(second,'openai',run,{grounded:true}),{code:'AI_BUDGET'})
  await invoke(second,'claude',async()=>({usage:{input_tokens:2,output_tokens:12}}))
  await invoke(second,'perplexity',async()=>({}))
  await assert.rejects(invoke(second,'openai',async()=>{throw Error('timeout')}),/timeout/)
  const spend=(await spendStatus()).providers
  assert.deepEqual(spend.map(x=>[x.used,x.held]),[[50,0],[0,10],[10,0],[0,10]])
  assert.equal(calls,5)
  assert.equal(await PlatformAudit.countDocuments({action:'ai_provider_control'}),2)
  assert.equal((await get('platform/metrics',operator).expect(200)).body.aiSpend.providers.length,4)
  assert.ok(!JSON.stringify(await mongoose.model('AiSpendEntry').find().lean()).includes('NEVER RETAIN'))
  const entry=await mongoose.model('AiSpendEntry').findOne({provider:'openai'})
  const resolution={id:entry.id,used:4,reason:'Fixture invoice #1'}
  const review=()=>post('platform/ai-spend/review',resolution,operator)
  await review().expect(409)
  await mongoose.model('AiSpendEntry').collection.updateOne({_id:entry.id},{$set:{createdAt:new Date(Date.now()-360000)}})
  await post('platform/ai-spend/review',resolution).expect(403)
  await review().expect(200)
  await review().expect(409)
  assert.equal((await spendStatus()).providers[1].held,0)
  assert.equal((await spendStatus()).providers[1].used,4)
  console.log('PASS: 20 concurrent requests, four admitted, shared workspace and provider ceilings, pause audit, unknown costs held')
}finally{
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
