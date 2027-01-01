import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collectionFor,collections,merchandise,themes,asset,validShop} from '../src/landing/storeThemes.mjs'

test('Shop themes offer local imagery and independent layouts across categories',()=>{
 const credits=readFileSync('public/store-themes/credits.txt','utf8')
 assert.equal(new Set(themes.map(t=>t.grid)).size,3)
 assert.equal(new Set(collections.map(c=>c.id)).size,collections.length)
 for(const group of collections){
  assert.equal(new Set(group.covers).size,3)
  for(const id of [...group.covers,...group.images]){
   assert.match(id,/^[a-z0-9]+$/)
   const webp=readFileSync('public'+asset(id))
   assert.equal(webp.toString('ascii',8,12),'WEBP')
   assert.ok(credits.includes('\n'+id+'.webp '))
  }
  for(const lang of ['en','hi','hinglish']){
   const items=merchandise(group,'',lang)
   assert.equal(items.length,4)
   assert.ok(validShop({name:group.brand,action:'अभी पूछें',headline:'नया कलेक्शन',items}))
  }
 }
})
test('Match work ahead of the store name and allow an arbitrary catalogue without adding samples or prices',()=>{
 assert.equal(collectionFor('','Asha Bakery').id,'bakery')
 assert.equal(collectionFor('सोना और गहने','Asha Bakery').id,'jewel')
 assert.equal(collectionFor('Kiraye par telescope','').id,'sky')
 const group=collectionFor('Restoration, Rare papers, restoration','Aaroh')
 assert.equal(group.id,'other')
 const items=merchandise(group,'Restoration, Rare papers, restoration','en')
 assert.deepEqual(items.map(i=>[i.title,i.price]),[['Restoration',''],['Rare papers','']])
})
test('The sample editor rejects personal details, invalid prices and empty fields',()=>{
 const shop={name:'Niva',action:'Check dates',headline:'New arrivals',items:[{title:'Bags',price:''}]}
 assert.ok(validShop(shop))
 for(const patch of [{name:' '},{headline:'www.example.com'},{action:'OTP'},{items:[]},{items:[{title:'My mail@example.org',price:'44'}]},{items:[{title:'A',price:'-100'}]}]){
  assert.equal(validShop({...shop,...patch}),false)
 }
})
