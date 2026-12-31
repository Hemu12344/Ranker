import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectAddress,publicLabel,compareMentions} from '../src/landing/freeTools.mjs'
import {readPreference} from '../src/landing/preferences.mjs'

test('Public names allow Hindi and Hinglish while excluding credentials and ID-like numbers',()=>{
  assert.equal(publicLabel('  आशा  बेकरी  '),'आशा बेकरी')
  assert.equal(publicLabel('Asha Ki Dukaan'),'Asha Ki Dukaan')
  for(const text of ['','A','9'.repeat(10),'x'.repeat(61),'Test <em>','user@example.com','https://test.tld','token=secret','ID '+'१'.repeat(9),'store\nname'])assert.equal(publicLabel(text),'')
})

test('Address checks describe the typed URL without inferring HTTPS support',()=>{
  assert.deepEqual(inspectAddress('www.meera.in/blue-pottery'),{host:'www.meera.in',path:'/blue-pottery',title:'Blue pottery | Meera',secure:null,depth:1,clean:true,brief:true})
  assert.equal(inspectAddress('HTTP://Meera.in/Shop_One/').secure,false)
  assert.equal(inspectAddress('HTTP://Meera.in/Shop_One/').clean,false)
  assert.equal(inspectAddress('https://meera.in/मिट्टी').secure,true)
})

test('Private or malformed links are refused by the public URL tool',()=>{
  for(const text of ['','127.0.0.1','localhost','a.local','a.test','a.com?token=x','a.com/#data','https://a.com/reset/abc','mailto:abc','file:///a.com','https://name:pass@host.com','a.com/private%40name','a.com/invalid%','a.com/%3C','a.com:8080','bad url.com','a.com/'+('a'.repeat(205))]){
    assert.equal(inspectAddress(text),null,text)
  }
})

test('Compare mentions in the same answer set, including overlapping mentions',()=>{
  assert.deepEqual(compareMentions('20','12','8'),{client:60,rival:40,gap:20})
  assert.deepEqual(compareMentions('3','2','3'),{client:66.7,rival:100,gap:-33.3})
  assert.equal(compareMentions('10','0','0').gap,0)
  for(const values of [['0','1','2'],['1','2','0'],['4','-1','1'],['8','','1'],['4','1.5','1'],['1e2','1','2']])assert.equal(compareMentions(...values),null)
})

test('Remember only validated public intent and language pairs with explicit consent',()=>{
  assert.deepEqual(readPreference('some=x; gb_landing_v1=essential'),{remember:false})
  assert.deepEqual(readPreference('other=x; gb_landing_v1=local.hi; session=y'),{remember:true,choice:{intent:'local',language:'hi'}})
  for(const v of ['','gb_landing_v1=local.hi.owner','gb_landing_v1=team.zz','gb_landing_v1=admin.en','other_gb_landing_v1=web.en'])assert.equal(readPreference(v),null)
})
