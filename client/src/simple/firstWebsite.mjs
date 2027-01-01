import {validPresentation} from './presentation.mjs'
import {privateInput} from '../landing/freeTools.mjs'
import {draftKey} from './draft.mjs'
import {looks,businessKind} from './styles.mjs'
import {trades,detectTrade} from './tradeDirections.mjs'

const slot='growbhaya:work-preview:v1'
const life=30*60*1000
const known=new Set(['craft','food','retail','beauty','care','fashion','fitness','learn','service','other',...Object.keys(trades)])
export const validWork=work=>typeof work==='string'&&work.trim().length>=2&&work.length<=180&&/\p{L}/u.test(work)&&!privateInput(work)&&!/(?:\p{N}[ .()+-]*){8,}/u.test(work)
export const workFamily=work=>detectTrade(work)||businessKind(work)
const marks=['landscape','making','sound','signature']
export function workMark(work){
 if(/agri|farm|soil|drone|garden|floris|nursery|plant|khet|mitti|खेत|कृषि|पौध|मिट्टी|बाग|फूल|ड्रोन/i.test(work))return 'landscape'
 if(/wood|carpen|handmade|print|potter|carv|फर्नीचर|कला|लकड़ी|कारीगर|बढ़ई|प्रिंट/i.test(work))return 'making'
 if(/music|sound|singer|audio|recording|dance|संगीत|गायक|गीत|नृत्य/i.test(work))return 'sound'
 return 'signature'
}
export function directions(work,proposal){
 const family=known.has(proposal?.family)?proposal.family:workFamily(work)
 const mark=family==='other'?(marks.includes(proposal?.mark)?proposal.mark:workMark(work)):undefined
 const options=looks(family)
 const ranked=Array.isArray(proposal?.order)?proposal.order.map(name=>options.find(item=>item.design===name)):null
 return {family,mark,options:Array.isArray(ranked)&&ranked.length===3&&ranked.every(Boolean)&&new Set(ranked).size===3?ranked:options}
}
export function forgetWork(storage){
 try{storage.removeItem(slot)}catch{ /* Optional on this device. */ }
}
export function saveWork(storage,key,values,now=Date.now()){
 if(!key||!validWork(values?.work))return false
 const {work,family,mark,design,language,order,channel,presentation}=values
 try{
  storage.setItem(slot,JSON.stringify({key,work,family,mark,design,language,order,channel,presentation,expires:now+life}))
  return true
 }catch{return false}
}
export function handoffWork(storage,payload,preview){
 const {user,workspace}=payload||{}
 if(!preview?.firstWork||payload?.created===false||workspace?.guidedStart!=='local'||
    ![user?.id,workspace.id].every(id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)))return false
 return saveWork(storage,draftKey(user.id,workspace.id),{work:preview.firstWork,language:preview.language})
}
export function readWork(storage,key,now=Date.now()){
 try{
  const data=JSON.parse(storage.getItem(slot))
  if(key&&data?.key===key&&Number.isFinite(data.expires)&&data.expires>now&&data.expires<=now+life&&validWork(data.work)){
   const result={work:data.work}
   if(['store','website'].includes(data.channel))result.channel=data.channel
   if(['hi','hinglish','en'].includes(data.language))result.language=data.language
   if(known.has(data.family)&&looks(data.family).some(x=>x.design===data.design))Object.assign(result,{family:data.family,design:data.design})
   if(known.has(data.family)&&Array.isArray(data.order)&&data.order.length===3&&
     new Set(data.order).size===3&&data.order.every(k=>looks(data.family).some(x=>x.design===k))){
    result.family=data.family
    result.order=data.order
   }
   if(result.family==='other'&&marks.includes(data.mark))result.mark=data.mark
   if(validPresentation(data.presentation)&&result.design===data.presentation.design)result.presentation=data.presentation
   return result
  }
 }catch{ /* Start a new private prompt. */ }
 forgetWork(storage)
 return {}
}
