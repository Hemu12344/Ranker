export const fields=['country','state','city','area']
export const norm=v=>String(v??'').normalize('NFKC').trim().toLowerCase()
export const match=(a,q)=>a.find(v=>norm(v)===norm(q))
export function update(b,key,value){
 const next={...b,[key]:value}
 if(norm(b[key])!==norm(value))for(const f of fields.slice(fields.indexOf(key)+1))next[f]=''
 return next
}
export function choices(tree,b){
 const states=Object.keys(tree)
 const cities=tree[match(states,b.state)]||{}
 const districts=Object.keys(cities)
 return {state:states.sort(),city:districts.sort(),area:cities[match(districts,b.city)]||[]}
}
