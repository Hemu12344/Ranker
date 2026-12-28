import test from 'node:test'
import assert from 'node:assert/strict'
import {base32,decodeBase32,generateSeed,totp,matchStep,encryptSeed,decryptSeed,makeRecovery,recoveryHash,challengeHash,recentAuth} from '../src/services/mfaCrypto.js'
process.env.JWT_SECRET='mfa-unit-test-secret-at-least-32-bytes'
delete process.env.MFA_ENCRYPTION_KEY
test('Base32 and RFC 6238 SHA1 vector (six-digit truncation)',()=>{
 const seed=base32(Buffer.from('12345678901234567890'))
 assert.equal(seed,'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
 assert.equal(decodeBase32(seed).toString(),'12345678901234567890')
 assert.equal(totp(seed,1),'287082')
 assert.equal(matchStep(seed,'287082',-1,59000),1)
 assert.equal(matchStep(seed,'287082',1,59000),null)
 assert.equal(matchStep(seed,'287082',-1,120000),null)
})
test('AES-GCM binds seed to user and rejects tampering',()=>{
 const seed=generateSeed(), id='user-1', encrypted=encryptSeed(seed,id)
 assert.equal(seed.length,32)
 assert.notEqual(encrypted,encryptSeed(seed,id))
 assert.equal(decryptSeed(encrypted,id),seed)
 assert.throws(()=>decryptSeed(encrypted,'user-2'))
 const [iv,tag,data]=encrypted.split('.')
 assert.throws(()=>decryptSeed([iv,tag,(data[0]==='a'?'b':'a')+data.slice(1)].join('.'),id))
})
test('recovery codes are random, normalized, user-scoped and stored only as digests',()=>{
 const {codes,hashes}=makeRecovery('user-1')
 assert.equal(codes.length,8);assert.equal(new Set(codes).size,8)
 assert.match(codes[0],/^[A-Z2-7]{4}(?:-[A-Z2-7]{4}){3}$/)
 assert.equal(recoveryHash('user-1',codes[0].toLowerCase()),hashes[0])
 assert.notEqual(recoveryHash('user-2',codes[0]),hashes[0])
 assert.notEqual(codes[0],hashes[0])
 assert.match(challengeHash('opaque'),/^[a-f0-9]{64}$/)
})
test('sensitive actions require explicitly recent authentication',()=>{
 const now=1800000000000,t=Math.floor(now/1000)
 assert.equal(recentAuth(t,now),true)
 assert.equal(recentAuth(t-600,now),true)
 assert.equal(recentAuth(t-601,now),false)
 assert.equal(recentAuth(t+1,now),false)
 assert.equal(recentAuth(null,now),false)
})
