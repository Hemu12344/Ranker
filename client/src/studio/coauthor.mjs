import {words,plans,editPlan} from './planner.mjs'
import {privateInput} from '../landing/freeTools.mjs'

export const labels={
 headline:['Headline','शीर्षक','Headline'],intro:['Introduction','परिचय','Intro'],action:['Button','बटन','Button'],
 aboutTitle:['Story heading','कहानी का शीर्षक','Story heading'],about:['Story','कहानी','Story'],
 layout:['Layout','लेआउट','Layout'],palette:['Colours','रंग','Rang'],faq:['FAQs','सवाल','FAQ'],
 services:['Offering details','सेवा विवरण','Services ki details'],description:['Product description','उत्पाद विवरण','Product ki details']
}
export const taskLabels={
 website:['Complete website','पूरी वेबसाइट','Poori website'],hero:['Headline, intro & button','शीर्षक, परिचय और बटन','Headline, intro aur button'],
 story:labels.about,look:['Layout & colours','लेआउट और रंग','Layout aur rang'],faq:labels.faq,services:labels.services,product:labels.description
}
const tasks={hero:['headline','intro','action'],story:['aboutTitle','about'],look:['layout','palette'],product:['description'],services:['services'],faq:['faq']}
const caps={headline:120,intro:240,action:40,about:700,aboutTitle:100,description:700}
const check=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!privateInput(s)
const flat=s=>s.replace(/\s+/gu,' ').trim()
export function publicFacts(site,task){
 const items=[...new Set(site.items.map(flat).filter(Boolean))].slice(0,12)
 const context=task==='product'?site.description:
  [site.intro,...(task==='hero'?[site.headline,site.action]:task==='look'?[site.palette,site.layout]:[site.about])].filter(Boolean)
    .filter((s,i,a)=>a.indexOf(s)===i).join(' · ')
 return {name:flat(site.name),context:flat(context||'').slice(0,850),items}
}
export function safeFacts({name,context,items},instruction){
 return check(name,200)&&(!context||check(context,850))&&items.every(s=>check(s,150))&&check(instruction,500)
}
export function checkedProposal(data,task,items){
 const allowed=task==='website'?Object.keys(labels).filter(k=>k!=='description'):tasks[task]
 if(!allowed||!data||!Object.keys(data).length)throw Error('empty')
 for(const [key,value] of Object.entries(data)){
  if(!allowed.includes(key))throw Error('scope')
  if(key==='layout'&&plans.includes(value))continue
  if(key==='palette'&&['Ocean','Moss','Rose'].includes(value))continue
  if(key==='faq'&&Array.isArray(value)&&value.length&&value.length<=4&&value.every(v=>check(v.question,140)&&check(v.answer,400)))continue
  if(key==='services'&&Array.isArray(value)&&value.length&&value.length<=12&&value.every(v=>items.includes(v.name)&&check(v.description,400)))continue
  if(caps[key]&&check(value,caps[key]))continue
  throw Error('bad suggestion')
 }
 return data
}
export const displayValue=value=>Array.isArray(value)?value.map(v=>[v.question||v.name,v.answer||v.description].join(' — ')).join('\n'):value||''
export function withSelection(site,patch){
 const updated={...site,...patch,order:[...site.order]}
 if(patch.services)updated.services=[...(site.services||[]).filter(s=>!patch.services.some(v=>v.name===s.name)),...patch.services]
 for(const [field,id] of [['about','about'],['services','work'],['faq','faq']]){
  if(!patch[field]||updated.order.includes(id))continue
  updated.order.splice(updated.order.includes('contact')?updated.order.indexOf('contact'):updated.order.length,0,id)
 }
 return updated
}

// Device-only writing patterns never use private lead data, invent prices or assume delivery.
export function quickCopy(site,task){
 const t=row=>words(site.lang,row)
 const names=site.items.map(flat).filter(Boolean)
 const first=names.slice(0,3).join(', ').slice(0,170)
 const brand=site.name.trim().slice(0,60)
 const contact=t(['Get in touch','संपर्क करें','Baat karein'])
 const opening=t(['Explore ','देखें · ','Dekhein · '])
 if(task==='product')return {description:[brand,first,site.description||t(['Ask us about options and availability.','विकल्प और उपलब्धता पूछें।','Options aur availability poochein.'])].filter(Boolean).join(' · ').slice(0,700)}
 if(task==='faq')return {faq:[
  {question:t(['What can I ask about?','मैं क्या पूछ सकता हूँ?','Main kya pooch sakta hoon?']),answer:first||brand},
  {question:t(['How do I get a quote?','कीमत कैसे पता करें?','Price kaise pata karein?']),answer:t(['Tell us what you need and when. Ask us to confirm the details and price.','अपनी ज़रूरत और समय बताकर हमसे कीमत और जानकारी की पुष्टि करें।','Apni zaroorat aur timing batayein. Details aur price humse confirm karein.'])}
 ]}
 if(task==='story')return {aboutTitle:t(['Meet ','परिचय · ','Miliye · '])+brand,about:[site.intro,t(['Have a question? Tell us what you’re looking for.','सवाल है? अपनी ज़रूरत बताइए।','Kuch poochna hai? Apni zaroorat batayein.'])].filter(Boolean).join(' ').slice(0,700)}
 if(task==='short')return {intro:site.intro.split(/[.।!?]/u)[0].trim().split(/\s+/u).slice(0,15).join(' ').slice(0,150),action:contact}
 return {headline:(opening+brand).trim(),intro:first||site.intro.slice(0,240),action:contact}
}
export function localIntent(text){
 if(/faq|questions|sawaal|सवाल/i.test(text))return 'faq'
 if(/shorter|concise|chhot|chot[aie]|संक्षिप्त|छोट/i.test(text))return 'short'
 if(/story|about|कहानी/i.test(text))return 'story'
 if(/intro|headline|hero|rewrite|लिख/i.test(text))return 'hero'
 return ''
}
export function localEdit(site,input){
 const clauses=input.split(/\s*;\s*|\s+(?:and|aur|और)\s+(?=(?:hide|add|show|move|gallery|about|dark|light|modern|classic|elegant|blue|green|contact|गैलरी|हरा|नीला|काला|परिचय))/iu)
 if(clauses.length>6)return null
 let next=site
 for(const part of clauses){
  const change=editPlan(next,part)
  if(!change)return null
  next=change
 }
 return next
}
