import test from 'node:test'
import assert from 'node:assert/strict'
import { guideTopics,guideAnswer,translate } from '../src/helpGuide.mjs'
const items=[{id:'search',label:'Search rankings',to:'/dashboard/search'},{id:'settings',label:'Account',to:'/dashboard/settings'}]
test('guide only links to features visible to the current workspace role',()=>{
 assert.ok(!guideTopics(items,'en').some(t=>t.id==='site'))
 assert.ok(guideAnswer('website',items,'en').links.length===0)
 assert.equal(guideAnswer('Google ranking',items,'en').links[0].id,'search')
})
test('Hindi guide and navigation use real translated labels',()=>{
 assert.equal(translate('Overview','hi'),'अवलोकन')
 assert.equal(guideAnswer('रैंकिंग',items,'hi').links[0].id,'search')
 assert.match(guideAnswer('रैंकिंग',items,'hi').text,/वेबसाइट/)
})
