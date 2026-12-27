export const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export function splitItems(text){
 const seen=new Set()
 return String(text??'').split(/[,\n]/).map(x=>x.trim()).filter(x=>{let k=norm(x);if(!k||seen.has(k))return false;seen.add(k);return true})
}
export function matchCategories(rows,name,category){
 const q=norm(category||name),words=q.split(' ').filter(w=>w.length>=3)
 if(q.length<2)return []
 return rows.map(row=>{
  const label=norm(row.name),terms=(row.terms||[]).map(norm)
  let score=0
  for(const t of [label,...terms]){
   if(!t)continue
   if(t===q)score=Math.max(score,100)
   else if(t.startsWith(q))score=Math.max(score,75)
   else if((' '+q+' ').includes(' '+t+' ')&&t.length>=3)score=Math.max(score,60+t.length/100)
   else if(words.some(w=>w.length>=3&&t.split(' ').some(v=>v===w||v.startsWith(w)||w.startsWith(v)&&v.length>=4)))score=Math.max(score,35)
  }
  return {name:row.name,score}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,6).map(x=>x.name)
}
export function buildIdeas(rows,b){
 const cat=b.category.trim(),name=b.name.trim(),city=b.city.trim(),area=b.area.trim(),loc=area&&city?area+', '+city:city||area
 const terms=rows.find(x=>norm(x.name)===norm(cat))?.terms||[]
 const ideas=splitItems(terms.join(',')).filter(x=>norm(x)!==norm(cat)).slice(0,8)
 const offers=splitItems([b.services,b.products].join(','))
 const keywords=[]
 for(const item of splitItems([cat,...offers].join(','))) {
  if(city)keywords.push(item+' in '+city)
  if(area&&city&&norm(area)!==norm(city))keywords.push(item+' in '+area+' '+city)
 }
 if(name&&city)keywords.unshift(name+' '+city)
 return {categories:matchCategories(rows,name,cat),related:ideas,keywords:splitItems(keywords.join(',')).slice(0,8),
 description:name&&cat&&loc?name+' is a '+cat.toLowerCase()+' business based in '+loc+'.':'',
 audiences:cat&&city?['People looking for '+cat.toLowerCase()+' in '+city]:[]}
}
