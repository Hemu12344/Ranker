// A stable SKU makes retry of a lost response safe under the existing per-shop
// unique index. A collision requires manual review in the product manager.
export function stockEntry(names,name,price,quantity){
  if(!name||!names.includes(name)||!/^\d{1,7}(?:\.\d{1,2})?$/.test(price)||!/^\d{1,7}$/.test(quantity))return null
  const priceMinor=Math.round(Number(price)*100),stock=Number(quantity)
  if(priceMinor<1||stock<1||priceMinor>100000000||stock>1000000)return null
  const sku='LOCAL-'+name.normalize('NFKC').trim().toUpperCase().replace(/\s+/g,'-').slice(0,70)
  return {name,priceMinor,stock,sku,active:true,description:''}
}
