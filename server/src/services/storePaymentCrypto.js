import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
function key(env){
 const raw=env.STORE_PAYMENT_ENCRYPTION_KEY
 if(!/^[a-f0-9]{64}$/i.test(raw||''))throw new Error('Merchant credential encryption unavailable')
 return Buffer.from(raw,'hex')
}
function binding(scope){return Buffer.from('store-payment:v1:'+String(scope.workspaceId)+':'+String(scope.businessId))}
export function sealMerchantSecret(secret,scope,env=process.env){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(env),iv)
 cipher.setAAD(binding(scope))
 const data=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()])
 return [iv,cipher.getAuthTag(),data].map(x=>x.toString('hex')).join('.')
}
export function openMerchantSecret(value,scope,env=process.env){
 const [iv,tag,data]=value.split('.').map(x=>Buffer.from(x,'hex'))
 const cipher=createDecipheriv('aes-256-gcm',key(env),iv)
 cipher.setAAD(binding(scope));cipher.setAuthTag(tag)
 return Buffer.concat([cipher.update(data),cipher.final()]).toString('utf8')
}
