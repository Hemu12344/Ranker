import {publicLabel,privateInput} from '../landing/freeTools.mjs'
import {validChoice} from '../simple/startChoice.mjs'
import {sensitive} from '../simple/entryDraft.mjs'

// Keep the actual brief out of the URL and browser history. A single-use,
// in-memory handoff is valid only for the immediately requested registration.
let pending=null
export function profileFor({name,city,offer,language,category,theme}){
 const style={Avenue:'Modern',Muse:'Editorial',Pulse:'Elegant'}
 if(!Object.hasOwn(style,theme)||!validChoice('local',language))return null
 if(![name,city,offer,category].every(s=>typeof s==='string'&&s.trim()&&!privateInput(s)&&!sensitive(s)))return null
 if(!publicLabel(name)||!publicLabel(city)||offer.length>180||category.length>180)return null
 return {step:'review',name:publicLabel(name),city:publicLabel(city),offer:offer.trim(),category,language,preferredDesign:style[theme],siteChoices:['items','orders']}
}
export function prepareRegistration(info){
 const draft=profileFor(info)
 if(!draft)return null
 const key=crypto.randomUUID()
 pending={key,draft}
 return key
}
export function shopForRegistration(key,language){
 return key&&pending?.key===key&&pending.draft.language===language?pending.draft:null
}
export function forgetRegistration(){pending=null}

export function storeRequest(input){
 return /\b(?:online store|online shop|ecommerce|e-commerce|store|shop|dukaan|dukan)\b|दुकान|स्टोर/iu.test(input)
}
export function storeFields(input){
 if(typeof input!=='string'||privateInput(input)||sensitive(input))return null
 const text=input.trim()
 const parts=text.split(/\s*\|\s*/u)
 if(parts.length===3){
  const [name,city,offer]=parts
  return publicLabel(name)&&publicLabel(city)&&offer.length<=180&&/\p{L}/u.test(offer)?{name,city,offer}:null
 }
 // Parse facts only. Never turn a generated suggestion into a price.
 const match=text.match(/^(?:(.+?)\s*:\s*)?(?:i sell|we sell|selling|(?:.*?\b)?(?:shop|store) for)\s+(.+?)\s+in\s+([^,.!?]+)[.!]?$/i)
 if(match&&publicLabel(match[3])&&match[2].length<=180)return {name:publicLabel(match[1]||''),city:match[3],offer:match[2]}
 const india=text.match(/^(.{2,60}?)\s+(?:me|mein|mai|में)\s+(.{2,160}?)\s+(?:ki|ka|की|का)\s+(?:dukaan|dukan|shop|store|दुकान|स्टोर)/iu)
 return india&&publicLabel(india[1])?{name:'',city:india[1],offer:india[2]}:null
}
let request=''
export function sendStoreRequest(input){request=input}
export function peekStoreRequest(){return request}
export function clearStoreRequest(){request=''}
