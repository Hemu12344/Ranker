import {digits} from './entryConversation.mjs'

export function identifier(value){
  if(typeof value!=='string'||value.length>254)return null
  const text=value.trim()
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))return {email:text.toLowerCase()}
  const number=digits(text).replace(/[\s()-]/g,'').replace(/^(?:\+91|91|0)(?=[6-9]\d{9}$)/,'')
  return /^[6-9]\d{9}$/.test(number)?{phone:number}:null
}

const strings={
  id:['Mobile number or email','मोबाइल नंबर या ईमेल','Mobile number ya email'],
  hint:['Indian mobile number or email address','भारतीय मोबाइल नंबर या ईमेल','Indian mobile number ya email'],
  invalid:['Enter a valid email or a 10-digit Indian mobile number.','सही ईमेल या 10 अंकों का भारतीय मोबाइल नंबर लिखें।','Sahi email ya 10 digit ka Indian mobile number daalein.'],
  mobileOff:['Mobile sign-in is not active yet. Use your account email or Google.','अभी मोबाइल से लॉग इन शुरू नहीं हुआ है। खाते का ईमेल या Google चुनें।','Mobile login abhi active nahi hai. Account ka email ya Google use karein.'],
  method:['How would you like to sign in?','लॉग इन कैसे करेंगे?','Kaise login karna chahenge?'],
  otp:['Send a one-time code','ओटीपी भेजें','OTP bhejein'],
  pass:['Use password','पासवर्ड से लॉग इन करें','Password use karein'],
  sent:['If this is a verified account, a code will arrive shortly. It expires in 5 minutes.','अगर खाता सत्यापित है तो जल्द ही कोड आएगा। कोड 5 मिनट तक मान्य है।','Verified account hai toh jaldi OTP aayega. Ye 5 minute tak valid hai.'],
  edit:['Change','बदलें','Badlein'],
  wrong:['Check the code or request a new one.','कोड जाँचें या नया कोड मँगाएँ।','OTP check karein ya naya mangwayein.'],
  failed:['We couldn’t sign you in. Check your details and try again.','लॉग इन नहीं हुआ। जानकारी जाँचकर फिर कोशिश करें।','Login nahi hua. Details check karke phir try karein.'],
  unavailable:['Codes are unavailable. Try your password or Google.','कोड अभी उपलब्ध नहीं है। पासवर्ड या Google चुनें।','OTP abhi available nahi hai. Password ya Google try karein.'],
  or:['or','या','ya'],
}
export function signInCopy(language){
  const i={hi:1,hinglish:2}[language]||0
  return Object.fromEntries(Object.entries(strings).map(([key,row])=>[key,row[i]]))
}
