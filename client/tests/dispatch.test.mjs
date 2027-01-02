import test from 'node:test'
import assert from 'node:assert/strict'
import {duplicateOrders,workGroup,nextAction,onHold,deliveryEligible} from '../src/dispatch.mjs'

const one={_id:'1',createdAt:new Date(0),status:'confirmed',paymentStatus:'unpaid',cash:true,customerPhone:'+919876543210',
 totalMinor:9999,items:[{productId:'p',quantity:1},{productId:'b',quantity:3}],fulfillmentMethod:'delivery',deliveryProgress:'preparing',
 deliveryPin:'302001',deliveryAddress:'Office'}
test('Group only matching, active orders within 15 minutes even when cart order changes',()=>{
 const other={...one,_id:'2',createdAt:new Date(899999),items:one.items.slice().reverse()}
 const ids=duplicateOrders([one,other,{...one,_id:'3',customerPhone:'+919876543211'},{...one,_id:'4',testOrder:true}])
 assert.deepEqual([...ids].sort(),['1','2'])
 assert.equal(workGroup(one,ids),'attention')
 assert.equal(duplicateOrders([one,{...other,createdAt:new Date(900000)}]).size,0)
})
test('Order actions prioritize refunds, carrier review, returns and remittance',()=>{
 assert.equal(nextAction(one)[0],'pack')
 assert(deliveryEligible(one))
 for(const delta of [{paymentMode:'live'},{refundPending:true},{refundedMinor:1},{parcel:{review:true}}]){
  assert.equal(nextAction({...one,...delta})[0],'attention')
 }
 assert(!deliveryEligible({...one,pointsUsed:23}))
 assert(!deliveryEligible({...one,testOrder:true}))
 assert(onHold({parcel:{step:'pickup'}}))
 assert(!onHold({parcel:{step:'ready'}}))
 assert.equal(nextAction({...one,status:'fulfilled',returnRequest:{status:'approved'}})[0],'returns')
 assert.equal(nextAction({...one,status:'fulfilled',remittance:'pending'})[0],'settle')
})
