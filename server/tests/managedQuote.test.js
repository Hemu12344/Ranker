import test from 'node:test'
import assert from 'node:assert/strict'
import {addresses,annualPrice,quoteTerms} from '../src/services/managedQuote.js'
import {quoteEnabled} from '../src/config/merchantPilot.js'
const page={slug:'c'.repeat(24),revision:12,draft:{name:'Asha Kirana',location:'Mathura'}}
test('sandbox quotes are never enabled in production, even with a configured workspace',()=>{
 const id='d'.repeat(24)
 const env={MANAGED_QUOTE_WORKSPACES:id}
 assert.ok(!quoteEnabled(id,{...env,NODE_ENV:'production'}))
 assert.ok(!quoteEnabled(id,env))
 assert.ok(quoteEnabled(id,{...env,NODE_ENV:'staging'}))
 assert.ok(!quoteEnabled(id,{NODE_ENV:'staging',MANAGED_QUOTE_WORKSPACES:'*'}))
})
test('suggestions use reserved names, allow merchant links and never imply a real registration',()=>{
 const options=addresses(page)
 assert.deepEqual(options,['/p/'+page.slug,'ashakirana.test','ashakirana-mathura.test','my-ashakirana.test'])
 for(const name of addresses({...page,draft:{name:'आशा',location:'दिल्ली'}}).slice(1))assert.match(name,/^[a-z0-9-]+\.test$/)
 const {customer}=quoteTerms(page,options[1],'trial')
 assert.equal(customer.sandbox,true)
 assert.equal(customer.revision,12)
 assert.equal(customer.year.totalMinor,543508)
 assert.equal(customer.renewal.totalMinor,464684)
 assert.equal(customer.autoRenew,false)
 const store=quoteTerms({...page,draft:{...page.draft,website:{enabled:true,commerce:{mode:'manual'}}}},options[1],'growth')
 assert.equal(store.customer.year.totalMinor,777502)
 assert.equal(store.customer.renewal.totalMinor,636256)
 assert.equal(store.internal.year.contribution,197672)
})
test('gross, net, reserve and contribution reconcile in paise for all eight scenarios',()=>{
 for(const custom of [false,true])for(const store of [false,true])for(const renewal of [false,true]){
  const {customer:p,internal:i}=annualPrice({custom,store,renewal})
  const sum=rows=>Object.values(rows).reduce((a,b)=>a+b,0)
  assert.equal(sum(p.lines),p.netMinor)
  assert.equal(p.netMinor+p.taxMinor,p.totalMinor)
  assert.equal(i.contribution+sum(i.cost)+i.reserve,p.netMinor)
  assert.ok(i.contribution*10000>=p.netMinor*i.targetBps)
  assert.equal(p.lines.domain===0,!custom)
  assert.equal(p.lines.setup===0,renewal)
  assert.equal(i.reserve,Math.ceil(p.totalMinor*336/10000))
 }
})
