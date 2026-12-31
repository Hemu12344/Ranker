// This draft contains labels only. Commerce products, SKUs and stock use the store API.
export const batchLimit=5
export const pageLimit=20
const key=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
const contact= /@|https?:|www\.|(?:aadh?aar|uidai|mobile|phone|pan card|upi|whatsapp|आधार|मोबाइल|फ़ोन|फोन|संपर्क)/iu
const amount=/(?:₹|[$€£]|(?:^|\s)(?:rs\.?|inr|rupees?|rupaye|रुपये|रु\.?)(?:\s|$))/iu
const heading=/^(menu|products?|price list|catalogue|services?|items?|मेन्यू|सूची)$/iu
export function allowedName(s) {
  return typeof s==='string' && s.trim().length>0 && s.length<=150 && /\p{L}/u.test(s) &&
    !/[\p{N}\p{Cc}\p{Cf}<>]/u.test(s) && !contact.test(s) && !amount.test(s) && !heading.test(s.trim())
}
export function additions(existing,text,source='list') {
  const seen=new Set(existing.map(key))
  const names=[]
  let skipped=0
  const lines=text.split(/[\r\n।]+/u)
  for (const line of lines) {
    if(!line.trim())continue
    // Do not salvage fragments of contact details or ID numbers from a line.
    if(contact.test(line)||line.replace(/[^\p{N}]/gu,'').length>=7){skipped++;continue}
    for (const part of source==='photo'?[line]:line.split(/[,،;]+|\s+(?:and|aur|और)\s+/iu)) {
      const name=part.trim().replace(/^[•*-]\s+/u,'').replace(/\s+/gu,' ')
      if(!name)continue
      if(!allowedName(name)||seen.has(key(name))||names.length>=batchLimit||existing.length+names.length>=pageLimit) {
        skipped++
        continue
      }
      names.push(name)
      seen.add(key(name))
    }
  }
  return {names,skipped}
}
export function validBatch(existing,names) {
  return Array.isArray(names)&&names.length>0&&names.length<=batchLimit&&existing.length+names.length<=pageLimit&&
    names.every(allowedName)&&new Set([...existing,...names].map(key)).size===new Set(existing.map(key)).size+names.length
}
export function appendLabels(profile,names){
  if(!validBatch(profile.catalogue,names))throw new Error('Invalid catalogue additions')
  const next={...profile,catalogue:[...profile.catalogue,...names.map(n=>n.trim())]}
  // Old drafts may have more price fields than items. Do not carry an orphan price onto a new label.
  if(profile.prices)next.prices=next.catalogue.map((_,i)=>i<profile.catalogue.length?(profile.prices[i]||''):'')
  return next
}

// Reject oversized and spoofed headers before decoding the bitmap. PNG and JPEG only.
export function photoSize(type,bytes) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let width=0,height=0
  if(type==='image/png'&&bytes.length>=24&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&
    view.getUint32(8)===13&&view.getUint32(12)===0x49484452) {
    width=view.getUint32(16);height=view.getUint32(20)
  }else if(type==='image/jpeg'&&bytes.length>12&&view.getUint16(0)===0xffd8){
    let i=2
    while(i+9<bytes.length&&bytes[i]===255){
      const tag=bytes[i+1],len=view.getUint16(i+2)
      if(len<2||i+2+len>bytes.length||tag===0xda)break
      if([0xc0,0xc1,0xc2].includes(tag)&&len>=8){
        height=view.getUint16(i+5);width=view.getUint16(i+7);break
      }
      i+=len+2
    }
  }
  if(!width||!height||Math.max(width,height)>6000||width*height>13500000)throw Error('Unsupported photo')
  return {width,height}
}
