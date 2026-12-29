import {createHmac,timingSafeEqual} from 'node:crypto'
import {openMerchantSecret} from './storePaymentCrypto.js'
function credentials(connection,scope){
 if(connection.mode!=='test'||!connection.keyId.startsWith('rzp_test_'))throw Error('Only test payments enabled')
 return {keyId:connection.keyId,secret:openMerchantSecret(connection.encryptedSecret,scope)}
}
async function request(auth,path,body){
 const r=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(auth.keyId+':'+auth.secret).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000),redirect:'error'})
 if(!r.ok)throw Error('Merchant payment provider request failed')
 return r.json()
}
export async function createMerchantOrder(connection,scope,order){
 const auth=credentials(connection,scope)
 if(!Number.isSafeInteger(order.totalMinor)||order.totalMinor<100||order.currency!=='INR'||order.paymentStatus!=='unpaid'||order.status==='cancelled')throw Error('Order is not payable')
 const result=await request(auth,'orders',{amount:order.totalMinor,currency:'INR',receipt:String(order._id)})
 if(!/^order_[A-Za-z0-9]+$/.test(result.id)||result.amount!==order.totalMinor||result.currency!=='INR')throw Error('Unexpected merchant order response')
 return {keyId:auth.keyId,gatewayOrderId:result.id,amount:result.amount,currency:result.currency}
}
export async function verifyMerchantPayment(connection,scope,order,{gatewayOrderId,paymentId,signature}){
 const auth=credentials(connection,scope)
 if(!/^order_[A-Za-z0-9]+$/.test(gatewayOrderId)||!/^pay_[A-Za-z0-9]+$/.test(paymentId)||!(/^[a-f0-9]{64}$/i.test(signature))||order.gatewayOrderId!==gatewayOrderId)throw Error('Invalid payment proof')
 const expected=createHmac('sha256',auth.secret).update(gatewayOrderId+'|'+paymentId).digest()
 if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))throw Error('Invalid payment signature')
 const payment=await request(auth,'payments/'+paymentId)
 if(payment.id!==paymentId||payment.order_id!==gatewayOrderId||payment.amount!==order.totalMinor||payment.currency!==order.currency||payment.status!=='captured'||payment.captured!==true)throw Error('Payment not captured or order mismatch')
 return {paymentId,gatewayOrderId,amount:payment.amount,currency:payment.currency}
}
