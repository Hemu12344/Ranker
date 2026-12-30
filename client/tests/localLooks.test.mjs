import {test} from 'node:test'
import assert from 'node:assert/strict'
import {looks,applyLook,businessKind,withCopy,library} from '../src/simple/styles.mjs'

test('designs match merchant categories and allow overrides',()=>{
  const cases={'किराना':'retail','SPA':'beauty','Bakery':'food','बुटीक':'fashion','doctor':'care','tuition':'learn','gym':'fitness','repair':'service','XYZ':'other'}
  for(const [text,key] of Object.entries(cases)){
    assert.equal(businessKind(text),key)
    assert.equal(new Set(looks(key).map(l=>l.design)).size,3)
  }
  assert.equal(looks('food')[0].layout,'Restaurant')
  assert.notDeepEqual(looks('food')[0],looks('retail')[0])
})
test('basic plans retain basic layouts and never acquire premium, payments or invented facts',()=>{
  const p={catalogue:[],theme:'Ocean'}
  const next=applyLook(p,looks('retail')[0],'Rice, Bread')
  assert.deepEqual(next,{theme:'Forest',layout:'Classic',catalogue:['Rice','Bread']})
  assert.deepEqual(p.catalogue,[])
  assert.equal(applyLook(p,looks('retail')[2],'a'.repeat(151)).catalogue.length,0)
})
test('existing content and settings survive a design update',()=>{
  const p={catalogue:['Cake'],prices:['100'],website:{enabled:true,booking:false,commerce:{mode:'enquiry'}}}
  const next=applyLook(p,looks('food')[0],'unrelated')
  assert.deepEqual(next.catalogue,p.catalogue)
  assert.deepEqual(next.prices,p.prices)
  assert.deepEqual(next.website.commerce,p.website.commerce)
  assert.equal(next.website.shopLayout,'menu')
  assert.equal(next.website.booking,false)
})

test('paid website drafts respect tier and protect merchant settings',()=>{
  const p={catalogue:['Milk'],website:{enabled:true,commerce:{mode:'enquiry'},booking:false,design:'Modern'}}
  const draft={headline:'Milk',tagline:'Welcome',cta:'Ask us',aboutTitle:'About',about:'Milk in town',
    booking:true,design:'Elegant',commerce:{mode:'online'},services:[{name:'Milk'},{name:'Hallucination'}]}
  const basic={catalogue:[]}
  assert.equal(withCopy(basic,draft,true),basic)
  assert.equal(withCopy(p,draft,false).website.services,undefined)
  const advanced=withCopy(p,draft,true)
  assert.deepEqual(advanced.website.services,[{name:'Milk'}])
  assert.equal(advanced.website.commerce.mode,'enquiry')
  assert.equal(advanced.website.booking,false)
  assert.equal(advanced.website.design,'Modern')
})

test('premium has all nine distinct design and palette combinations for every category',()=>{
  for(const kind of ['food','learn','other','fashion','retail','beauty','service','fitness','care']){
    assert.equal(library(kind,false).length,3)
    const all=library(kind,true)
    assert.equal(all.length,9)
    assert.equal(new Set(all.map(i=>i.theme+i.design)).size,9)
  }
})
