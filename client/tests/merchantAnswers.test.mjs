import test from 'node:test'
import assert from 'node:assert/strict'
import {spokenIntent} from '../src/simple/entryConversation.mjs'
import {addProducts,finalSpeech} from '../src/simple/merchantAnswers.mjs'
import {identifier} from '../src/simple/loginIdentifier.mjs'

test('Voice sends shop and wholesale to the same journey across languages',()=>{
  for(const text of ['wholesaler','थोक का व्यापारी','होलसेल','Meri dukaan hai','pehla option','new business']){
    assert.equal(spokenIntent(text),'local')
  }
  assert.equal(spokenIntent('मेरी वेबसाइट है'),'web')
  assert.equal(spokenIntent('second option'),'web')
  assert.equal(spokenIntent('मेरी एजेंसी है'),'team')
  for(const text of ['shop or agency','wholesale ९८७६','client@example.org','hello'])assert.equal(spokenIntent(text),null)
})

test('Use final recognition, preserve low confidence and ignore replaced hypotheses',()=>{
  const draft=Object.assign([{transcript:'shop'}],{isFinal:false})
  assert.equal(finalSpeech({results:[draft]}),null)
  assert.deepEqual(finalSpeech({results:[draft,[{transcript:'team',confidence:.2}]]}),{text:'team',uncertain:true})
  assert.equal(finalSpeech({resultIndex:1,results:[draft,[{transcript:'tea'}],[{transcript:'milk'}]]},', ').text,'tea, milk')
})

test('Separate dictations append in order, deduplicate and refuse sensitive or oversized input intact',()=>{
  const first=addProducts([],'चाय और समोसा, Milk')
  const next=addProducts(first.items,'milk aur Biscuits and चाय')
  assert.deepEqual(next.items,['चाय','समोसा','Milk','Biscuits'])
  assert.deepEqual(addProducts(next.items,'Tea, 9000000000'),{error:'sensitive'})
  assert.deepEqual(addProducts(next.items,'A'.repeat(180)),{error:'listFull'})
  assert.deepEqual(first.items,['चाय','समोसा','Milk'])
})

test('One login field accepts Indian numbers and email without coercing malformed identifiers',()=>{
  for(const id of ['+91 ९००००००००१','90000-00001','09000000001','919000000001']){
    assert.deepEqual(identifier(id),{phone:'9000000001'})
  }
  assert.deepEqual(identifier(' OWNER@Example.IN '),{email:'owner@example.in'})
  for(const id of ['7','+1 9000000001','0101010101','a@b','user@x.in @foo','mobile:1234',null])assert.equal(identifier(id),null)
})
