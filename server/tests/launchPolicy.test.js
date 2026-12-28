import test from 'node:test'
import assert from 'node:assert/strict'
import { PLANS, LAUNCH_VERSION, effectiveAllowance, legacyAccess, orderPriceTable, nextPricingAccess, TRIAL_DAYS } from '../src/config/entitlements.js'
import { websiteTier, premiumError } from '../src/services/premiumWebsite.js'
import { trialExtensionFilter, trialExtensionUpdate } from '../src/services/trialExtension.js'

const now=new Date('2026-12-28T00:00:00Z')
test('launch plans charge the exact intended paise price and use bounded allowances',()=>{
 assert.equal(PLANS.starter.amount,19900);assert.equal(PLANS.growth.amount,29900);assert.equal(PLANS.agency.amount,59900);assert.equal(TRIAL_DAYS,30)
 assert.equal(effectiveAllowance({plan:'starter',pricingVersion:LAUNCH_VERSION},now).responses,100)
 assert.equal(effectiveAllowance({plan:'agency',pricingVersion:LAUNCH_VERSION},now).advisor,3)
 assert.equal(effectiveAllowance({plan:'trial',pricingVersion:LAUNCH_VERSION},now).scans,5)
})
test('existing workspaces keep their already granted limits',()=>{
 assert.equal(effectiveAllowance({plan:'agency'},now).responses,20000)
 const w={plan:'growth',pricingVersion:LAUNCH_VERSION,legacyLimitsUntil:new Date('2027-01-01')}
 assert.equal(legacyAccess(w,now),true);assert.equal(effectiveAllowance(w,now).responses,5000)
 assert.equal(effectiveAllowance(w,new Date('2027-01-02')).responses,250)
})
test('existing verified legacy orders can be reconciled but unknown prices cannot',()=>{
 assert.equal(orderPriceTable('starter',99900).starter.amount,99900)
 assert.equal(orderPriceTable('starter',19900).starter.amount,19900)
 assert.equal(orderPriceTable('starter',100),null)
 const w={plan:'starter',paidEndsAt:new Date('2027-01-01')}
 const grant=nextPricingAccess(w,{plan:'starter',amount:19900},now)
 assert.equal(grant.pricingVersion,LAUNCH_VERSION);assert.equal(grant.legacyLimitsUntil.toISOString(),'2027-01-01T00:00:00.000Z')
 assert.deepEqual(nextPricingAccess(w,{plan:'starter',amount:99900},now),{})
})
test('trial migration only extends active trial grants from original date',()=>{
 assert.equal(trialExtensionFilter.plan,'trial');assert.equal(trialExtensionFilter.status,'active')
 assert.deepEqual(trialExtensionUpdate[0].$set.trialEndsAt,{$add:['$trialStartsAt',30*86400000]})
 assert.ok(trialExtensionFilter.$expr.$lt)
})
test('premium website entitlement is checked server-side and advanced sections are gated',()=>{
 const workspace={plan:'starter',status:'active',paidEndsAt:new Date('2027-01-01'),billingMode:'manual'}
 assert.equal(websiteTier(workspace,now),'premium')
 assert.equal(websiteTier({...workspace,plan:'growth'},now),'advanced')
 assert.equal(websiteTier({...workspace,paidEndsAt:new Date('2026-12-01')},now),'basic')
 assert.equal(premiumError({enabled:true,gallery:false,services:[],faq:[]},'premium'),null)
 assert.ok(premiumError({enabled:true,gallery:true,services:[],faq:[]},'premium'))
 assert.ok(premiumError({enabled:true},'basic'))
 assert.equal(premiumError({enabled:false},'basic'),null)
})
