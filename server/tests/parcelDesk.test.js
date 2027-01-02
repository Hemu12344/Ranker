import test from 'node:test'
import assert from 'node:assert/strict'
import {canSubmit,eligible,shipmentBody,parcelInput,parcelEnabled,trustedDocument} from '../src/services/parcelDesk.js'

const o={_id:'one',createdAt:0,customerName:'Test only',status:'confirmed',fulfillmentMethod:'delivery',deliveryProgress:'preparing',
 customerPhone:'+919876543210',deliveryPin:'302001',deliveryAddress:'Test only',items:[{name:'cup',sku:'c',quantity:2,unitPriceMinor:5050}],
 currency:'INR',totalMinor:10200,discountMinor:400,shippingMinor:500,paymentMode:'live',gatewayPaymentId:'id',paymentStatus:'paid'}
test('Parcel requests require a current payment and consistent line items',()=>{
 assert.equal(canSubmit(o,'create'),true)
 assert.equal(canSubmit({...o,parcel:{step:'created',lock:'id',shipmentId:2}},'assign'),false)
 for(const delta of [{testOrder:true},{paymentMode:'test'},{totalMinor:5000000},{refundPending:true},{refundedMinor:30},{pointsUsed:1},{gatewayPaymentId:null},{deliveryPin:''}]){
  assert(!eligible({...o,...delta}))
 }
 const body=shipmentBody(o,{},'store')
 assert.equal(body.sub_total,97)
 assert.equal(body.total_discount,4)
 assert.equal(body.shipping_charges,5)
 assert.equal(body.payment_method,'Prepaid')
 assert.throws(()=>shipmentBody({...o,totalMinor:99},{},'store'))
})
test('AWB requires wallet approval and documents require an exact HTTPS host',()=>{
 const input={action:'assign',courierId:1,revision:new Date().toISOString(),amountMinor:10200,approved:true}
 assert(!parcelInput.safeParse(input).success)
 assert(parcelInput.safeParse({...input,acceptCharge:true}).success)
 assert(!parcelInput.safeParse({...input,acceptCharge:true,order_id:500}).success)
 const env={SHIPROCKET_DOCUMENT_HOSTS:'pdf.invalid'}
 assert(!parcelEnabled({},env))
 for(const url of ['https://pdf.invalid.evil.invalid/a.pdf','http://pdf.invalid/a.pdf','https://s@pdf.invalid/a.pdf','https://pdf.invalid/a.html']){
  assert.throws(()=>trustedDocument(url,env))
 }
 assert.equal(trustedDocument('https://pdf.invalid/a.pdf',env),'https://pdf.invalid/a.pdf')
})
