import test from 'node:test'
import assert from 'node:assert/strict'
import {storeMode,missingCommerceDetails,liveCheckoutEnabled,merchantMode,isPlatformKey,testEvidence,liveConnectionReady,safeMerchantView,onlineMethodAllowed} from '../src/services/storeCommerce.js'
const env={STORE_LIVE_CHECKOUT:'true',STORE_PAYMENT_ENCRYPTION_KEY:'ab'.repeat(32),RAZORPAY_KEY_ID:'rzp_live_platform'}
const website={enabled:true,commerce:{mode:'online',supportEmail:'owner@example.com',delivery:'Collect in store',refund:'Contact support',terms:'Business terms',privacy:'Business privacy policy'}}
const connection={mode:'live',keyId:'rzp_live_merchant',verifiedAt:new Date(),webhookId:'id',enabledAt:new Date(),encryptedSecret:'secret'}
test('stores are explicitly opted in and complete policies required for live mode',()=>{
 assert.equal(storeMode({enabled:true}),'enquiry')
 assert.equal(storeMode({...website,enabled:false}),'enquiry')
 assert.equal(storeMode(website),'online')
 assert.deepEqual(missingCommerceDetails({...website,commerce:{mode:'online'}}),['supportEmail','delivery','refund','terms','privacy'])
 assert.deepEqual(missingCommerceDetails(website),[])
 assert.equal(onlineMethodAllowed({website,connection,env}),true)
 assert.equal(onlineMethodAllowed({website:{...website,commerce:{mode:'manual'}},connection,env}),false)
})
test('live flag, verified live account, webhook and explicit merchant enablement are mandatory',()=>{
 assert.equal(liveCheckoutEnabled({}),false)
 assert.equal(liveCheckoutEnabled({...env,STORE_PAYMENT_ENCRYPTION_KEY:'bad'}),false)
 assert.equal(liveConnectionReady(connection,env),true)
 for(const overrides of [{mode:'test'},{keyId:'rzp_test_abc'},{verifiedAt:null},{webhookId:null},{enabledAt:null}])assert.equal(liveConnectionReady({...connection,...overrides},env),false)
 assert.equal(onlineMethodAllowed({website,connection,env:{...env,STORE_LIVE_CHECKOUT:'false'}}),false)
})
test('platform keys rejected, secrets not returned, test evidence requires signed payment webhook',()=>{
 assert.equal(isPlatformKey('rzp_live_platform',env),true)
 assert.equal(isPlatformKey('rzp_live_merchant',env),false)
 assert.equal(merchantMode('rzp_test_abc'),'test')
 assert.equal(merchantMode('rzp_live_abc'),'live')
 assert.equal(merchantMode('invalid'),null)
 assert.equal(testEvidence({mode:'test',verifiedAt:new Date()}),false)
 assert.equal(testEvidence({mode:'test',verifiedAt:new Date(),webhookVerifiedAt:new Date()}),true)
 assert.equal(safeMerchantView(connection).encryptedSecret,undefined)
 assert.equal(safeMerchantView(connection).keyId,undefined)
})
