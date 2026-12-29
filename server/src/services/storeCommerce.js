// Public capability comes from a published owner's choice, never from workspace subscription payment keys.
export function storeMode(website){
 if(!website?.enabled)return 'enquiry'
 return ['manual','online'].includes(website.commerce?.mode)?website.commerce.mode:'enquiry'
}
export function missingCommerceDetails(website){
 if(storeMode(website)!=='online')return []
 const c=website.commerce
 return ['supportEmail','delivery','refund','terms','privacy'].filter(key=>typeof c[key]!=='string'||!c[key].trim())
}
export function merchantEncryptionReady(env=process.env){
 return /^[a-f0-9]{64}$/i.test(env.STORE_PAYMENT_ENCRYPTION_KEY||'')
}
export function liveCheckoutEnabled(env=process.env){
 return env.STORE_LIVE_CHECKOUT==='true'&&merchantEncryptionReady(env)
}
export function merchantMode(keyId){
 if(/^rzp_test_[A-Za-z0-9]+$/.test(keyId||''))return 'test'
 if(/^rzp_live_[A-Za-z0-9]+$/.test(keyId||''))return 'live'
 return null
}
export function isPlatformKey(keyId,env=process.env){
 return Boolean(keyId&&[env.RAZORPAY_KEY_ID,env.RAZORPAY_TEST_KEY_ID,env.RAZORPAY_LIVE_KEY_ID].includes(keyId))
}
export function testEvidence(connection){
 return Boolean(connection?.mode==='test'&&connection.verifiedAt&&connection.webhookVerifiedAt)
}
export function liveConnectionReady(connection,env=process.env){
 return Boolean(liveCheckoutEnabled(env)&&connection?.mode==='live'&&merchantMode(connection.keyId)==='live'&&connection.verifiedAt&&connection.webhookId&&connection.enabledAt)
}
export function safeMerchantView(connection){
 return connection?{mode:connection.mode,verifiedAt:connection.verifiedAt,webhookId:connection.webhookId||null,webhookVerifiedAt:connection.webhookVerifiedAt||null,enabledAt:connection.enabledAt||null}:null
}
export function onlineMethodAllowed({website,connection,env=process.env}){
 return storeMode(website)==='online'&&liveConnectionReady(connection,env)&&!missingCommerceDetails(website).length
}
