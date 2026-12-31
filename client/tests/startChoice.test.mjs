import test from 'node:test'
import assert from 'node:assert/strict'
import {initialChoice,readChoice,publicRollout,setupSuggestion} from '../src/simple/startChoice.mjs'
import {entryLink,registrationDestination} from '../src/simple/entryDraft.mjs'
import {registrationCopy} from '../src/src/pages/registrationCopy.mjs'

test('public UI defaults on with explicit per-build rollback',()=>{
  for(const flag of [undefined,'','true'])assert.equal(publicRollout(flag),true)
  for(const flag of ['false','0','yes'])assert.equal(publicRollout(flag),false)
})
test('public intent overrides device language only as a validated pair',()=>{
  assert.deepEqual(initialChoice('', 'hi-IN'),{intent:'local',language:'hi'})
  assert.deepEqual(initialChoice('?start=team&lang=en','hi'),{intent:'team',language:'en'})
  for(const raw of ['?start=owner&lang=en','?start=web&lang=__proto__','?start=team&lang=','?lang=hi']){
    assert.equal(readChoice(raw),null)
    assert.deepEqual(initialChoice(raw,'en-GB'),{intent:'local',language:'en'})
  }
})
test('signup keeps all nine language and business combinations without propagating query data',()=>{
  for(const intent of ['local','web','team'])for(const language of ['en','hi','hinglish']){
    const qs='?start='+intent+'&lang='+language
    const choice=readChoice(qs+'&plan=agency&token=discard&role=admin')
    const labels=registrationCopy(choice)
    assert.equal(labels.journey.length,5)
    assert.ok(Object.values(labels).every(x=>x?.length))
    assert.equal(entryLink('/login?mode=register',choice.intent,choice.language),'/login?mode=register&'+qs.slice(1))
    assert.equal(registrationDestination(qs+'&plan=agency&token=discard&role=admin'),'/onboarding'+qs)
  }
})
test('deferring signup keeps a supported language without copying any other query',()=>{
  assert.equal(registrationDestination('?lang=hi&token=discard'),'/onboarding?lang=hi')
  assert.equal(registrationDestination('?start=owner&lang=en'),'/onboarding')
  assert.deepEqual(setupSuggestion('?lang=hinglish',true),{language:'hinglish'})
})
test('standard setup gets editable suggestions only for a pending owner',()=>{
  const qs='?start=web&lang=hinglish&plan=enterprise'
  assert.deepEqual(setupSuggestion(qs,false),{})
  assert.deepEqual(setupSuggestion(qs,true),{businessType:'medium',language:'hinglish',goal:'visibility'})
  assert.deepEqual(setupSuggestion('?start=team&lang=hi',true),{businessType:'agency',language:'hi',goal:'customers'})
  assert.deepEqual(setupSuggestion('?start=owner&lang=en',true),{})
})
