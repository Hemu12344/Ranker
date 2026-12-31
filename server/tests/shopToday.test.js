import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shopTask} from '../src/services/shopToday.js'

test('a shop has one suggested next step based on published facts and enquiries',()=>{
 const draft={name:'Kirana'}, live={...draft}
 assert.equal(shopTask({}),'startSite')
 assert.equal(shopTask({page:{draft}}),'continueSite')
 assert.equal(shopTask({page:{draft,live},leads:[{stage:'Won'}]}),'checkReach')
 assert.equal(shopTask({page:{live},leads:[{stage:'New'}]}),'newLead')
})
test('customer work takes priority and test orders never change the next task',()=>{
 const leads=[{stage:'New'}],pending={status:'pending'}
 assert.equal(shopTask({orders:[{...pending,testOrder:true},{...pending,paymentMode:'test'}],leads}),'newLead')
 assert.equal(shopTask({orders:[pending],leads}),'orderReview')
 assert.equal(shopTask({orders:[pending,{returnRequest:{status:'requested'}}],leads}),'returns')
 assert.equal(shopTask({orders:[{returnRequest:{status:'closed'}}],leads}),'newLead')
})

test('unpaid live orders are never suggested for review as confirmed sales',()=>{
 const live={paymentMode:'live',status:'pending'}
 assert.equal(shopTask({orders:[live]}),'startSite')
 assert.equal(shopTask({orders:[{...live,paymentStatus:'refunded'}]}),'startSite')
 assert.equal(shopTask({orders:[{...live,paymentStatus:'paid'}]}),'orderReview')
})
