export const onHold=o=>!!(o.parcel&&(o.parcel.lock||o.parcel.review||o.parcel.step!=='ready'))
export const deliveryEligible=o=>o.status==='confirmed'&&o.fulfillmentMethod==='delivery'&&o.deliveryProgress==='preparing'&&
 !o.testOrder&&!o.refundPending&&!o.refundedMinor&&o.totalMinor>0&&o.totalMinor<5000000&&!o.pointsUsed&&
 /^\+91[6-9]\d{9}$/.test(o.customerPhone)&&/^[1-9]\d{5}$/.test(o.deliveryPin)&&
 o.deliveryAddress?.trim().length>=3&&o.deliveryAddress.length<=190&&
 (o.cash&&!o.paymentMode&&o.paymentStatus==='unpaid'||o.paymentMode==='live'&&o.paymentStatus==='paid')
export function nextAction(o){
 if(o.testOrder||o.paymentMode==='test')return ['test','Simulation only']
 if(o.refundPending)return ['attention','Refund pending · hold dispatch']
 if(o.parcel?.review||o.parcel?.lock)return ['attention','Check carrier before continuing']
 if(['requested','approved','received'].includes(o.returnRequest?.status))return ['returns',({requested:'Review the return',approved:'Check returned items',received:o.returnRequest.exchange?'Hand over replacement':'Check refund and close'})[o.returnRequest.status]]
 if(o.remittance==='discrepancy')return ['attention','Match the courier statement']
 if(o.remittance==='pending')return ['settle','Reconcile cash collected']
 if(o.status==='cancelled')return ['done','Cancelled']
 if(o.status==='fulfilled')return ['done','Completed']
 if(o.paymentStatus==='refunded'||o.refundedMinor)return ['attention','Check refund before fulfilment']
 if(o.paymentMode==='live'&&o.paymentStatus!=='paid')return ['attention','Check gateway · do not pack']
 if(o.status==='pending')return ['accept','Review and confirm']
 if(o.deliveryProgress==='ready')return ['handoff',o.cash?'Collect at pickup':'Confirm pickup']
 if(o.deliveryProgress==='outForDelivery')return ['handoff',o.cash?'Verify cash on delivery':'Confirm delivery']
 if(o.deliveryProgress==='dispatched')return ['handoff','Check delivery progress']
 return ['pack',({created:'Choose courier',assigned:'Request pickup',pickup:'Prepare manifest',ready:'Hand over parcel'})[o.parcel?.step]||'Pack and check items']
}
export function duplicateOrders(orders){
 const phones=new Map(),ids=new Set()
 for(const o of orders){
  if(!o.customerPhone||!o.createdAt||o.testOrder||o.paymentMode==='test'||!['confirmed','pending'].includes(o.status))continue
  const key=JSON.stringify([o.customerPhone,o.totalMinor,o.items.map(i=>[i.productId,i.quantity]).sort()])
  const time=Date.parse(o.createdAt)
  const list=phones.get(key)||[]
  for(const other of list)if(Math.abs(time-other.time)<900000){ids.add(o._id);ids.add(other.id)}
  list.push({time,id:o._id});phones.set(key,list)
 }
 return ids
}
export const workGroup=(o,dupes)=>dupes.has(o._id)?'attention':nextAction(o)[0]
