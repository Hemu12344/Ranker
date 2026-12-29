export function businessLink(page,business,tool){
 const query=new URLSearchParams()
 if(business)query.set('business',business)
 if(tool)query.set('tool',tool)
 return '/dashboard'+(page==='overview'?'':'/'+page)+(query.size?'?'+query.toString():'')
}
export function filterStoreProducts(products,query='',sort='featured',category=''){
 const q=query.trim().toLowerCase()
 return (products||[]).filter(p=>(!category||productCategory(p)===category)&&[p.name,p.description,p.sku,p.category,p.variantGroup,p.variantLabel].filter(Boolean).join(' ').toLowerCase().includes(q)).sort((a,b)=>sort==='price-low'?a.priceMinor-b.priceMinor:sort==='price-high'?b.priceMinor-a.priceMinor:sort==='name'?a.name.localeCompare(b.name):0)
}

export function productCategory(p){return p.category?.trim()||'General'}
export function productCategories(products){return [...new Set((products||[]).map(productCategory))].sort((a,b)=>a.localeCompare(b))}
export function orderProgress(order){
 if(order.testOrder)return ['Test order — no fulfilment']
 if(order.status==='cancelled')return ['Order cancelled']
 const steps=['Order placed']
 if(['confirmed','fulfilled'].includes(order.status))steps.push('Confirmed')
 if(order.deliveryProgress==='ready')steps.push('Ready for pickup')
 if(['dispatched','outForDelivery'].includes(order.deliveryProgress))steps.push('Dispatched')
 if(order.deliveryProgress==='outForDelivery')steps.push('Out for delivery')
 if(order.status==='fulfilled')steps.push('Delivered / collected')
 return steps
}
export function cleanCart(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return {}
 return Object.fromEntries(Object.entries(value).filter(([id,n])=>/^[a-f0-9]{24}$/i.test(id)&&Number.isSafeInteger(n)&&n>0&&n<=100).slice(0,20))
}

// Groups are scoped to the published catalogue and category; each option is a
// separate SKU with its own price, stock and immutable cart identity.
export function groupStoreProducts(products){
 const groups=new Map()
 for(const product of products||[]){
  const group=product.variantGroup?.trim()
  const isVariant=Boolean(group&&product.variantLabel?.trim())
  const key=isVariant?'group:'+JSON.stringify([productCategory(product),group.toLowerCase()]):'sku:'+product._id
  if(!groups.has(key))groups.set(key,{key,name:isVariant?group:product.name,options:[]})
  groups.get(key).options.push(product)
 }
 return [...groups.values()]
}
export function productDisplayName(product){
 return product.name+(product.variantLabel?' · '+product.variantLabel:'')
}
