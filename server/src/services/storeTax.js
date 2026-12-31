import PDFDocument from 'pdfkit'
import mongoose from 'mongoose'
import {z} from 'zod'
import StoreOrder from '../models/StoreOrder.js'

const state=z.string().regex(/^(0[1-9]|[12]\d|3[0-8]|97)$/)
const rate=z.number().int().min(0).max(10000)
export const productTax=z.object({hsn:z.string().regex(/^\d{4}(\d{2}){0,2}$/),rateBps:rate}).strict()
export const sellerTax=z.object({
 gstin:z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/),
 legalName:z.string().trim().min(1).max(120),address:z.string().trim().min(5).max(300),
 shippingRateBps:rate
}).strict().refine(value=>state.safeParse(value.gstin.slice(0,2)).success)
const Counter=mongoose.model('StoreDraftCounter',new mongoose.Schema({_id:String,value:Number}))

// Round cumulative allocations so line totals always sum to the checkout amount.
export function allocate(order){
 const subtotal=order.items.reduce((n,i)=>n+i.quantity*i.unitPriceMinor,0)
 const discount=order.discountMinor||0
 let running=0,allocated=0
 return order.items.map(i=>{
  const gross=i.unitPriceMinor*i.quantity
  running+=gross
  const through=subtotal?Number(BigInt(discount)*BigInt(running)/BigInt(subtotal)):0
  const net=gross-(through-allocated)
  allocated=through
  return net
 })
}
export function splitTax(gross,rateBps,local){
 const tax=Math.round(gross*rateBps/(10000+rateBps))
 const cgst=local?Math.floor(tax/2):0
 return {gross,taxable:gross-tax,cgst,sgst:local?tax-cgst:0,igst:local?0:tax}
}
export function draftLines(order,destination,credit=false){
 const local=destination===order.seller.gstin.slice(0,2)
 const gross=allocate(order)
 const lines=order.items.map((item,index)=>{
  const quantity=credit?order.returnRequest.quantities?.[index]??item.quantity:item.quantity
  const amount=Math.round(gross[index]*quantity/item.quantity)
  return {name:item.name+' '+(item.variantLabel||''),quantity,hsn:item.tax.hsn,rate:item.tax.rateBps,...splitTax(amount,item.tax.rateBps,local)}
 }).filter(line=>line.quantity)
 if(order.shippingMinor&&(!credit||order.returnRequest.refundMinor===order.totalMinor||!order.returnRequest.quantities?.length)){
  lines.push({name:'Delivery',quantity:1,hsn:'-',rate:order.seller.shippingRateBps,...splitTax(order.shippingMinor,order.seller.shippingRateBps,local)})
 }
 return lines
}
export function financialYear(date){
 const india=new Date(date.getTime()+19800000)
 const start=india.getUTCFullYear()-(india.getUTCMonth()<3?1:0)
 return String(start).slice(-2)+String(start+1).slice(-2)
}
const money=n=>(n/100).toFixed(2)
function pdf(res,doc){
 const file=new PDFDocument({size:'A4',margin:44})
 res.attachment(doc.number+'.pdf')
 file.pipe(res)
 function header(){
  file.font('Helvetica-Bold').fontSize(17).fillColor('#42238b').text('DRAFT   /   '+(doc.credit?'CREDIT NOTE':'GST INVOICE'))
  file.fontSize(10).fillColor('#31334b').text('For review only. Not valid for tax filing or input tax credit.').moveDown()
 }
 header()
 file.text(doc.number+'    '+new Date(doc.date).toISOString().slice(0,10)+'    INR')
 if(doc.original)file.text('Original draft: '+doc.original)
 file.fontSize(13).text(doc.seller.legalName).font('Helvetica').fontSize(10).text(doc.seller.address)
 file.text('GSTIN '+doc.seller.gstin+'    Place of supply '+doc.destination).moveDown()
 file.text('Buyer: '+doc.buyer).text('Order: '+doc.reference).moveDown()
 const keys=['taxable','cgst','sgst','igst','gross']
 const totals=keys.map(()=>0)
 for(const row of doc.lines){
  if(file.y>668){file.addPage();header()}
  file.font('Helvetica-Bold').fontSize(10).text(row.name+' x '+row.quantity+'   |   HSN/SAC '+row.hsn+'   |   '+row.rate/100+'%')
  file.font('Helvetica').fontSize(9).text(keys.map((k,i)=>{
   totals[i]+=row[k]
   return k.toUpperCase()+' '+money(row[k])
  }).join('     ')).moveDown()
 }
 if(file.y>700){file.addPage();header()}
 file.font('Helvetica-Bold').fontSize(11).text('Totals after discounts (INR)').moveDown(.4)
 file.fontSize(9).text(keys.map((k,i)=>k.toUpperCase()+' '+money(totals[i])).join('     '))
 file.end()
}

export function registerTax(router,storeAllowed,roles){
 router.post('/manage/:id/orders/:orderId/tax-draft',storeAllowed,roles('owner'),async(req,res)=>{
  const input=z.object({destination:state,credit:z.boolean(),format:z.enum(['pdf','csv'])}).strict().safeParse(req.body)
  if(!input.success||!mongoose.isObjectIdOrHexString(req.params.orderId))return res.status(400).json({message:'Check the two-digit place of supply code.'})
  const {destination,credit,format}=input.data
  const field=credit?'creditDraft':'invoiceDraft'
  const doc=await mongoose.connection.transaction(async session=>{
   const o=await StoreOrder.findOne({...req.pageScope,_id:req.params.orderId}).select('+seller +invoiceDraft +creditDraft').session(session)
   if(!o||o.testOrder||o.status!=='fulfilled'||!o.seller||o.items.some(i=>!i.tax))return null
   if(o[field])return o[field].destination===destination?o[field]:null
   if(credit&&(o.returnRequest?.status!=='closed'||o.returnRequest?.exchange||o.invoiceDraft?.destination!==destination))return null
   const date=new Date(),year=financialYear(date)
   const counter=await Counter.findByIdAndUpdate([o.workspaceId,o.businessId,year,field].join('-'),{$inc:{value:1}},{upsert:true,returnDocument:'after',session})
   const number=(credit?'DC':'DI')+year+'-'+String(counter.value).padStart(6,'0')
   const snapshot={number,date,credit,destination,seller:o.seller,buyer:o.customerName,reference:o.reference,lines:draftLines(o,destination,credit),original:credit?o.invoiceDraft.number:null}
   o[field]=snapshot
   await o.save({session})
   return snapshot
  })
  if(!doc)return res.status(409).json({message:'Check the saved place of supply, seller and product tax details. Credit requires an original draft and closed return.'})
  if(format==='pdf')return pdf(res,doc)
  res.attachment(doc.number+'.csv')
  res.send(['Draft,Place,HSN,Quantity,Rate,Taxable,CGST,SGST,IGST,Total',...doc.lines.map(r=>[doc.number,doc.destination,r.hsn,r.quantity,r.rate/100,...[r.taxable,r.cgst,r.sgst,r.igst,r.gross].map(money)].join(','))].join('\r\n'))
 })
}
