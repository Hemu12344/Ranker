// Only accept documented Meta origins, never suffix-match arbitrary domains.
export function parseSignupMessage(origin,raw){
 if(!['https://www.facebook.com','https://web.facebook.com','https://facebook.com'].includes(origin))return null
 let message;try{message=typeof raw==='string'?JSON.parse(raw):raw}catch{return null}
 if(message?.type!=='WA_EMBEDDED_SIGNUP')return null
 if(message.event==='CANCEL'||message.event==='ERROR')return {event:message.event}
 if(message.event!=='FINISH')return {event:'UNSUPPORTED'}
 const {waba_id:wabaId,phone_number_id:phoneNumberId}=message.data||{}
 if(!/^\d{5,30}$/.test(wabaId||'')||!/^\d{5,30}$/.test(phoneNumberId||'')||typeof wabaId!=='string'||typeof phoneNumberId!=='string')return null
 return {event:'FINISH',wabaId,phoneNumberId}
}
// The Meta Embedded Signup Builder generates these values for standard Cloud API signup.
export const META_SIGNUP_SDK_VERSION = 'v27.0'
export function signupLoginOptions(configId){
 return {config_id:configId,response_type:'code',override_default_response_type:true,extras:{version:'v4',sessionInfoVersion:'3'}}
}
let sdkPromise, sdkKey
export function loadMetaSDK(appId,version){
 const key=appId+':'+version
 if(sdkPromise&&sdkKey===key)return sdkPromise
 sdkKey=key
 sdkPromise=new Promise((resolve,reject)=>{
  const previousInit=window.fbAsyncInit
  let settled=false,script,timer,created=false
  const cleanup=()=>{clearTimeout(timer);if(window.fbAsyncInit===onReady)window.fbAsyncInit=previousInit;if(script){script.removeEventListener('load',init);script.removeEventListener('error',onError)}}
  const fail=message=>{if(settled)return;settled=true;cleanup();if(created)script.remove();reject(Error(message))}
  function init(){
   if(settled||typeof window.FB?.init!=='function'||typeof window.FB?.login!=='function')return
   try{window.FB.init({appId,version,autoLogAppEvents:false,xfbml:false});settled=true;cleanup();resolve(window.FB)}catch{fail('Meta SDK could not initialise.')}
  }
  function onReady(){try{previousInit?.()}finally{init()}}
  function onError(){fail('Meta SDK could not load.')}
  // Register the SDK's readiness callback before loading the script; do not rely on load alone.
  window.fbAsyncInit=onReady
  timer=setTimeout(()=>fail('Meta connection did not load. Check your browser and retry.'),15000)
  if(typeof window.FB?.init==='function'&&typeof window.FB?.login==='function'){init();return}
  script=document.querySelector('script[src="https://connect.facebook.net/en_US/sdk.js"]')
  if(!script){script=document.createElement('script');script.id='facebook-jssdk';script.src='https://connect.facebook.net/en_US/sdk.js';script.async=true;script.defer=true;script.crossOrigin='anonymous';created=true}
  script.addEventListener('load',init);script.addEventListener('error',onError)
  if(created)document.head.appendChild(script)
 }).catch(e=>{sdkPromise=null;throw e})
 return sdkPromise
}
