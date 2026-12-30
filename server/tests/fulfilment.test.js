import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {applyAction,validateChoice} from '../src/services/storeFulfilment.js'
import {orderRequestHash,canTransitionOrder} from '../src/services/storeOrders.js'

function order(method='delivery'){
 return {cash:true,fulfillmentMethod:method,status:'confirmed',paymentStatus:'unpaid',deliveryProgress:'preparing',totalMinor:15400}
}
const collect={key:randomUUID(),action:'collect',amountMinor:15400}

test('COD requires an enabled option, real order, matching method and available window',()=>{
 const settings={cash:{delivery:true},delivery:{enabled:true},slots:['AM']}
 validateChoice({...order(),slot:'AM'},settings,100)
 for(const changes of [{testOrder:true},{onlinePayment:true},{fulfillmentMethod:'pickup'},{slot:'PM'}]){
  assert.throws(()=>validateChoice({...order(),...changes},settings,100))
 }
 const base={items:[]}
 for(const extra of [{cash:true},{slot:'AM'}])assert.notEqual(orderRequestHash(base),orderRequestHash({...base,...extra}))
})

test('cash pickup cannot complete without exact collection and cannot pay twice',()=>{
 const o=order('pickup')
 assert.equal(canTransitionOrder(o,'fulfilled'),false)
 assert.throws(()=>applyAction(o,collect))
 o.deliveryProgress='ready'
 assert.throws(()=>applyAction(o,{...collect,amountMinor:1}))
 applyAction(o,collect,'owner')
 assert.equal(o.status,'fulfilled')
 assert.equal(o.paymentStatus,'paid')
 assert.equal(o.operations[0].actor,'owner')
 assert.throws(()=>applyAction(o,collect))
 assert.throws(()=>applyAction(o,{action:'settle'}))
})

test('cash on the road requires return receipt, not direct cancellation',()=>{
 const o=order()
 applyAction(o,{action:'assign',assignedTo:'Shop'})
 o.deliveryProgress='dispatched'
 assert.equal(canTransitionOrder(o,'cancelled'),false)
 applyAction(o,{action:'rto',restock:true})
 assert.equal(o.status,'cancelled')
 assert.throws(()=>applyAction(o,{action:'rto'}))
})

test('cash actions never settle test, manual or gateway orders',()=>{
 for(const extra of [{testOrder:true},{cash:false},{paymentMode:'live'}]){
  assert.throws(()=>applyAction({...order(),deliveryProgress:'outForDelivery',...extra},collect))
 }
})
