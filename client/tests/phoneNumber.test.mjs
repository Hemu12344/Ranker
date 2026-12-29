import {test} from 'node:test'
import assert from 'node:assert/strict'
import {callingCodes,countries,countryOrIndia,countryFlag,joinPhone,splitPhone,validPhone} from '../src/phoneNumber.mjs'
test('India selected by default, country code added automatically',()=>{
 assert.equal(countryOrIndia(''), 'IN')
 assert.equal(joinPhone('IN','98765 43210'),'+919876543210')
 assert.equal(joinPhone('IN','09876543210'),'+919876543210')
 assert.equal(joinPhone('IN',''),'')
})
test('international pastes keep their actual country and do not double prefix',()=>{
 for(const [raw,country,national] of [['+91 98765-43210','IN','9876543210'],['0044 7700 900123','GB','7700900123'],['+1 (202) 555-0123','US','2025550123'],['+971 50 123 4567','AE','501234567']]){
  const parsed=splitPhone(raw)
  assert.deepEqual(parsed,{country,national})
  assert.equal(joinPhone(parsed.country,parsed.national),'+'+callingCodes[country]+national)
 }
 assert.equal(splitPhone('+999123'),null)
})
test('shared country codes preserve explicit choice and Italian leading zeros',()=>{
 assert.deepEqual(splitPhone('+14165550123','CA'),{country:'CA',national:'4165550123'})
 assert.equal(joinPhone('IT','0212345678'),'+390212345678')
})
test('number length agrees with existing backend format',()=>{
 assert.equal(validPhone(joinPhone('IN','123456789012345678')),false)
 assert.equal(validPhone('+919876543210'),true)
 assert.equal(validPhone('+91'),false)
 assert.equal(validPhone('9876543210'),false)
 assert.equal(countries[0].iso,'IN')
 assert.ok(countries.length>200)
})

test('country flags match country code choices',()=>{
 assert.equal(countryFlag('IN'),'🇮🇳')
 assert.equal(countryFlag('GB'),'🇬🇧')
 assert.equal(countryFlag('AE'),'🇦🇪')
 assert.equal(countryFlag('invalid'),'')
 assert.ok(countries.every(c=>[...countryFlag(c.iso)].length===2))
})
