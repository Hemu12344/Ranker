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
let sdkPromise, sdkKey
export function loadMetaSDK(appId,version){
 const key=appId+':'+version
 if(sdkPromise&&sdkKey===key)return sdkPromise
 sdkKey=key
 sdkPromise=new Promise((resolve,reject)=>{
  const init=()=>{try{window.FB.init({appId,version,autoLogAppEvents:false,xfbml:false});resolve(window.FB)}catch{reject(Error('Meta SDK could not initialise.'))}}
  if(window.FB){init();return}
  const script=document.createElement('script');script.src='https://connect.facebook.net/en_US/sdk.js';script.async=true;script.crossOrigin='anonymous'
  const timer=setTimeout(()=>reject(Error('Meta connection did not load. Check your browser and retry.')),15000)
  script.onload=()=>{clearTimeout(timer);init()};script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Meta SDK could not load.'))}
  document.head.appendChild(script)
 }).catch(e=>{sdkPromise=null;throw e})
 return sdkPromise
}
