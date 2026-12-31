// CI only. Use the built SPA and real Express CORS + health routes. All network
// calls, including those for synthetic origin headers, terminate on loopback.
import assert from 'node:assert/strict'
import {checkRelease} from './check-release.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import express from 'express'
import mongoose from 'mongoose'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'

assert.equal(process.env.NODE_ENV,'test')
const sha=process.env.GITHUB_SHA
assert.match(sha,/^[a-f0-9]{40}$/)
const origins=['https://www.growbhaya.com','https://growbhaya.com','https://pr-1--fixture.amplify.app']
process.env.CLIENT_URL=[origins[0],origins[2]].join(',')
const {default:api}=await import('../src/app.js')
const staticDir=fileURLToPath(new URL('../../client/dist/',import.meta.url))
const app=express()
app.use((req,res,next)=>req.path.startsWith('/api/')?api(req,res):next())
app.use(express.static(staticDir))
app.get('/*path',(_,res)=>res.sendFile(staticDir+'index.html'))
await mongoose.connect('mongodb://127.0.0.1:27017/verify_'+randomUUID()+'?replicaSet=rs0')
const server=app.listen(0,'127.0.0.1')
try {
  await once(server,'listening')
  const request=(value,options)=>{
    const {pathname}=new URL(value)
    assert.ok(['GET','OPTIONS'].includes(options.method||'GET'))
    return fetch('http://127.0.0.1:'+server.address().port+pathname,options)
  }
  for(const origin of origins) await checkRelease(origin,'https://api.invalid',sha,sha,request)
  await assert.rejects(checkRelease('https://other.invalid','https://api.invalid',sha,sha,request),/Origin unavailable/)
  console.log('PASS: built routes, API revision, www, apex, configured preview and denied origin on loopback')
  const {default:Workspace}=await import('../src/models/workspace.js')
  const {default:User}=await import('../src/models/user.js')
  const {default:Business}=await import('../src/models/Business.js')
  const {default:Audit}=await import('../src/models/PlatformAudit.js')
  const {createToken}=await import('../src/controllers/auth.controller.js')
  const ids={},sessions={}
  for (const intent of ['web','team']) {
    const workspace=await Workspace.create({name:'Pilot '+intent})
    const user=await User.create({name:'Pilot owner',email:intent+'@example.invalid',
      emailVerified:true,password:randomUUID(),memberships:[{workspace:workspace.id,role:'owner',status:'active'}]})
    ids[intent]=workspace.id
    sessions[intent]=createToken(user,workspace.id)
  }
  process.env.SIMPLE_SETUP_WORKSPACES=process.env.ADAPTIVE_ENTRY_WORKSPACES=Object.values(ids).join(',')
  const browser=spawn('python',['scripts/entry-pilot.py'],{stdio:['pipe','inherit','inherit']})
  browser.stdin.end(JSON.stringify({base:'http://127.0.0.1:'+server.address().port,sessions}))
  const [exit]=await once(browser,'exit')
  assert.equal(exit,0)
  for (const [intent,workspaceId] of Object.entries(ids)) {
    const businesses=await Business.find({workspaceId})
    assert.equal(businesses.length,1)
    assert.equal(businesses[0].website,intent==='web'?'https://ceramics.example.com/':'')
    assert.equal((await Workspace.findById(workspaceId)).plan,'trial')
    assert.equal(await Audit.countDocuments({workspace:workspaceId,action:'confirm_first_'+intent}),1)
  }
  assert.equal(await mongoose.model('SetupBudget').countDocuments({}),0)
  const businesses={}
  for(const [intent,workspaceId] of Object.entries(ids)){
    const business=await Business.findOne({workspaceId})
    businesses[intent]=business.id
    await Workspace.updateOne({_id:workspaceId},{$set:{
      plan:intent==='team'?'agency':'growth',billingMode:'manual',paidEndsAt:new Date(Date.now()+86400000)}})
    if(intent==='web')await mongoose.model('WebsiteAudit').create({workspaceId,businessId:business.id,
      requestedUrl:business.website,url:business.website,httpStatus:200,auditedAt:new Date(Date.now()-10000),
      checks:[{key:'title',status:'needs_attention',title:'Page title',action:'Use a descriptive title on your homepage.'}]})
    else for(const city of ['Agra','Delhi'])await Business.create({workspaceId,name:'Other client '+city,category:'Gallery',city})
  }
  const staff=await Workspace.create({name:'Operations'})
  const operator=await User.create({name:'Operator',email:'team-owner@example.invalid',emailVerified:true,
    platformRole:'super_admin',password:randomUUID(),memberships:[{workspace:staff.id,role:'owner',status:'active'}]})
  sessions.owner=createToken(operator,staff.id)
  process.env.OUTCOME_DESK_WORKSPACES=process.env.AI_SPEND_WORKSPACES=Object.values(ids).join(',')
  process.env.AI_SPEND_POLICY=JSON.stringify({version:'sample',plans:{agency:200,growth:100},providers:{gemini:500},rates:{}})
  const pilot=spawn('python',['scripts/desk-pilot.py'],{stdio:['pipe','inherit','inherit']})
  pilot.stdin.end(JSON.stringify({base:'http://127.0.0.1:'+server.address().port,sessions,businesses}))
  const [result]=await once(pilot,'exit')
  assert.equal(result,0)
} finally {
  server.close()
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
