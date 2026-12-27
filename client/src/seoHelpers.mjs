export function draft(b){
 const offer=b.services?.[0]||b.products?.[0]||b.category
 return {title:[offer,b.city].filter(Boolean).join(' in ')+' | '+b.name,description:b.description?.trim()||[b.name,offer,b.city].filter(Boolean).join(' · ')}
}
const esc=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function tags(title,description){
 return '<title>'+esc(title.trim())+'</title>\n<meta name="description" content="'+esc(description.trim())+'">\n<meta property="og:title" content="'+esc(title.trim())+'">'
}
export function compare(a,old){
 if(!a||!old||!a.url||a.url!==old.url)return null
 const changes={fixed:[],regressed:[]}
 for(const c of a.checks){
  const prev=old.checks.find(x=>x.key===c.key)
  if(!prev||prev.status===c.status)continue
  changes[c.status==='passed'?'fixed':'regressed'].push(c.title)
 }
 return changes
}
