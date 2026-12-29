export function businessLink(page,business,tool){
 const query=new URLSearchParams()
 if(business)query.set('business',business)
 if(tool)query.set('tool',tool)
 return '/dashboard'+(page==='overview'?'':'/'+page)+(query.size?'?'+query.toString():'')
}
export function filterStoreProducts(products,query='',sort='featured'){
 const q=query.trim().toLowerCase()
 return (products||[]).filter(p=>[p.name,p.description,p.sku].filter(Boolean).join(' ').toLowerCase().includes(q)).sort((a,b)=>sort==='price-low'?a.priceMinor-b.priceMinor:sort==='price-high'?b.priceMinor-a.priceMinor:sort==='name'?a.name.localeCompare(b.name):0)
}
