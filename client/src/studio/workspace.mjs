import {displayValue} from './coauthor.mjs'
import {plan} from './planner.mjs'

export const canManage=user=>['owner','admin'].includes(user?.workspaceRole)
export const premium=page=>['premium','advanced'].includes(page?.websiteTier)
export const workspaceURL=(id,tool='')=>'/dashboard/presence?business='+encodeURIComponent(id)+(tool?'&tool='+tool:'')
export function taskFor(text){
 if(!/^(show|open|manage|edit|update|check|view|my |add |mere |meri |mera |orders? |stock |website |products? |inventory |returns? |discounts? |मेरी|मेरे|ऑर्डर|वेबसाइट)/i.test(text))return ''
 if(/\b(orders?|returns?|dispatch|refunds?)\b|ऑर्डर|रिटर्न/i.test(text))return 'orders'
 if(/\b(inventory|stock|products?)\b|स्टॉक|उत्पाद/i.test(text))return 'products'
 if(/\b(discounts?|offers?|shipping|delivery)\b|ऑफ़र|डिलीवरी/i.test(text))return 'offers'
 if(/\b(edit|manage|update|show|open|badlo|badal)\b|बदल|दिखाओ/i.test(text)&&/website|site|content|वेबसाइट/i.test(text))return 'website'
 return ''
}

export function readDraft(b,page,lang){
 const current=page.draft||page.live
 const copy=current?.website
 const brief=[b.category,b.city,b.description].filter(Boolean).join(' · ')||b.name
 const base=plan(brief,b.name,lang)
 if(!current){
  const items=[...new Set([...(b.services||[]),...(b.products||[])])].slice(0,20).map(v=>v.slice(0,150))
  return {...base,source:b._id,version:page.revision,...(items.length?{items}:{})}
 }
 return {...base,source:b._id,version:page.revision,name:current.name,about:current.about,
  headline:copy?.headline??current.name,intro:copy?.tagline??current.about,action:copy?.cta??base.action,
  aboutTitle:copy?.aboutTitle??base.aboutTitle,layout:copy?.design||base.layout,
  palette:{Ocean:'Ocean',Forest:'Moss',Plum:'Rose'}[current.theme]||base.palette,
  items:current.catalogue,faq:copy?.faq||[],services:copy?.services||[],
  order:[...(current.about?['about']:[]),...(current.catalogue.length?['work']:[]),...(copy?.faq?.length?['faq']:[]),'contact']}
}

// Only reviewed fields are transferred. Settings, media,
// catalogue, checkout, bookings, contact details and prices stay intact.
export function draftChange(b,page,site,options={}){
 if(!premium(page)||!b?._id||!Number.isInteger(page.revision)||page.revision<0)return null
 if(site.source&&(site.source!==b._id||site.version!==undefined&&site.version!==page.revision))return null
 const was=page.draft||page.live||{name:b.name,location:b.city||'',hours:'',whatsapp:'',theme:'Ocean',about:'',
  catalogue:[...new Set([...(b.services||[]),...(b.products||[])])].slice(0,20).map(v=>v.slice(0,150))}
 const website=was.website||{enabled:true,design:site.layout,gallery:false,services:[],faq:[]}
 const diff=[]
 const patch={...website}
 for(const [field,key,max] of [['headline','headline',120],['intro','tagline',240],['action','cta',40],['aboutTitle','aboutTitle',100],['about','about',700]]){
  const from=(key==='about'?was.about:website[key])||''
  const to=site[field]?.trim()
  if(typeof to!=='string'||to.length>max)return null
  if(from!==to)diff.push({field,from,to})
  if(key!=='about')patch[key]=to
 }
 let theme=was.theme
 const record=(field,from,to)=>{
  if(displayValue(from)!==displayValue(to))diff.push({field,from:displayValue(from),to:displayValue(to)})
 }
 if(options.visual){
  if(!['Modern','Elegant','Editorial'].includes(site.layout))return null
  patch.design=site.layout
  record('layout',website.design,patch.design)
  theme={Moss:'Forest',Ocean:'Ocean',Rose:'Plum'}[site.palette]||theme
  record('palette',was.theme,theme)
 }
 if(page.websiteTier==='advanced'&&options.faq){
  if(!site.faq.length||site.faq.length>6||site.faq.some(f=>!f.question.trim()||!f.answer.trim()||f.question.length>140||f.answer.length>400))return null
  patch.faq=site.faq.map(({question,answer})=>({question,answer}))
  record('faq',website.faq,patch.faq)
 }
 if(page.websiteTier==='advanced'&&options.services){
  const allowed=site.services?.filter(s=>was.catalogue.includes(s.name)&&site.items.includes(s.name)&&s.description.trim())||[]
  if(allowed.some(s=>s.description.length>400))return null
  patch.services=[...(website.services||[])]
  for(const {name,description} of allowed){
   const index=patch.services.findIndex(v=>v.name===name)
   if(index===-1)patch.services.push({name,description})
   else patch.services[index]={name,description}
  }
  if(patch.services.length>20)return null
  record('services',website.services,patch.services)
 }
 return {diff,body:{action:'draft',revision:page.revision,profile:{...was,theme,about:site.about.trim(),website:patch}}}
}

// This is a navigation preference only. The server checks every permission.
export function dashboardFor(workspace,user,businessType){
 if(workspace?.advancedAccess&&workspace.advancedAccess.status!=='approved')return 'simple'
 if(['web','team'].includes(workspace?.guidedStart)||user?.workspaceRole!=='owner')return 'advanced'
 if(workspace?.guidedStart==='local'||workspace?.simpleSetup?.first)return 'simple'
 if(businessType)return businessType==='small'?'simple':'advanced'
 return workspace?.simpleSetup?'simple':'advanced'
}
