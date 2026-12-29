import test from 'node:test'
import assert from 'node:assert/strict'
import {filterStoreProducts,productCategories,cleanCart,orderProgress} from '../src/experienceTools.mjs'
const products=[{name:'Basmati rice',category:'Grains',priceMinor:100},{name:'Milk',category:'Dairy',priceMinor:50},{name:'Mystery item',priceMinor:90}]
test('category filtering, fallback, search and sorting work together',()=>{
 assert.deepEqual(productCategories(products),['Dairy','General','Grains'])
 assert.deepEqual(filterStoreProducts(products,'rice','price-low','Grains'),[products[0]])
 assert.deepEqual(filterStoreProducts(products,'dairy'),[products[1]])
 assert.deepEqual(filterStoreProducts(products,'','featured','General'),[products[2]])
})
test('persisted cart refuses bad quantities and arbitrary IDs',()=>{
 const a='a'.repeat(24),b='b'.repeat(24),c='c'.repeat(24)
 assert.deepEqual(cleanCart({[a]:2,[b]:-1,[c]:101,malicious:5}),{[a]:2})
 assert.deepEqual(cleanCart(null),{})
})
test('delivery progress distinguishes cancelled, test and completed orders',()=>{
 assert.deepEqual(orderProgress({status:'cancelled'}),['Order cancelled'])
 assert.deepEqual(orderProgress({status:'pending',testOrder:true}),['Test order — no fulfilment'])
 assert.deepEqual(orderProgress({status:'fulfilled',deliveryProgress:'outForDelivery'}),['Order placed','Confirmed','Dispatched','Out for delivery','Delivered / collected'])
})
