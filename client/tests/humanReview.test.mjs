import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,roleExamples} from '../src/landing/reviewExamples.mjs'

function translated(labels){
  assert.equal(labels.length,3)
  for(const label of labels)assert.ok(label.trim())
}

for(const intent of ['local','web','team']){
  test(`${intent} pairs each model with a human decision in all three languages`,()=>{
    const frames=roleExamples(intent)
    assert.equal(frames.length,8)
    const models=new Set()
    for(let i=0;i<frames.length;i+=2){
      const draft=frames[i],review=frames[i+1]
      assert.equal(draft.role,'model')
      models.add(draft.model)
      assert.equal(review.role,'human')
      for(const labels of [draft.accent,review.heading,review.accent])translated(labels)
    }
    assert.deepEqual([...models],['Gemini','ChatGPT','Claude','Perplexity'])
    assert.ok(models.has(cases[intent].model))
  })
  test(`${intent} has a different current value, suggestion and two edits in each language`,()=>{
    const {title,owner,prompt,consequence,edit,before,choices}=cases[intent]
    for(const labels of [title,owner,prompt,consequence,edit,before,...choices])translated(labels)
    for(let lang=0;lang<3;lang++){
      assert.equal(new Set([before,...choices].map(line=>line[lang])).size,4)
    }
  })
}
