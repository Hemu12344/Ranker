import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import mongoose from 'mongoose'
import {quoteTerms} from '../src/services/managedQuote.js'
import {testAdapters,rehearse,reverseTestLaunch} from '../src/services/managedRehearsal.js'
import PlatformAudit from '../src/models/PlatformAudit.js'

assert.equal(process.env.NODE_ENV,'test')
process.env.MANAGED_QUOTE_WORKSPACES=process.env.MANAGED_LAUNCH_WORKSPACES='*'
const id=()=>new mongoose.Types.ObjectId()
const example=i=>{
  const user={_id:id()},workspaceId=id()
  const req={workspaceId,user,pageScope:{workspaceId,businessId:id()}}
  const terms=quoteTerms({revision:1,draft:{}},'pilot-'+i+'.test','trial')
  const quote={id:randomUUID(),state:'approved',revision:1,decidedBy:user._id,expiresAt:new Date(Date.now()+900000),terms}
  return {req,quote}
}
const run=({req,quote},adapters)=>mongoose.connection.transaction(s=>rehearse(req,s,quote,adapters))
const cancel=({req})=>mongoose.connection.transaction(s=>reverseTestLaunch(req,s,1))
await mongoose.connect('mongodb://127.0.0.1:27017/launch_'+randomUUID()+'?replicaSet=rs0')
try{
  const Lease=mongoose.model('TestAddressLease')
  const Receipt=mongoose.model('TestLaunchReceipt')
  await Promise.all([Lease.init(),Receipt.init(),PlatformAudit.init()])
  const stores=Array.from({length:20},(_,i)=>example(i))
  const receipts=await Promise.all(stores.map(store=>run(store)))
  for(const [i,result] of receipts.entries())assert.equal(result.rehearsal.receipt,stores[i].quote.id)
  assert.equal(await Lease.countDocuments(),20)
  assert.equal(await Receipt.countDocuments(),20)
  assert.equal(await PlatformAudit.countDocuments({action:'test_launch_reserved'}),20)
  const sameName=example(0)
  assert.equal(await run(sameName),null)
  await cancel(sameName)
  assert.equal(await Lease.countDocuments(),20)
  await cancel(stores[0])
  assert.equal(await Lease.countDocuments(),19)
  for(const adapter of [
    {authority:()=>false},
    {checkout:event=>testAdapters.checkout({...event,amountMinor:1})},
    {checkout:event=>testAdapters.checkout({...event,workspace:String(id())})},
    {checkout:event=>({...testAdapters.checkout(event),signature:Buffer.alloc(32)})},
  ])assert.equal(await run(sameName,{...testAdapters,...adapter}),null)
  for(const step of ['dns','hosting']){
    await assert.rejects(run(sameName,{...testAdapters,[step]:()=>false}),{status:409})
    assert.equal(await Lease.countDocuments(),19)
    assert.equal(await Receipt.countDocuments(),20)
  }
  const retry=await run(sameName)
  assert.equal(retry.rehearsal.state,'reserved')
  assert.equal(await Lease.countDocuments(),20)
  assert.equal(await Receipt.countDocuments({state:'reserved'}),20)
  console.log('PASS: 20 parallel private test launches, conflicting names, authority, invalid signatures and amounts, partial failure, rollback and retry')
}finally{
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
