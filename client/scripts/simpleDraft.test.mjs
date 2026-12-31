import {test} from 'node:test'
import assert from 'node:assert/strict'
import {draftKey,emptyDraft,validDetails,readDraft} from '../src/simple/draft.mjs'
import {labels} from '../src/simple/copy.mjs'

test('device locale, saved choices, and all three translation sets',()=>{
  assert.equal(emptyDraft(undefined,'hi-IN').language,'hi')
  assert.equal(emptyDraft('hinglish','hi').language,'hinglish')
  assert.equal(emptyDraft(null,'fr').language,'en')
  for (const lang of ['en','hi','hinglish']) assert.ok(Object.values(labels(lang)).every(Boolean))
})
test('workspace and account scope, bounded resume and no injected approval',()=>{
  const key=draftKey('a','b')
  assert.notEqual(key,draftKey('a','c'))
  assert.notEqual(key,draftKey('c','b'))
  assert.equal(draftKey(null,'a'),null)
  const empty=emptyDraft()
  const data={...empty,name:'सखी',city:'मथुरा',offer:'चाय',category:'चाय',step:'review'}
  const raw=JSON.stringify({...data,until:100,approved:true,workspaceId:'other'})
  assert.deepEqual(readDraft(raw,empty,99),data)
  assert.equal(readDraft(raw,empty,100),empty)
  assert.equal(readDraft('{',empty),empty)
  assert.equal(readDraft(JSON.stringify({...data,until:100,city:''}),empty,1).step,'details')
  assert.equal(validDetails({...data,city:'281001'}),false)
})
test('earlier drafts still work and edits survive without retaining private numbers',()=>{
 const empty=emptyDraft('hi')
 const draft={...empty,until:100,name:'Test',city:'Pune',offer:'Bread',category:'Bakery',about:'Local bread',step:'review'}
 const read=about=>readDraft(JSON.stringify({...draft,about}),empty,1)
 assert.equal(read(undefined).about,'')
 assert.equal(read('Local bread').about,'Local bread')
 assert.equal(read('1234 5678 9012'),empty)
 assert.equal(read('a'.repeat(501)),empty)
})
