// Local defensive capacity test. Fake model, disposable test-only replica set,
// 100 distinct account sessions over loopback. No external HTTP or billing.
import assert from 'node:assert/strict'
import {DesignJob,processDesign,startDesignWorker,stopDesignWorker} from '../src/services/designJobs.js'
import {randomBytes,randomUUID} from 'node:crypto'
import {request} from 'node:http'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import mongoose from 'mongoose'
import api from '../src/app.js'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import {createToken} from '../src/controllers/auth.controller.js'
import {modelChoices,publicChoice} from '../src/services/modelRouting.js'
import {enterLane} from '../src/services/themeQueue.js'
import {sampleThemes} from './fixture-themes.mjs'

assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.RENDER)
const key=()=>randomBytes(32).toString('hex')
const env=process.env
const config={version:'load',plans:{growth:10000},planTokens:{growth:50000},
 providers:{gemini:1000000},providerTokens:{gemini:2000000},rates:{'gemini/sample':{fixed:3,input:10,output:20}}}
Object.assign(env,{JWT_SECRET:key(),AI_PROVIDER_MODE:'metered',GEMINI_MODEL:'sample',GEMINI_API_KEY:key(),
 AI_THEME_CONCURRENCY:'6',AI_THEME_RPM:'180',AI_SPEND_POLICY:JSON.stringify(config),
 AI_STORE_PROVIDERS:'gemini',AI_WEBSITE_PROVIDERS:'gemini',LOCAL_FIRST_WEBSITE:'true',
 LOCAL_STUDIO_ENABLED:'true',GUIDED_REGISTRATION:'true'})
const original=globalThis.fetch
const server=api.listen(0,'127.0.0.1')
await once(server,'listening')
const count=100
const bg=process.argv.includes('--background')
if(bg)Object.assign(env,{AI_THEME_JOBS:'true',AI_THEME_JOB_KEY:key()})
let active=0,peak=0,total=0,queued=0
const offers=['Ceramic studio','Minimal jewellery','Tailoring','Music academy','Architecture','Yoga classes','Wedding planner','Design consultancy']
const answers=sampleThemes(['Elegant','Modern','Editorial'].map((design,i)=>({
 design,frame:'arch',first:'Services',tone:'pine',grid:['list','tiles','feature'][i],intent:'consult',
 cover:['showcase','monogram','statement'][i],spacing:'airy',art:'craft',invitation:'Discuss work'
})))
const colour=i=>'#'+(0x1a2110+i*1805).toString(16).padStart(6,'0')
globalThis.fetch=async(url,opts)=>{
 assert.equal(new URL(url).hostname,'generativelanguage.googleapis.com')
 const prompt=JSON.parse(opts.body).contents[0].parts[0].text
 const data=JSON.parse(prompt.split(' Input ').at(-1))
 const index=Number(data.work.split(' ').at(-1))
 assert.equal(data.work,offers[index%offers.length]+' project '+index)
 assert.equal(data.channel,index%2?'website':'store')
 assert(!prompt.includes('example.invalid'))
 total++;active++;peak=Math.max(peak,active)
 try{
  await sleep(85)
  const choices=answers.map((p,k)=>({...p,direction:{...p.direction,paper:colour(index*6+k)}}))
  return {ok:true,json:async()=>({usageMetadata:{promptTokenCount:800,candidatesTokenCount:1100},
   candidates:[{content:{parts:[{text:JSON.stringify({choices})}]}}]})}
 }finally{active--}
}
function send(i,token,body,path='action-design'){
 return new Promise((resolve,reject)=>{
  const req=request({host:'127.0.0.1',port:server.address().port,localAddress:'127.0.0.'+(i+2),
   path:'/api/experience/simple/'+path,method:'POST',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}},response=>{
    let text=''
    response.on('data',chunk=>{text+=chunk})
    response.on('end',()=>{let result;try{result=JSON.parse(text)}catch{}
     resolve({status:response.statusCode,result})})
   })
  req.on('error',reject)
  req.end(JSON.stringify(body))
 })
}
await mongoose.connect('mongodb://127.0.0.1:27017/theme_load_'+key().slice(0,16)+'?replicaSet=rs0')
try{
 const list=Array.from({length:count},(_,i)=>{
  const owner=new mongoose.Types.ObjectId()
  const workspace=new Workspace({name:'Fixture',guidedStart:'local',owner,plan:'growth',billingMode:'manual',paidEndsAt:new Date(Date.now()+86400000)})
  const user=new User({_id:owner,email:'sample'+i+'@example.invalid',emailVerified:true,name:'Owner',password:key(),
   memberships:[{workspace:workspace._id,role:'owner',status:'active',advancedDashboard:{status:'locked',revision:0,changedAt:new Date()}}]})
  return {workspace,user,workspaceId:workspace.id,workspaceRole:'owner'}
 })
 for(const group of ['AI_STORE','AI_WEBSITE','AI_SPEND','SIMPLE_SETUP','LOCAL_ACTION_DESIGN']){
  env[group+'_WORKSPACES']=list.map(x=>x.workspaceId).join(',')
 }
 await Promise.all([Workspace.insertMany(list.map(x=>x.workspace)),User.insertMany(list.map(x=>x.user))])
 await Promise.all(Object.values(mongoose.models).map(m=>m.init()))
 const elapsed=[]
 const start=performance.now()
 const keyList=list.map(()=>randomUUID())
 function job(i){
  const a=list[i],channel=i%2?'website':'store'
  const query={work:offers[i%offers.length]+' project '+i,channel,language:'en',...(channel==='store'?{products:[]}:{})}
  const token=createToken(a.user,a.workspaceId)
  const input={...query,approval:{...publicChoice(modelChoices(a,i%2?'theme':'store')[0]),consent:true}}
  return {token,input,query,submit:(payload=input)=>send(i,token,payload,'design-inbox/'+keyList[i]),
   read:(q=query)=>send(i,token,q,'design-inbox')}
 }
 if(bg){
  const one=job(0)
  assert.equal((await one.submit()).status,202)
  assert.equal((await one.submit()).status,200)
  assert.equal((await one.submit({...one.input,change:'Different work'})).status,409)
  assert.deepEqual((await job(1).read(one.query)).result.jobs,[])
  assert.equal((await job(1).submit()).status,202)
  assert.equal((await DesignJob.countDocuments()),2)
  assert(!JSON.stringify(await DesignJob.find().lean()).includes(offers[0]))
  await User.updateOne({_id:list[1].user._id},{$inc:{tokenVersion:1}})
  await Promise.all([processDesign(),processDesign(),processDesign()])
  assert.equal(total,1)
  assert.equal((await DesignJob.findById(keyList[1])).state,'review')
  await User.updateOne({_id:list[1].user._id},{$inc:{tokenVersion:-1}})
  keyList[1]=randomUUID()
  const stale=randomUUID()
  // Simulate a terminated process after dispatch, before saving the answer.
  await DesignJob.create({_id:stale,state:'running',lease:randomUUID(),active:stale,due:new Date(0)})
  await startDesignWorker()
  for(let retry=0;retry<40&&(await DesignJob.findById(stale)).state==='running';retry++)await sleep(100)
  const interrupted=await DesignJob.findById(stale)
  assert.equal(interrupted.state,'review')
  assert(!interrupted.active&&!interrupted.lease)
  assert.equal(total,1)
  console.log('PASS abandoned provider request held for manual review without rebilling')
 }
 const tasks=list.map(async(account,i)=>{
  if(bg){
   const task=job(i)
   const submitted=await task.submit()
   assert.equal(submitted.status,i===0?200:202)
   if(i!==0)queued++
   let entry
   for(let attempt=0;attempt<65;attempt++){
    await sleep(1150+i*4)
    const reply=await task.read()
    assert.equal(reply.status,200)
    entry=reply.result.jobs.find(x=>x.id===keyList[i])
    if(!['waiting','running'].includes(entry?.state))break
   }
   assert.equal(entry.state,'ready')
   assert.equal(entry.data.choices.length,6)
   assert.ok(entry.data.choices.every((x,k)=>x.direction.paper===colour(i*6+k)))
   elapsed.push(performance.now()-start)
   return
  }
  const token=createToken(account.user,account.workspaceId)
  const channel=i%2?'website':'store'
  const choice=modelChoices(account,i%2?'theme':'store')[0]
  const body={work:offers[i%offers.length]+' project '+i,channel,language:'en',...(channel==='store'?{products:[]}:{}),
   approval:{...publicChoice(choice),consent:true}}
  let response=await send(i,token,body)
  if(response.status===202)queued++
  for(let poll=0;response.status===202&&poll<100;poll++){
   const {ticket,position}=response.result.queue
   assert.ok(ticket&&position>0)
   // Accelerated polling for a local 85 ms provider double.
   await sleep(110+position*13)
   response=await send(i,token,{...body,ticket})
  }
  assert.equal(response.status,200,'tenant '+i+' HTTP '+response.status)
  const choices=response.result.data.choices
  assert.equal(choices.length,6)
  assert.deepEqual(choices.map(p=>p.direction.paper),choices.map((_,k)=>colour(i*6+k)))
  elapsed.push(performance.now()-start)
 })
 const runs=await Promise.allSettled(tasks)
 if(bg){
  await stopDesignWorker()
  assert.equal((await job(0).submit()).result.state,'ready')
  console.log('PASS encrypted owner inbox, re-open, consent version, duplicate and cross-account job controls')
 }
 const failures=runs.filter(x=>x.status==='rejected')
 if(failures.length)console.log('Failures',failures.length,failures[0].reason.message)
 assert.equal(failures.length,0)
 assert.ok(queued>0&&peak<=6&&peak>1)
 assert.equal(total,count)
 const entries=mongoose.model('AiSpendEntry')
 assert.equal(await entries.countDocuments({state:'settled'}),count)
 assert.equal((await entries.distinct('workspace')).length,count)
 assert.equal(await mongoose.model('LocalSetupCredits').countDocuments({entries:{$size:1},'entries.state':'used'}),count)
 const lanes=mongoose.model('ThemeLane')
 assert.equal(await lanes.countDocuments({'jobs.0':{$exists:true}}),0)
 console.log(JSON.stringify({synthetic:true,count,queued,peak,providerCalls:total,credits:count,choices:count*6,
  p50Ms:Math.round(elapsed[49]),p95Ms:Math.round(elapsed[94]),lastMs:Math.round(elapsed[99])}))
 env.AI_THEME_CONCURRENCY='1'
 const one={actor:'first',provider:'gemini',workspace:list[0].workspaceId,brief:{work:'Ceramics'}}
 const two={...one,workspace:list[1].workspaceId}
 const first=await enterLane(one)
 assert.equal(first.status,200)
 const waiting=await enterLane(two)
 assert.equal(waiting.status,202)
 const resume={...two,ticket:waiting.queue.ticket}
 assert.equal((await enterLane({...resume,actor:'other'})).status,409)
 assert.equal((await enterLane({...resume,workspace:one.workspace})).status,409)
 assert.equal((await enterLane({...resume,brief:{work:'Other'}})).status,409)
 await first.release()
 const pair=await Promise.all([enterLane(resume),enterLane(resume)])
 assert.deepEqual(pair.map(p=>p.status).sort(),[200,409])
 await pair.find(p=>p.status===200).release()
 assert.equal((await enterLane(resume)).status,409)
 const throttle=await enterLane({...one,provider:'openai'})
 await throttle.release(30000)
 assert.equal((await enterLane({...one,provider:'openai'})).status,202)
 env.AI_THEME_RPM='1'
 assert.equal((await enterLane(two)).status,202)
 const doc=await lanes.findById('gemini').lean()
 assert.ok(!JSON.stringify(doc).includes('Ceramics'))
 console.log('PASS isolated tickets, replay, changed request, single claim, provider rate limit and queue privacy')
}finally{
 await stopDesignWorker()
 globalThis.fetch=original
 server.close()
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
