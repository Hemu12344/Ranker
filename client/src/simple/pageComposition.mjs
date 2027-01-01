export const sections=['Services','Booking','About','Gallery','Reviews','FAQ']
export const limits={headline:120,tagline:240,about:700,cta:40}
export const isStore=p=>['manual','online'].includes(p.website.commerce?.mode)
export function homeRows(p){
 const c=p.website, shop=isStore(p)
 const available={Services:!shop&&p.catalogue.length,Booking:!shop&&c.booking,
  About:p.about,Gallery:c.gallery&&p.photos?.length,Reviews:p.reviews?.length,FAQ:c.faq?.length}
 return (c.sectionOrder||sections).filter(k=>available[k])
}
export function visible(p,key){
 const c=p.website
 return (!isStore(p)||!!(c.sectionOrder||c.hiddenSections))&&!c.hiddenSections?.includes(key)
}
export function arrange(p,key,before){
 const rows=homeRows(p)
 if(!rows.includes(key)||key===before||(before&&!rows.includes(before)))return p
 const c=p.website, order=[...(c.sectionOrder||sections)]
 const hidden=new Set(isStore(p)&&!c.hiddenSections&&!c.sectionOrder?sections:c.hiddenSections)
 if(before){
  const i=order.indexOf(key),j=order.indexOf(before)
  order.splice(i,1)
  order.splice(j,0,key)
  return {...p,website:{...c,sectionOrder:order,hiddenSections:[...hidden]}}
 }
 // Old stores with neither array set have no secondary blocks. Show just the selected one.
 if(hidden.has(key))hidden.delete(key)
 else hidden.add(key)
 return {...p,website:{...c,sectionOrder:order,hiddenSections:[...hidden]}}
}
export function replaceCopy(p,key,value){
 if(!Object.hasOwn(limits,key)||typeof value!=='string'||value.length>limits[key])return p
 return key==='about'?{...p,about:value}:{...p,website:{...p.website,[key]:value}}
}
export function history(state,action){
 const {past,now,future}=state
 if(action==='undo')return past.length?{past:past.slice(0,-1),now:past.at(-1),future:[now,...future]}:state
 if(action==='redo')return future.length?{past:[...past,now],now:future[0],future:future.slice(1)}:state
 if(now===action.page)return state
 // Group consecutive keystrokes so undo restores a sentence rather than a single letter.
 const append=!action.typing||action.typing!==state.typing
 return {past:append?[...past.slice(-29),now]:past,now:action.page,future:[],typing:action.typing}
}
