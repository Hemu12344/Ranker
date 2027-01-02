// Synthetic replica set only. Every provider transport is stubbed.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import api from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
import {createToken} from '../src/controllers/auth.controller.js'
import {modelChoices,modelSetup,publicChoice} from '../src/services/modelRouting.js'
import {budgeted,withSpendWorkspace} from '../src/services/aiSpend.js'
import {trialWriter} from '../src/services/trialWriter.js'

assert.equal(process.env.NODE_ENV,'test')
const key=()=>randomBytes(32).toString('hex')
const env=process.env
env.JWT_SECRET=key()
const transports={
 gemini:['GEMINI','generativelanguage.googleapis.com'],
 openai:['OPENAI','api.openai.com'],
 claude:['ANTHROPIC','api.anthropic.com'],
 perplexity:['PERPLEXITY','api.perplexity.ai']
}
const providers=Object.keys(transports)
const caps=keys=>Object.fromEntries(keys.map(k=>[k,100000]))
const counts={trial:1,starter:1,growth:2,agency:4,enterprise:4}
const plans=caps(Object.keys(counts))
const policy={version:'fixture',plans,planTokens:plans,providers:caps(providers),providerTokens:caps(providers),
 rates:Object.fromEntries(providers.map(p=>[p+'/sample',{fixed:3,input:10,output:10}]))}
const previous=globalThis.fetch
await mongoose.connect('mongodb://127.0.0.1:27017/models_'+key().slice(0,16)+'?replicaSet=rs0',{serverSelectionTimeoutMS:15000})
try{
 const uid=new mongoose.Types.ObjectId()
 const w=await Workspace.create({owner:uid,name:'Sample',plan:'enterprise',billingMode:'manual',paidEndsAt:new Date(Date.now()+86400000)})
 const owner=await User.create({_id:uid,email:'owner@example.invalid',name:'Sample Owner',emailVerified:true,password:key(),
  memberships:[{workspace:w._id,role:'owner',status:'active'}]})
 const shop=await Business.create({workspaceId:w.id,name:'Sample',city:'Jaipur',category:'Art'})
 const auth='Bearer '+createToken(owner,w.id)
 const url='/api/growth/'+shop.id+'/'
 const get=route=>request(api).get(url+route).set('Authorization',auth)
 const post=(route,data)=>request(api).post(url+route).set('Authorization',auth).send(data)
 const calls=[]
 let mode='content'
 globalThis.fetch=async(url,opts)=>{
  const host=new URL(url).hostname
  calls.push(host)
  assert.equal(opts.redirect,'error')
  assert.ok(!opts.body.includes(shop.id)&&!opts.body.includes(w.id)&&!opts.body.includes(owner.email))
  if(mode==='fail')return {ok:false}
  const text=JSON.stringify(mode==='setup'?{categories:['Art'],description:'Art classes'}:
    mode==='website'?{headline:'Hello',tagline:'Explore art',cta:'Contact us',aboutTitle:'About us',theme:'Forest',design:'Modern',layouts:[
      {design:'Elegant',theme:'Plum',image:'detail',sectionOrder:['Gallery','Services','Reviews','About','Booking','FAQ']},
      {design:'Modern',theme:'Ocean',image:'workspace',sectionOrder:['Services','About','Booking','Gallery','Reviews','FAQ']}
    ]}:
    mode==='advisor'?{priorities:[{key:'task-0',reason:'Check your current evidence first.'}]}:
    {headline:'Hello',caption:'Draft for review'})
  return {ok:true,json:async()=>({usage:{input_tokens:30,output_tokens:30},
   candidates:[{content:{parts:[{text}]}}],content:[{type:'text',text}],
   output:[{type:'message',content:[{type:'output_text',text}]}]})}
 }
 env.AI_SPEND_WORKSPACES=env.AI_GROWTH_WORKSPACES=w.id
 env.AI_SETUP_WORKSPACES=env.AI_WEBSITE_WORKSPACES=w.id
 env.AI_WEBSITE_PROVIDERS=env.AI_GROWTH_PROVIDERS=providers.join(',')
 env.AI_SPEND_POLICY=JSON.stringify(policy)
 env.AI_PROVIDER_MODE='hold'
 for(const [prefix] of Object.values(transports)){
  env[prefix+'_MODEL']='sample'
  env[prefix+'_API_KEY']=key()
 }
 const req={workspace:w,workspaceId:w.id,user:owner,workspaceRole:'owner'}
 assert.deepEqual(modelChoices(req),[])
 const unscoped=()=>budgeted({provider:'openai',model:'sample',prompt:'hello',action:'advice',maxOutput:30},()=>calls.push('unsafe'))
 await assert.rejects(withSpendWorkspace(w.id,unscoped),{code:'AI_BUDGET'})
 env.AI_PROVIDER_MODE='metered'
 await assert.rejects(unscoped(),{code:'AI_BUDGET'})
 assert.deepEqual(modelSetup().map(x=>x.missing),[[],[],[],[]])
 for(const [plan,n] of Object.entries(counts)){
  const workspace={...w.toObject(),plan,trialVersion:'verified-v2',trialEndsAt:w.paidEndsAt}
  assert.equal(modelChoices({...req,workspace}).length,n)
  assert.deepEqual(modelChoices({...req,workspace:{...workspace,status:'suspended'}}),[])
  if(plan==='trial'){
   assert.deepEqual(modelChoices({...req,workspace,workspaceRole:'admin'}),[])
   env.STUDIO_EXTENSIONS_WORKSPACES=env.AI_SCAN_EXTENSIONS_WORKSPACES=w.id
   for(const [provider,[prefix]] of Object.entries(transports)){
    assert.equal(trialWriter({...req,workspace}).provider,provider)
    delete env[prefix+'_API_KEY']
   }
   for(const [prefix] of Object.values(transports))env[prefix+'_API_KEY']=key()
  }
 }
 assert.deepEqual(modelChoices({...req,workspaceId:shop.id}),[])
 assert.deepEqual(modelChoices({...req,user:{_id:uid,emailVerified:false}}),[])
 const route='content-draft'
 const {body:{data}}=await get(route).expect(200)
 assert.deepEqual(data.choices.map(c=>c.provider),providers)
 const body={source:'Instagram',language:'English',subject:'Art',topic:0}
 const chosen={...data.choices[0],consent:true}
 await post(route,body).expect(503)
 await post(route,{...body,approval:{...chosen,consent:false}}).expect(400)
 await post(route,{...body,approval:{...chosen,model:'override'}}).expect(400)
 env.GEMINI_MODEL='different'
 await post(route,{...body,approval:chosen}).expect(503)
 env.GEMINI_MODEL='sample'
 env.AI_SPEND_POLICY='{}'
 await post(route,{...body,approval:chosen}).expect(503)
 env.AI_SPEND_POLICY=JSON.stringify(policy)
 await post(route,{...body,subject:'owner@example.invalid',approval:chosen}).expect(502)
 assert.equal(calls.length,0)
 for(const [i,choice] of data.choices.entries()){
  const {body:result}=await post(route,{...body,approval:{...choice,consent:true}}).expect(200)
  assert.equal(result.data.provider,choice.provider)
  assert.equal(result.data.caption,'Draft for review')
  assert.equal(calls.length,i+1)
  assert.equal(calls[i],transports[choice.provider][1])
 }
 mode='advisor'
 const {body:{data:brief}}=await get('brief').expect(200)
 assert.ok(brief.actions.length)
 await post('advisor',{goal:'priorities',approval:chosen}).expect(503)
 const response=await post('advisor',{goal:'priorities',approval:{...brief.advisor.choices[0],consent:true}}).expect(200)
 assert.equal(response.body.data.priorities[0].key,brief.actions[0].key)
 const Entry=mongoose.model('AiSpendEntry')
 assert.equal(await Entry.countDocuments({state:'settled'}),5)
 mode='setup'
 const setup=approval=>request(api).post('/api/businesses/setup-suggestions').set('Authorization',auth)
   .send({name:'Sample',country:'India',city:'Jaipur',services:'Art',language:'hi',approval})
 await setup(chosen).expect(503)
 for(const provider of providers){
  env.AI_SETUP_PROVIDERS=provider
  const choice=publicChoice(modelChoices(req,'setup')[0])
  assert.equal(choice.provider,provider)
  const {body}=await setup({...choice,consent:true}).expect(200)
  assert.deepEqual(body.data.categories,['Art'])
  assert.equal(calls.at(-1),transports[provider][1])
 }
 mode='website'
 const website=approval=>post('website-draft',{language:'Hinglish',style:'Modern',requirements:'Simple',approval})
 await website(chosen).expect(503)
 const {body:{data:available}}=await get('website-draft').expect(200)
 assert.equal(available.choices.length,4)
 for(const choice of available.choices){
  const {body}=await website({...choice,consent:true}).expect(200)
  assert.equal(body.data.provider,choice.provider)
  assert.equal(body.data.theme,'Forest')
  assert.equal(body.data.layouts.length,2)
  assert.equal(calls.at(-1),transports[choice.provider][1])
 }
 assert.equal(await Entry.countDocuments({state:'settled'}),13)
 mode='fail'
 await post(route,{...body,approval:chosen}).expect(502)
 assert.equal(calls.length,14)
 assert.equal(await Entry.countDocuments({state:'held'}),1)
 await Workspace.updateOne({_id:w._id},{$set:{plan:'starter'}})
 await post(route,{...body,approval:{...data.choices[3],consent:true}}).expect(503)
 assert.equal(calls.length,14)
 const logs=JSON.stringify([data,modelSetup(),await Entry.find().lean(),await mongoose.model('GrowthAdvice').find().lean()])
 for(const [prefix] of Object.values(transports))assert.ok(!logs.includes(env[prefix+'_API_KEY']))
 assert.ok(!logs.includes('owner@example.invalid'))
 console.log('Passed four providers in setup, website, advisor and content, consent, private data, five plan tiers, safe failure and ledger settlement.')
}finally{
 globalThis.fetch=previous
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
