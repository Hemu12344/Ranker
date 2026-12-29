import {test} from 'node:test'
import assert from 'node:assert/strict'
import {businessLink,filterStoreProducts} from '../src/experienceTools.mjs'
test('business links preserve selection and encode identifiers',()=>{
 assert.equal(businessLink('presence','123'),'/dashboard/presence?business=123')
 assert.equal(businessLink('overview',''),'/dashboard')
 assert.equal(businessLink('tools','a&b','website_audit'),'/dashboard/tools?business=a%26b&tool=website_audit')
})
const products=[{name:'Milk',sku:'A1',description:'Fresh dairy',priceMinor:4500},{name:'Rice',sku:'B2',description:'Grain',priceMinor:20000},{name:'Tea',sku:'C3',priceMinor:3000}]
test('store search matches names descriptions and codes',()=>{
 assert.deepEqual(filterStoreProducts(products,'  DAIRY '),[products[0]])
 assert.deepEqual(filterStoreProducts(products,'B2'),[products[1]])
 assert.deepEqual(filterStoreProducts(null,'anything'),[])
})
test('store sort is non-mutating',()=>{
 assert.deepEqual(filterStoreProducts(products,'','price-low').map(p=>p.name),['Tea','Milk','Rice'])
 assert.deepEqual(filterStoreProducts(products,'','price-high').map(p=>p.name),['Rice','Milk','Tea'])
 assert.deepEqual(products.map(p=>p.name),['Milk','Rice','Tea'])
})
