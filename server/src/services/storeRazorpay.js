import {createHmac,timingSafeEqual} from 'node:crypto'
import {openMerchantSecret} from './storePaymentCrypto.js'
import {merchantMode} from './storeCommerce.js'
function credentials(connection,scope,order){
 if(!connection)throw Error('Merchant account unavailable')
 if(!order?.paymentMode||connection.mode!==order.paymentMode||merchantMode(connection.keyId)!==order.paymentMode||((order.paymentMode==='test')!==(order.testOrder===true)))throw Error('Merchant payment mode mismatch')
 return {keyId:connection.keyId,secret:openMerchantSecret(connection.encryptedSecret,scope)}
}
async function request(auth,path,body){
 const r=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(auth.keyId+':'+auth.secret).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000),redirect:'error'})
 if(!r.ok)throw Error('Merchant payment provider request failed')
 return r.json()
}
export async function createMerchantOrder(connection,scope,order){
 const auth=credentials(connection,scope,order)
 if(!Number.isSafeInteger(order.totalMinor)||order.totalMinor<100||order.currency!=='INR'||order.paymentStatus!=='unpaid'||order.status==='cancelled')throw Error('Order is not payable')
 const result=await request(auth,'orders',{amount:order.totalMinor,currency:'INR',receipt:String(order._id)})
 if(!/^order_[A-Za-z0-9]+$/.test(result.id)||result.amount!==order.totalMinor||result.currency!=='INR')throw Error('Unexpected merchant order response')
 return {keyId:auth.keyId,gatewayOrderId:result.id,amount:result.amount,currency:result.currency}
}
export async function verifyMerchantPayment(connection,scope,order,{gatewayOrderId,paymentId,signature}){
 const auth=credentials(connection,scope,order)
 if(order.merchantKeyId!==auth.keyId)throw Error('Merchant account changed')
 if(!/^order_[A-Za-z0-9]+$/.test(gatewayOrderId)||!/^pay_[A-Za-z0-9]+$/.test(paymentId)||!(/^[a-f0-9]{64}$/i.test(signature))||order.gatewayOrderId!==gatewayOrderId)throw Error('Invalid payment proof')
 const expected=createHmac('sha256',auth.secret).update(gatewayOrderId+'|'+paymentId).digest()
 if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))throw Error('Invalid payment signature')
 const payment=await request(auth,'payments/'+paymentId)
 if(payment.id!==paymentId||payment.order_id!==gatewayOrderId||payment.amount!==order.totalMinor||payment.currency!==order.currency||payment.status!=='captured'||payment.captured!==true)throw Error('Payment not captured or order mismatch')
 return paymentState(payment,order)
}

export function paymentState(payment,order){
 if(!payment||!/^pay_[A-Za-z0-9]+$/.test(payment.id)||payment.order_id!==order.gatewayOrderId||payment.amount!==order.totalMinor||payment.currency!==order.currency)return null
 const refunded=payment.amount_refunded||0
 if(!Number.isSafeInteger(refunded)||refunded<0||refunded>order.totalMinor)return null
 if(payment.status==='refunded'&&refunded===order.totalMinor)return {paymentId:payment.id,status:'refunded',refundedMinor:refunded}
 if(payment.status==='captured'&&payment.captured===true)return {paymentId:payment.id,status:refunded===order.totalMinor?'refunded':'paid',refundedMinor:refunded}
 return null
}
export async function reconcileMerchantOrder(connection,scope,order){
 const auth=credentials(connection,scope,order)
 if(order.merchantKeyId!==auth.keyId||!/^order_[A-Za-z0-9]+$/.test(order.gatewayOrderId||''))throw Error('Merchant order unavailable')
 const data=await request(auth,'orders/'+order.gatewayOrderId+'/payments')
 if(!Array.isArray(data.items))throw Error('Unexpected payment response')
 const matches=data.items.map(p=>paymentState(p,order)).filter(Boolean)
 if(matches.length>1)throw Error('Multiple settled payments require review')
 return matches[0]||null
}
