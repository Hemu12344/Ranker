import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSignupMessage,signupLoginOptions,META_SIGNUP_SDK_VERSION,loadMetaSDK} from '../src/whatsappSignup.js'
const message={type:'WA_EMBEDDED_SIGNUP',event:'FINISH',data:{waba_id:'12345',phone_number_id:'67890'}}
test('accept valid Meta finish result in both JSON and object form',()=>{for(const data of [message,JSON.stringify(message)])assert.deepEqual(parseSignupMessage('https://www.facebook.com',data),{event:'FINISH',wabaId:'12345',phoneNumberId:'67890'})})
test('reject spoofed origins, malformed data, and nonstandard finish',()=>{assert.equal(parseSignupMessage('https://evil-facebook.com',message),null);assert.equal(parseSignupMessage('https://facebook.com.evil.com',message),null);assert.equal(parseSignupMessage('https://www.facebook.com','bad json'),null);assert.equal(parseSignupMessage('https://www.facebook.com',{...message,data:{waba_id:12345,phone_number_id:'67890'}}),null);assert.deepEqual(parseSignupMessage('https://www.facebook.com',{...message,event:'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'}),{event:'UNSUPPORTED'})})

test('use exact current Meta Builder launch parameters for standard new number onboarding',()=>{
 assert.deepEqual(signupLoginOptions('12345'),{config_id:'12345',response_type:'code',override_default_response_type:true,extras:{version:'v4',sessionInfoVersion:'3'}})
 assert.equal(META_SIGNUP_SDK_VERSION,'v27.0')
})
test('wait for Meta SDK readiness callback and initialize only once',async()=>{
 let appended=0,initialized=0
 const listeners=new Map()
 const script={addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:(type)=>listeners.delete(type),remove(){}}
 globalThis.window={}
 globalThis.document={querySelector:()=>null,createElement:()=>script,head:{appendChild:()=>{appended++}}}
 try{
  const ready=loadMetaSDK('12345','v27.0');assert.equal(appended,1)
  assert.equal(loadMetaSDK('12345','v27.0'),ready)
  // Script load does not resolve prematurely if the SDK has not provided its methods yet.
  listeners.get('load')();assert.equal(initialized,0)
  const fb={init:opts=>{initialized++;assert.deepEqual(opts,{appId:'12345',version:'v27.0',autoLogAppEvents:false,xfbml:false})},login(){}}
  window.FB=fb;window.fbAsyncInit()
  assert.equal(await ready,fb);assert.equal(initialized,1);assert.equal(listeners.size,0)
 }finally{delete globalThis.window;delete globalThis.document}
})
