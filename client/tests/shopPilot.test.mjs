import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shoppingLooks,manualStore,businessKind} from '../src/simple/styles.mjs'
import {publicationInfo} from '../src/simple/shopMetadata.mjs'

test('retail, fashion and food start with suitable displays and offer three shop layouts',()=>{
  assert.equal(businessKind('Online store'),'retail')
  assert.equal(businessKind('E-commerce'),'retail')
  for(const [kind,primary] of Object.entries({retail:'grocery',fashion:'fashion',food:'menu'})){
    const looks=shoppingLooks(kind,true)
    assert.equal(looks[0].shopLayout,primary)
    assert.equal(new Set(looks.slice(0,3).map(l=>l.shopLayout)).size,3)
    assert.equal(new Set(looks.map(l=>l.theme+l.shopLayout)).size,9)
  }
})
test('manual orders require an eligible shop, never mutate an existing online connection or its policies',()=>{
  const profile={website:{enabled:true,commerce:{mode:'enquiry',terms:'Review in person'}}}
  assert.equal(manualStore(profile,true,false),profile)
  const shop=manualStore(profile,true,true)
  assert.equal(shop.website.commerce.mode,'manual')
  assert.equal(shop.website.commerce.terms,'Review in person')
  assert.equal(manualStore(shop,false,true).website.commerce.mode,'enquiry')
  assert.equal(profile.website.commerce.mode,'enquiry')
  const online={website:{enabled:true,commerce:{mode:'online'}}}
  assert.equal(manualStore(online,false,true),online)
})
test('public metadata follows the canonical owner handle and hides operational pages and previews',()=>{
  const base='https://growbhaya.com'
  const page={canonicalShop:'asha',name:'Asha',location:'Mathura',about:'Milk and bread',storeEnabled:true,whatsapp:'private'}
  const home=publicationInfo(page,undefined,base)
  assert.equal(home.url,'https://www.growbhaya.com/p/asha')
  assert.equal(home.noindex,false)
  assert.equal(home.schema['@type'],'Store')
  assert.ok(!JSON.stringify(home).includes('private'))
  for(const pageName of ['account','cart','track','unexpected']){
    const meta=publicationInfo(page,pageName,base)
    assert.equal(meta.noindex,true)
    assert.equal(meta.schema,null)
  }
  assert.equal(publicationInfo(page,'shop',base).url,home.url+'/shop')
  assert.equal(publicationInfo(page,'shop','https://preview.example').noindex,true)
})

import {stockEntry} from '../src/simple/stockEntry.mjs'
test('approved draft items need a positive price, whole units and a stable shop SKU',()=>{
  const item=(price,stock)=>stockEntry(['Brown sugar'],'Brown sugar',price,stock)
  assert.deepEqual(item('12.01','8'),{sku:'LOCAL-BROWN-SUGAR',priceMinor:1201,name:'Brown sugar',description:'',stock:8,active:true})
  assert.equal(item('35','12').sku,item('12.01','8').sku)
  for(const bad of ['','0','-1','1.001','Infinity','1e9','1000001']){
    assert.equal(item(bad,'1'),null)
    assert.equal(item('12',bad),null)
  }
  assert.equal(stockEntry(['Rice'],'Milk','2','9'),null)
})
