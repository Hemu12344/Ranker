import test from 'node:test'
import assert from 'node:assert/strict'
import {marketText,paise,websiteList} from '../src/simple/marketText.mjs'
test('The listing keeps missing prices distinct from invalid or free amounts',()=>{
  assert.equal(paise(''),null)
  assert.equal(paise('35.50'),3550)
  assert.equal(paise('३५.५०'),3550)
  assert.equal(paise('0.01'),1)
  for(const bad of ['+1','0','-10','1e3','1.111','1000001'])assert.ok(Number.isNaN(paise(bad)))
})
test('Every store prompt has Hindi, English and Hinglish copy',()=>{
  for(const language of ['hi','en','hinglish'])for(const value of Object.values(marketText(language)))assert.ok(value)
})

test('Website preview copies only approved names and formatted prices within the site limit',()=>{
  const items=Array.from({length:25},(_,i)=>({name:'Chai '+i,price:i===0?null:i*3550}))
  const result=websiteList({items,city:'Agra',name:'Other',website:{commerce:{mode:'online'}}})
  assert.deepEqual(Object.keys(result),['catalogue','prices'])
  assert.equal(result.catalogue.length,20)
  assert.equal(result.catalogue[19],'Chai 19')
  assert.deepEqual(result.prices.slice(0,3),['','₹35.50','₹71'])
  assert.equal(items.length,25)
})

import {spokenDesign,studioProfile} from '../src/simple/studio.mjs'
import {library} from '../src/simple/styles.mjs'
test('One voice edit at a time, including the order of AI suggestions',()=>{
  const options=library('food',true)
  const picks=[4,8,0]
  assert.equal(spokenDesign('दूसरा डिज़ाइन',options,picks,0),8)
  assert.equal(spokenDesign('teesra',options,picks,4),0)
  assert.equal(spokenDesign('first look',options,picks,0),4)
  const green=spokenDesign('हरा रंग',options,picks,1)
  assert.equal(options[green].theme,'Forest')
  assert.equal(options[green].design,options[1].design)
  for(const words of ['publish blue','green or purple','save second design','मत बदलो हरा','खरीदें'])
    assert.equal(spokenDesign(words,options,picks,0),null)
})
test('Upgrading a trial draft prepares a private multi-page preview and keeps selected products and prices',()=>{
  const p={catalogue:['Tea'],prices:['₹15']}
  const choices=['gallery','booking']
  const trial=studioProfile(p,{plan:'trial',finishes:['classic']},'hi','classic',choices)
  assert.equal(trial.website,undefined)
  const starter=studioProfile(trial,{plan:'starter',finishes:['classic']},'hi','signature',choices)
  assert.ok(starter.website.enabled&&!starter.website.gallery&&!starter.website.booking&&!starter.website.finish)
  const max=studioProfile(trial,{plan:'agency',finishes:['classic','signature']},'hi','signature',choices)
  assert.ok(max.website.gallery&&max.website.booking)
  assert.equal(max.website.finish,'signature')
  assert.deepEqual(max.prices,['₹15'])
  assert.equal(max.website.commerce,undefined)
  assert.equal(p.website,undefined)
})
