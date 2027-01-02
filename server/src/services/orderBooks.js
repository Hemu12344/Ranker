// INR payment register, not a substitute for a filed GST invoice. No buyer details leave this module.
import {draftLines} from './storeTax.js'
export function settlement(o){
 const total=o.totalMinor,refund=o.refundedMinor||0
 if(o.testOrder||o.paymentMode==='test'||o.status!=='fulfilled'||!['paid','refunded'].includes(o.paymentStatus)||
  !Number.isSafeInteger(total)||!Number.isSafeInteger(refund)||refund<0||refund>total||
  (o.paymentStatus==='refunded'&&total!==refund))return null
 const id=String(o._id)
 const account=o.cash?'Cash clearing':'Payment clearing'
 const journal=[[account,total,0],['Sales including tax',0,total]]
 if(refund)journal.push(['Sales returns',refund,0],[account,0,refund])
 const record={id,date:o.fulfilledAt||o.paidAt,total,refund,net:total-refund,journal}
 if(o.invoiceDraft)record.draft=o.invoiceDraft.number
 return record
}
export function invoice(o,destination){
 const summary=settlement(o)
 if(!summary)return null
 const details=o.items.map(i=>({name:i.name,variant:i.variantLabel,quantity:i.quantity,price:i.unitPriceMinor}))
 const info={...summary,details,discount:o.discountMinor||0,shipping:o.shippingMinor||0,points:o.pointsUsed||0}
 if(o.seller&&o.items.every(i=>i.tax)&&/^(0[1-9]|[12]\d|3[0-8]|97)$/.test(destination)){
  const lines=draftLines(o,destination)
  if(lines.reduce((a,b)=>a+b.gross,0)===o.totalMinor)Object.assign(info,{seller:o.seller,lines,destination})
 }
 return info
}
export function csv(rows){
 return ['Posting key,Order,Date,Account,Debit INR,Credit INR',...rows.flatMap(r=>r.journal.map(([account,d,c],i)=>
  ['GB-'+r.id+'-'+i,r.id,r.date?new Date(r.date).toISOString().slice(0,10):'',account,(d/100).toFixed(2),(c/100).toFixed(2)].join(',')))].join('\r\n')
}
