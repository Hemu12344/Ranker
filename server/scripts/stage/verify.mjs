// Validate one disposable review session. Never send a review code to another host.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkStage} from '../pilot-status.mjs'
import {bundledStage} from '../../src/config/pilotStaging.js'
const [origin,sha]=process.argv.slice(2)
assert(bundledStage({STAGE_BUNDLE:'true',RENDER:'true',RENDER_SERVICE_NAME:'growbhaya-stage-v2',
  RENDER_GIT_BRANCH:'feature/isolated-v2-stage',RENDER_EXTERNAL_URL:origin,CLIENT_URL:origin,
  RENDER_GIT_COMMIT:sha,PILOT_APPROVED_REVISION:sha}))
let cookie=''
const request=(url,options={})=>{
  assert.equal(new URL(url).origin,origin)
  return fetch(url,{signal:AbortSignal.timeout(75000),...options,redirect:'manual',
    headers:{...options.headers,...(cookie?{cookie}:{})}})
}
const call=async(path,status,body,token,method=body?'POST':'GET')=>{
  const r=await request(origin+path,{method,headers:{Origin:origin,
    ...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined})
  assert.equal(r.status,status,path+' returned '+r.status)
  return r.headers.get('content-type')?.includes('application/json')?r.json():null
}
const ready=await call('/api/health/ready',200)
assert(ready.pilotStaging && ready.revision===sha)
await call('/api/site',401)
await call('/_stage/profile',401,{profile:'store'})
const code=readFileSync(0,'utf8').trim()
async function unlock(){
const opened=await request(origin+'/_stage/open',{method:'POST',headers:{Origin:origin},
  body:new URLSearchParams({code})})
assert.equal(opened.status,303)
const raw=opened.headers.get('set-cookie')||''
for(const flag of ['Secure','HttpOnly','SameSite=Strict'])assert(raw.includes(flag))
return raw.split(';')[0]
}
await call('/_stage/checks',401)
cookie=await unlock()
await checkStage(origin,origin,sha,request)
console.log('PASS locked preview, seven frontend routes, matching revision, readiness, site data, allowed and rejected origins')
await call('/api/subscriptions/webhook',403,{})
await call('/api/auth/mobile/first/send',403,{})
await call('/api/experience/entry/preview',403,{})
await call('/api/experience/simple/action-design',403,{})
await call('/_stage/profile',400,{profile:'admin'})
const accounts={}
for(const profile of ['store','website','web','team']){
  const credentials=await call('/_stage/profile',200,{profile})
  assert(credentials.email.endsWith('@example.invalid'))
  const {data}=await call('/api/auth/login',200,credentials)
  assert.equal(data.user.workspaceRole,'owner')
  const me=await call('/api/auth/me',200,null,data.token)
  assert.equal(me.data.workspace.id,data.workspace.id)
  accounts[profile]=data
}
assert.equal(new Set(Object.values(accounts).map(x=>x.workspace.id)).size,4)
console.log('PASS four separate owners, password login and authenticated identity')
const confirm='/api/experience/simple/confirm'
for(const profile of ['store','website']){
  const {token}=accounts[profile]
  const other=accounts[profile==='store'?'website':'store'].token
  const offer=profile==='store'?'Notebooks and pencils':'Portrait photography'
  const setup={name:'Review '+profile,language:'en',city:'Jaipur',approved:true,startWith:profile,
    category:offer,offer,...(profile==='website'?{firstIndustry:'portfolio',preferredDesign:'Modern'}:{})}
  await call(confirm,400,{...setup,approved:false},token)
  const {businessId}=await call(confirm,201,setup,token)
  assert.equal((await call(confirm,200,setup,token)).businessId,businessId)
  const base='/api/presence/manage/'+businessId
  const quotes=base+'/estimates'
  await call(quotes,404,null,other)
  await call(quotes+'/assist',403,{},token)
  const ledger=await call(quotes,200,null,token)
  assert(ledger.rehearsal&&!ledger.assistant)
  const quote={source:'Offline',request:crypto.randomUUID(),nextDate:ledger.day,validUntil:ledger.day,
    items:[{description:offer,unitMinor:125050,quantity:2}]}
  const saved=await call(quotes,201,quote,token)
  assert.equal((await call(quotes,200,quote,token)).id,saved.id)
  const row=(await call(quotes,200,null,token)).rows[0]
  assert.equal(row.totalMinor,250100)
  await call(quotes+'/change',404,{id:row._id,revision:row.revision,action:'sent'},other)
  assert.equal((await call('/api/subscriptions/plan-question',200,null,token)).sandbox,true)
  await call(base,404,null,other)
  await call(base,403,{action:'publish',ownerApproved:true},token,'PUT')
  await call(base+'/market',403,{action:'share'},token,'PUT')
  const home=await call(base+'/today?summary=1',200,null,token)
  assert.equal(home.home.startWith,profile)
  if(profile==='website'){
    const {simpleSetup}= (await call('/api/auth/me',200,null,token)).data.workspace
    assert.equal(simpleSetup.channel,'website')
    assert(!simpleSetup.orders&&!simpleSetup.market&&!simpleSetup.siteToStore&&!home.home.commerce)
    await call(base+'/market',404,null,token)
  }
  if(profile==='store'){
    const catalogue=await call(base+'/market',200,null,token)
    assert(catalogue.draft.items.length>0 && !catalogue.live)
    const update={action:'save',draft:catalogue.draft,revision:0}
    await call(base+'/market',200,update,token,'PUT')
    await call(base+'/market',409,update,token,'PUT')
  }
}
console.log('PASS publishing and sharing blocked, website-only navigation settings, catalogue separation')
console.log('PASS approval required, store and website setup, safe retries, workspace isolation, private catalogue save and stale revision rejection')
console.log('PASS isolated quote drafts, idempotency, sandbox help, cross-account writes rejected, model calls blocked')
const ownerSession=cookie
const savedCredentials=await call('/_stage/profile',200,{profile:'store'})
const evidence=await call('/_stage/checks',200)
assert.equal(evidence.revision,sha)
assert(evidence.checks.store.saved&&evidence.checks.website.confirmed)
assert(!evidence.checks.store.reopened&&!evidence.checks.website.saved)
assert(!JSON.stringify(evidence).includes(savedCredentials.email))
cookie=''
cookie=await unlock()
assert.deepEqual((await call('/_stage/checks',200)).checks,{})
await call('/api/auth/login',401,savedCredentials)
await call('/api/auth/me',401,null,accounts.store.token)
await call('/_stage/close',303,{})
cookie=ownerSession
await call('/api/auth/me',200,null,accounts.store.token)
console.log('PASS independent review milestones and rejected cross-session bearer and credential reuse')
for(const {token} of Object.values(accounts)){
  await call('/api/auth/logout-all',200,{},token)
  await call('/api/auth/me',401,null,token)
}
await call('/_stage/close',303,{})
await call('/api/site',401)
console.log('PASS external actions blocked, four sessions revoked, locked review cookie invalidated')
