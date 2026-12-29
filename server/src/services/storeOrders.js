import {createHash} from 'node:crypto'
export function orderRequestHash({name,phone,items,testOrder}){
 const canonical=items.map(i=>[i.productId.toLowerCase(),i.quantity]).sort((a,b)=>a[0].localeCompare(b[0]))
 return createHash('sha256').update(JSON.stringify([name,phone,canonical,!!testOrder])).digest('hex')
}
export function publicOrder(order){
 return {reference:order.reference,totalMinor:order.totalMinor,currency:order.currency,status:order.status,paymentStatus:order.paymentStatus,testOrder:order.testOrder===true,paymentAttempt:order.paymentAttempt||null,refundedMinor:order.refundedMinor||0}
}
export function testCheckoutEnabled(env=process.env){
 return env.STORE_TEST_CHECKOUT==='true'&&/^[a-f0-9]{64}$/i.test(env.STORE_PAYMENT_ENCRYPTION_KEY||'')
}
export function canTransitionOrder(order,target){
 if(order.status===target)return true
 if(order.testOrder)return false
 const allowed={pending:['confirmed','cancelled'],confirmed:['fulfilled','cancelled'],fulfilled:[],cancelled:[]}
 return !!allowed[order.status]?.includes(target)&&!(target==='cancelled'&&order.paymentStatus==='paid')
}
