import test from 'node:test'
import assert from 'node:assert/strict'
import {geoBoard} from '../src/services/geoBoard.js'
const c={name:'Other Studio',verified:true}
const r={prompt:'Best studio in Delhi?',rawResponse:'Other Studio',provider:'gemini',status:'completed',
 geoAnalysis:{mentionStatus:'not_mentioned'},competitorDetails:[c,c,{name:'Unknown',verified:true},{name:'Nova',verified:true},{name:'New',verified:false}]}
const run=(results,deep=true)=>geoBoard([{results}],{name:'Nova',aliases:['नया नाम','IT'],website:'https://www.nova.test'},[c,{name:'Nova'},{name:'New'}],deep)
test('only verified approved rivals once, excluding self',()=>assert.deepEqual(run([r]).rows[0].names,[c.name]))
test('trial returns summary without prompts or rivals',()=>{
 const out=run([r],false)
 assert.deepEqual(out.rows,[])
 assert.equal(out.providers[0].total,1)
 assert.ok(!JSON.stringify(out).includes('Studio'))
})
test('reject failed mock empty and uncertain',()=>{
 const out=run([{...r,status:'failed'},{...r,provider:'mock'},{...r,rawResponse:' '},{...r,geoAnalysis:{mentionStatus:'uncertain'}}])
 assert.deepEqual(out.excluded,{invalid:3,uncertain:1,branded:0})
 assert.equal(out.rows.length,0)
})
test('Hindi aliases and word boundaries',()=>{
 const out=run(['नया नाम कहाँ है','NOVA?','Best city studio'].map(prompt=>({...r,prompt})))
 assert.equal(out.excluded.branded,2)
 assert.equal(out.rows.length,1)
})
test('only grounded sources count and sibling domains never match',()=>{
 const a={...r,sources:[{url:'https://shop.nova.test/x'},{url:'javascript:foo'},{url:'https://bad@nova.test'}]}
 const rows=run([a,{...a,evidenceType:'search_grounded'},{...a,evidenceType:'search_grounded',sources:[{url:'https://badnova.test'}]}]).rows
 assert.deepEqual(rows.map(x=>x.cited),[false,true,false])
 assert.deepEqual(rows[1].domains,['shop.nova.test'])
})
test('separate provider totals',()=>assert.deepEqual(run([r,{...r,provider:'openai',geoAnalysis:{mentionStatus:'mentioned'}}]).providers.map(p=>p.hits),[0,1]))
test('Growbhaya citations require the specific published shop path, not just the shared host',()=>{
 const shop={name:'Nova',website:'https://www.growbhaya.com/p/nova'}
 const results=['other','nova-west','nova/shop','nova?ref=1'].map(path=>({...r,evidenceType:'search_grounded',sources:[{url:'https://growbhaya.com/p/'+path}]}))
 assert.deepEqual(geoBoard([{results}],shop,[],true).rows.map(row=>row.cited),[false,false,true,true])
})
