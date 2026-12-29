import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeWebsiteDraft} from '../src/services/websiteDraft.js'
const input={headline:'Fresh store',tagline:'Illustrative catalogue',cta:'Ask us',aboutTitle:'About',design:'Elegant',theme:'Forest'}
test('website draft normalizes bounded text, JSON fences and partial invalid advanced entries',()=>{
 const result=normalizeWebsiteDraft('\x60\x60\x60json\n'+JSON.stringify({...input,tagline:'x'.repeat(300),about:'Demo store',services:[{name:'Rice',description:'Sample product'},{name:'Not offered',description:'Ignore'},{name:'Rice',description:'Duplicate'}],faq:[{question:'Is this a demo?',answer:'Yes'},{question:'Incomplete',answer:''}]})+'\n\x60\x60\x60',{offerings:['Rice'],advanced:true})
 assert.equal(result.tagline.length,240)
 assert.deepEqual(result.services,[{name:'Rice',description:'Sample product'}])
 assert.deepEqual(result.faq,[{question:'Is this a demo?',answer:'Yes'}])
 assert.ok(result.warnings.length)
})
test('malformed mandatory fields rejected while absent advanced data is not fabricated',()=>{
 assert.throws(()=>normalizeWebsiteDraft('not JSON'))
 assert.throws(()=>normalizeWebsiteDraft(JSON.stringify({...input,headline:''})))
 const result=normalizeWebsiteDraft(JSON.stringify(input),{advanced:true})
 assert.equal(result.about,undefined)
 assert.equal(result.services,undefined)
 assert.equal(result.faq,undefined)
 assert.ok(result.warnings.length)
})
