import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {applyAction,validateChoice,trackingURL} from '../src/services/storeFulfilment.js'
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

import {walletView,applyPoints} from '../src/services/storeWallet.js'

test('points exclude shipping, apply after discounts and cannot be earned by guests',async()=>{
 const totals={subtotalMinor:21000,discountMinor:1000,shippingMinor:9900,totalMinor:29900}
 const args={pricing:{earnPercent:5},input:{joinRewards:true}}
 await assert.rejects(applyPoints(totals,args),/STORE_POINTS/)
 await applyPoints(totals,{...args,buyer:{}})
 assert.equal(totals.pointsEarned,10)
})

test('wallet reserves debits, holds earnings on return and reverses a refund once',()=>{
 const o={pointsUsed:3,pointsEarned:10,status:'pending',paymentStatus:'unpaid'}
 assert.equal(walletView([o]).balance,-3)
 o.status='fulfilled'
 o.paymentStatus='paid'
 assert.equal(walletView([o]).balance,7)
 o.returnRequest={status:'requested'}
 assert.equal(walletView([o]).balance,-3)
 o.paymentStatus='refunded'
 assert.equal(walletView([o]).balance,0)
 assert.equal(walletView([{...o,status:'cancelled'}]).balance,0)
})

import {allocate,draftLines,financialYear,splitTax} from '../src/services/storeTax.js'
import {returnTerms} from '../src/services/storeReturns.js'

test('state split, interstate GST and Indian financial year rollover',()=>{
 assert.deepEqual(splitTax(11800,1800,true),{gross:11800,taxable:10000,cgst:900,sgst:900,igst:0})
 assert.equal(splitTax(11800,1800,false).igst,1800)
 assert.equal(financialYear(new Date('2026-03-31T18:29:59Z')),'2526')
 assert.equal(financialYear(new Date('2026-03-31T18:30:00Z')),'2627')
})

test('return credit covers exactly the selected discounted items without extra shipping',()=>{
 const tax={hsn:'1006',rateBps:500}
 const order={items:[{quantity:2,unitPriceMinor:1150,tax},{quantity:3,unitPriceMinor:2300,tax}],seller:{gstin:'09',shippingRateBps:500},shippingMinor:100,discountMinor:901,totalMinor:8399}
 assert.equal(allocate(order).reduce((a,b)=>a+b,0),8299)
 for(const invalid of [[0,0],[1],[3,1],[1,-1]])assert.equal(returnTerms(order,invalid),null)
 assert.equal(returnTerms(order).refundMinor,8399)
 assert.equal(returnTerms(order,[1,2],true).refundMinor,0)
 order.returnRequest=returnTerms(order,[1,2])
 const credit=draftLines(order,'09',true)
 assert.equal(credit.length,2)
 assert.equal(credit.reduce((sum,line)=>sum+line.gross,0),order.returnRequest.refundMinor)
})

import {calculateStorePrice} from '../src/services/storePricing.js'
test('PIN zones apply their own fee, ETA and shared free-delivery threshold',()=>{
 const pricing={delivery:{enabled:true,pins:[],feeMinor:500,freeAboveMinor:50000},zones:[{name:'Central',eta:'2 hours',feeMinor:4000,pins:['110001']}]}
 const quote={method:'delivery',pricing,pin:'110001',subtotalMinor:10000}
 assert.equal(calculateStorePrice(quote).shippingMinor,4000)
 assert.equal(calculateStorePrice(quote).deliveryEstimate,'Central · 2 hours')
 assert.equal(calculateStorePrice({...quote,subtotalMinor:50000}).shippingMinor,0)
 assert.throws(()=>calculateStorePrice({...quote,pin:'110002'}),/STORE_DELIVERY/)
})

test('courier tracking requires a valid HTTPS link without embedded credentials',()=>{
 assert.equal(trackingURL.safeParse('https://example.invalid/track').success,true)
 for(const invalid of ['oops','http://example.invalid','https://buyer@example.invalid','https://']){
  assert.equal(trackingURL.safeParse(invalid).success,false)
 }
})

import {commercePilot,checkoutPricing} from '../src/services/storePricing.js'
test('cash and reward rollout requires an exact workspace and pause preserves saved policy',()=>{
 const env={STORE_CASH_REWARDS_WORKSPACES:' abc, def '}
 assert.equal(commercePilot('abc',env),true)
 for(const id of ['a','abcd','other',undefined])assert.equal(commercePilot(id,env),false)
 assert.equal(commercePilot('abc',{}),false)
 const original={cash:{pickup:true},earnPercent:3,delivery:{enabled:true},returns:{enabled:true}}
 const paused=checkoutPricing(original,'other')
 assert.equal(paused.earnPercent,0)
 assert.equal(paused.delivery.enabled,true)
 assert.equal(original.earnPercent,3)
 assert.throws(()=>validateChoice({cash:true,fulfillmentMethod:'pickup'},paused,100),/STORE_METHOD/)
})
