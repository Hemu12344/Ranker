import {digits} from './entryConversation.mjs'

export function codeInput(value){
  const text=digits(String(value)).replace(/[ -]/g,'')
  return /^[0-9]{0,6}$/.test(text)?text:''
}

// Start before requesting the message, as WebOTP requires. The browser owns
// consent and origin matching. Never read messages, clipboard or notifications.
export function listenForCode(browser){
  if(!browser.isSecureContext||browser.top!==browser||!browser.OTPCredential||
    typeof browser.navigator.credentials?.get!=='function')return null
  const controller=new AbortController()
  const stop=()=>controller.abort()
  const timer=setTimeout(stop,90000)
  const code=(async()=>{
    try{
      const result=await browser.navigator.credentials.get({otp:{transport:['sms']},signal:controller.signal})
      const value=codeInput(result?.code)
      return !controller.signal.aborted&&value.length===6?value:''
    }catch{return ''}
    finally{clearTimeout(timer)}
  })()
  return {code,stop}
}
