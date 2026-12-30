import test from 'node:test'
import assert from 'node:assert/strict'
import { checkoutPrice, accessEnd, canRelease } from '../src/services/checkoutPolicy.js'

const order={providerOrderId:'order_example',amount:19900,currency:'INR'}
const snapshot={id:order.providerOrderId,status:'created',amount:19900,currency:'INR',amount_paid:0,attempts:0}
test('monthly is backwards compatible and annual is twelve charges prepaid once',()=>{
  for(const amount of [19900,29900,59900]){
    assert.equal(checkoutPrice(amount),amount)
    assert.equal(checkoutPrice(amount,'yearly'),12*amount)
  }
  assert.throws(()=>checkoutPrice(19900,'weekly'))
})
test('annual grants 365 days preserving prior credit',()=>{
  const day=86400000
  const end=new Date(37*day)
  assert.equal(+accessEnd(end,'yearly'),372*day)
  assert.equal(+accessEnd(end,'monthly'),37*day)
})
test('unused order can switch plans',()=>assert.ok(canRelease(snapshot,{items:[]},order)))
for(const status of ['failed','authorized','captured','created','refunded']){
  test('retry decision for '+status,()=>assert.equal(canRelease({...snapshot,status:'attempted',attempts:1},
    {items:[{order_id:snapshot.id,status}]},order),status==='failed'))
}
test('incomplete or inconsistent provider state blocks cancellation',()=>{
  for(const override of [{attempts:1},{amount_paid:1},{id:'other'},{currency:'USD'},{amount:1},{status:'paid'}])
    assert.equal(canRelease({...snapshot,...override},{items:[]},order),false)
})
