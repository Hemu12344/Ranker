import test from 'node:test'
import assert from 'node:assert/strict'
import {decideAccount,verifyIdentity,googleChallenge,googleSession} from '../src/controllers/google.js'
import mongoose from 'mongoose'
import User from '../src/models/user.js'
import Workspace from '../src/models/workspace.js'
import {OAuth2Client} from 'google-auth-library'

const claims={aud:'client',iss:'https://accounts.google.com',email_verified:true,
  email:'Demo@Gmail.com',name:'Test owner',sub:'google-user',nonce:'a'.repeat(64),exp:Date.now()/1000+300}
const verifier=patch=>({verifyIdToken:async({audience,idToken})=>{
  assert.equal(audience,'client')
  assert.equal(idToken,'credential')
  return {getPayload:()=>({...claims,...patch})}
}})
const verify=patch=>verifyIdentity('credential','client',verifier(patch))
const identity=await verify({})
const user={email:identity.email,status:'active',comparePassword:async v=>v==='valid-password'}
test('Google registration requires explicit signup and a verified domain',async()=>{
  assert.equal(identity.email,'demo@gmail.com')
  assert.equal(await decideAccount(identity,null,true),'create')
  await assert.rejects(decideAccount(identity,null,false),{status:404})
  await assert.rejects(decideAccount(await verify({email:'test@example.org'}),null,true),{status:403})
  assert.equal(await decideAccount(await verify({email:'demo@example.org',hd:'example.org'}),null,true),'create')
})
for(const patch of [{aud:'other'},{iss:'unknown'},{email_verified:false},{nonce:''},{exp:1},{sub:''}]){
  test('Reject invalid Google claim '+Object.keys(patch)[0],()=>assert.rejects(verify(patch),{status:401}))
}
test('Reject failed Google verification and missing configuration',async()=>{
  await assert.rejects(verifyIdentity('x','client',{verifyIdToken:async()=>{throw Error()}}),{status:401})
  await assert.rejects(verifyIdentity('x',''),{status:503})
})
test('Email alone cannot link a Google account',async()=>{
  await assert.rejects(decideAccount(identity,user,true),{code:'CONFIRM_LINK'})
  await assert.rejects(decideAccount(identity,user,false,'wrong'),{status:401})
  assert.equal(await decideAccount(identity,user,false,'valid-password'),'link')
})
test('Enforce account and subject boundaries',async()=>{
  const linked={...user,googleSubject:identity.subject}
  assert.equal(await decideAccount(identity,linked,false),'login')
  await assert.rejects(decideAccount(identity,{...linked,status:'suspended'},true),{status:403})
  await assert.rejects(decideAccount(identity,{...linked,email:'changed@example.org'},false),{status:403})
  await assert.rejects(decideAccount(identity,{...linked,googleSubject:'other'},true,'valid-password'),{status:409})
})
test('No Google config keeps email-only mode',async()=>{
  const old=process.env.GOOGLE_CLIENT_ID
  try{
    delete process.env.GOOGLE_CLIENT_ID
    let result
    await googleChallenge({},{set(){},json(v){result=v}})
    assert.deepEqual(result,{enabled:false})
  }finally{if(old!==undefined)process.env.GOOGLE_CLIENT_ID=old}
})
test('Google signup saves trial owner once, replay is rejected',async t=>{
  const previous={...process.env}
  process.env.GOOGLE_CLIENT_ID='client'
  process.env.JWT_SECRET='unit-test-fixture'.repeat(3)
  t.after(()=>{for(const k of ['JWT_SECRET','GOOGLE_CLIENT_ID']){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]}})
  t.mock.method(OAuth2Client.prototype,'verifyIdToken',verifier({}).verifyIdToken)
  t.mock.method(mongoose.connection,'transaction',async fn=>fn({}))
  const Challenge=mongoose.model('GoogleChallenge')
  let used=false,owner,workspace
  t.mock.method(Challenge,'exists',async()=>!used)
  t.mock.method(Challenge,'findOneAndDelete',async q=>{
    assert.equal(q._id,claims.nonce)
    assert.ok(q.expires.$gt instanceof Date)
    used=true
    return {}
  })
  t.mock.method(User,'findOne',()=>({select:async()=>null}))
  t.mock.method(User.prototype,'save',async function(){owner=this;await this.validate()})
  t.mock.method(Workspace.prototype,'save',async function(){workspace=this;await this.validate()})
  const res={set(){},status(v){this.value=v;return this},json(v){this.body=v}}
  const req={body:{credential:'credential'}}
  await googleSession(true)(req,res)
  assert.equal(res.value,201)
  assert.ok(res.body.data.token)
  assert.equal(owner.emailVerified,true)
  assert.equal(owner.googleSubject,claims.sub)
  assert.equal(owner.memberships[0].role,'owner')
  assert.equal(String(workspace.owner),String(owner._id))
  assert.equal(workspace.plan,'trial')
  await googleSession(true)(req,res)
  assert.equal(res.value,401)
})
