import test from 'node:test'
import assert from 'node:assert/strict'
import {conversation,digits,spokenIntent} from '../src/simple/entryConversation.mjs'
import {accessLanguage,localizedFeedback} from '../src/simple/accessLanguage.mjs'
import {emptyDraft,readDraft} from '../src/simple/draft.mjs'
import {businessKind} from '../src/simple/styles.mjs'

test('All account prompts have Hindi, Hinglish and English copy',()=>{
  for(const group of [conversation,accessLanguage]){
    const copies=['en','hi','hinglish'].map(group)
    for(const key of Object.keys(copies[0])){
      assert.ok(copies.every(dict=>dict[key]?.trim()))
      assert.match(copies[1][key],/[\u0900-\u097f]/)
    }
  }
  assert.equal(digits('१२३४५६'),'123456')
  assert.equal(localizedFeedback({title:'Code not accepted'},'hi').message,'कोड जाँचें और फिर से कोशिश करें।')
})

test('Spoken intent matches a single journey and ignores private numbers',()=>{
  assert.equal(spokenIntent('मेरी किराना दुकान है'),'local')
  assert.equal(spokenIntent('mujhe SEO karwana hai'),'web')
  assert.equal(spokenIntent('I look after multiple clients'),'team')
  assert.equal(spokenIntent('दुकान १२३४५६'),null)
  assert.equal(spokenIntent('hello'),null)
  assert.equal(businessKind('कॉफ़ी और चाय'),'food')
})

test('Resume only known design preferences in a device draft',()=>{
  const previous=emptyDraft('hi')
  const raw={...previous,until:200,siteChoices:['orders','publish','gallery','orders']}
  assert.deepEqual(readDraft(JSON.stringify(raw),previous,100).siteChoices,['gallery','orders'])
  assert.equal(readDraft(JSON.stringify(raw),previous,201),previous)
})
