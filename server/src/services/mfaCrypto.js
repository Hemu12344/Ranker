import { randomBytes, createHmac, createHash, createCipheriv, createDecipheriv, hkdfSync, timingSafeEqual } from 'node:crypto'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function base32(bytes) {
  let bits=0, value=0, result=''
  for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){result+=alphabet[(value>>>(bits-=5))&31]}}
  if(bits)result+=alphabet[(value<<(5-bits))&31]
  return result
}
export function decodeBase32(seed) {
  let bits=0, value=0;const bytes=[]
  for(const c of seed){const n=alphabet.indexOf(c);if(n<0)throw Error('Invalid seed');value=(value<<5)|n;bits+=5;if(bits>=8)bytes.push((value>>>(bits-=8))&255)}
  return Buffer.from(bytes)
}
export const generateSeed=()=>base32(randomBytes(20))
function key(){
  const dedicated=process.env.MFA_ENCRYPTION_KEY
  if(dedicated){if(!/^[a-f0-9]{64}$/i.test(dedicated))throw Error('Invalid MFA encryption key');return Buffer.from(dedicated,'hex')}
  const secret=process.env.JWT_SECRET
  if(!secret||secret.length<32)throw Error('MFA encryption is unavailable')
  return Buffer.from(hkdfSync('sha256',secret,'Grovaya MFA v1','totp encryption',32))
}
export function encryptSeed(seed,userId){
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',key(),iv)
  cipher.setAAD(Buffer.from(String(userId)))
  const encrypted=Buffer.concat([cipher.update(seed,'utf8'),cipher.final()])
  return [iv,cipher.getAuthTag(),encrypted].map(b=>b.toString('hex')).join('.')
}
export function decryptSeed(value,userId){
  const [iv,tag,data]=value.split('.').map(s=>Buffer.from(s,'hex'))
  const cipher=createDecipheriv('aes-256-gcm',key(),iv)
  cipher.setAAD(Buffer.from(String(userId)));cipher.setAuthTag(tag)
  return Buffer.concat([cipher.update(data),cipher.final()]).toString('utf8')
}
export function totp(seed,step){
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step))
  const hash=createHmac('sha1',decodeBase32(seed)).update(counter).digest(), offset=hash[hash.length-1]&15
  return String((hash.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')
}
export function matchStep(seed,code,last=-1,now=Date.now()){
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return null
  const current=Math.floor(now/30000)
  for(const step of [current,current-1,current+1]){
    if(step>=0&&step>last&&timingSafeEqual(Buffer.from(totp(seed,step)),Buffer.from(code)))return step
  }
  return null
}
export const recoveryHash=(userId,code)=>createHash('sha256').update(String(userId)+':'+code.replace(/[-\s]/g,'').toUpperCase()).digest('hex')
export function makeRecovery(userId){
  const codes=Array.from({length:8},()=>base32(randomBytes(10)).match(/.{4}/g).join('-'))
  return {codes,hashes:codes.map(c=>recoveryHash(userId,c))}
}
export const challengeHash=raw=>createHash('sha256').update(raw).digest('hex')
export function recentAuth(authTime,now=Date.now()){
  return Number.isSafeInteger(authTime)&&authTime<=Math.floor(now/1000)&&Math.floor(now/1000)-authTime<=600
}
