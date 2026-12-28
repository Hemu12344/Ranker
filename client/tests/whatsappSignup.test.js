import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSignupMessage} from '../src/whatsappSignup.js'
const message={type:'WA_EMBEDDED_SIGNUP',event:'FINISH',data:{waba_id:'12345',phone_number_id:'67890'}}
test('accept valid Meta finish result in both JSON and object form',()=>{for(const data of [message,JSON.stringify(message)])assert.deepEqual(parseSignupMessage('https://www.facebook.com',data),{event:'FINISH',wabaId:'12345',phoneNumberId:'67890'})})
test('reject spoofed origins, malformed data, and nonstandard finish',()=>{assert.equal(parseSignupMessage('https://evil-facebook.com',message),null);assert.equal(parseSignupMessage('https://facebook.com.evil.com',message),null);assert.equal(parseSignupMessage('https://www.facebook.com','bad json'),null);assert.equal(parseSignupMessage('https://www.facebook.com',{...message,data:{waba_id:12345,phone_number_id:'67890'}}),null);assert.deepEqual(parseSignupMessage('https://www.facebook.com',{...message,event:'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'}),{event:'UNSUPPORTED'})})
