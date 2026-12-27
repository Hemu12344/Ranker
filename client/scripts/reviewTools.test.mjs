import test from 'node:test'
import assert from 'node:assert/strict'
import {invite,draftReply,languages,metrics} from '../src/reviewTools.mjs'
test('empty inbox has no artificial rating',()=>assert.equal(metrics([]).avg,'—'))
test('weighted average and open cases use all counts',()=>{
 const data=metrics([{_id:{rating:1,status:'New',topic:'Pricing'},n:2},{_id:{rating:5,status:'Resolved',topic:'Quality'},n:3},{_id:{rating:2,status:'Resolved',topic:'Timing'},n:1}])
 assert.equal(data.avg,'3.2');assert.equal(data.open,2);assert.deepEqual(data.focus,['Pricing',2])
})
test('all languages support invitations without rating incentives',()=>{
 for(const lang of languages)assert.match(invite('Test','/feedback/abc',lang),/Test.*\n\/feedback\/abc/)
})
test('reply drafts never include phone or original private message',()=>{
 for(const lang of languages)for(const rating of [1,3,5]){
 const s=draftReply('Store',{topic:'Service',rating,phone:'123456789',message:'secret'},lang)
 assert.doesNotMatch(s,/123456789|secret|undefined/)
 }
})
