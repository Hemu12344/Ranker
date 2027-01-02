// Use integer paise throughout, including the review shown before a save.
export const money=paise=>'₹'+(paise/100).toLocaleString('en-IN',{minimumFractionDigits:paise%100?2:0,maximumFractionDigits:2})
export const after=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10)
export const displayDate=day=>new Date(day).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
export const translate=language=>(en,hi,mix)=>language==='hi'?hi:language==='hinglish'?mix||en:en
export const digits=s=>String(s).replace(/[०-९]/gu,d=>String(d.charCodeAt(0)-2406)).trim()
export function paise(s){
 const v=digits(s)
 if(!/^(?:\d{1,7}|\d{1,3}(?:,\d\d)?,\d{3})(?:\.\d{1,2})?$/.test(v))return 0
 const [whole,fraction='']=v.replaceAll(',','').split('.')
 const n=Number(whole)*100+Number(fraction.padEnd(2,'0'))
 return n<=100000000?n:0
}
export function parseList(text){
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 if(lines.length>12||!lines.length)return null
 const result=[]
 for(const line of lines){
  const m=/^([\d०-९]{1,4})\s*[x×*]\s*(.{1,90}?)\s*@\s*₹?\s*([\d०-९,.]+)$/iu.exec(line)
  if(!m||!paise(m[3]))return null
  result.push({description:m[2].trim(),quantity:digits(m[1]),price:digits(m[3])})
 }
 return result
}
export function review(lines){
 const items=lines.map(l=>({description:l.description.trim(),quantity:/^\d+$/.test(digits(l.quantity))?Number(digits(l.quantity)):0,unitMinor:paise(l.price)}))
 const total=items.reduce((s,i)=>s+i.unitMinor*i.quantity,0)
 const valid=items.length<=12&&total>0&&total<=100000000&&items.every(i=>i.unitMinor&&i.quantity>0&&i.quantity<=1000&&i.description.length>0&&i.description.length<=90&&!/[<>\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(i.description))
 return {items,total,valid}
}
export function planFit(data,need,profit){
 const count=Number(digits(need))
 if(!/^\d{1,6}$/.test(digits(need))||count<1)return null
 const current=data.plans.find(p=>p.id===data.plan)
 const target=data.plans.filter(p=>p.id!=='trial'&&p.max>=count).sort((a,b)=>(a.price??Infinity)-(b.price??Infinity))[0]
 return {covered:current.max>=count,target,breakEven:target?.price&&paise(profit)?Math.ceil(target.price/paise(profit)):null}
}
export function quoteText(name,row,language){
 const t=translate(language)
 const lines=[name,t('Estimate','अनुमान','Estimate')+' #'+row._id.slice(-6).toUpperCase(),...row.items.map(i=>i.description+' · '+i.quantity+' × '+money(i.unitMinor)+' = '+money(i.quantity*i.unitMinor)),
 t('Total','कुल','Total')+' '+money(row.totalMinor)]
 if(['accepted','paid'].includes(row.stage))lines.push(t('Received','मिले','Mile')+' '+money(row.receivedMinor),t('Balance','बाकी','Baaki')+' '+money(row.totalMinor-row.receivedMinor))
 else lines.push(t('Valid until','इस दिन तक मान्य','Valid till')+' '+displayDate(row.validUntil))
 return lines.join('\n')
}
