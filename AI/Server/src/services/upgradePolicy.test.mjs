import {test} from 'node:test'
import assert from 'node:assert/strict'
import {quote} from './upgradePolicy.js'
const day=86400000
const plans={starter:{amount:10000},growth:{amount:20000},agency:{amount:30000}}
const w={plan:'starter',paidEndsAt:new Date(10*day)}
const run=(id,enabled=true,active=true,workspace=w)=>quote(active,workspace,id,plans,0,enabled)
test('trial purchase',()=>assert.equal(+run('growth',false,false).endsAt,30*day))
test('renewal',()=>assert.equal(+run('starter',false).endsAt,40*day))
test('upgrade',()=>assert.equal(+run('growth').endsAt,35*day))
test('fractional time',()=>assert.equal(run('agency').credit,Math.floor(10*day/3)))
test('disabled',()=>assert.throws(()=>run('growth',false)))
test('downgrade',()=>assert.throws(()=>run('starter',true,true,{...w,plan:'agency'})))
test('custom plan',()=>assert.throws(()=>run('enterprise')))
