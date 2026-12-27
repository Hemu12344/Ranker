import test from 'node:test'
import assert from 'node:assert/strict'
import {pricedList,validHandle,visitId} from '../src/siteTools.mjs'
test('custom URL excludes old slug space and paths',()=>{
 for(const v of ['a-b','demo-22',''])assert.ok(validHandle(v))
 for(const v of ['aa','hi/there','a--b','abcdef123456abcdef123456','-ab','ABC'])assert.ok(!validHandle(v))
})
test('prices follow names on reorder and clear on rename',()=>{
 const p={catalogue:['A','B','A'],prices:['100','250','300']}
 assert.deepEqual(pricedList(p,'B\nA\nA\nC').prices,['250','100','300',''])
})
test('V1 catalogue works without prices',()=>assert.deepEqual(pricedList({catalogue:['A']},'A').prices,['']))
test('visit keys are distinct and valid',()=>{
 assert.match(visitId(),/^[a-f0-9]{32}$/)
 assert.notEqual(visitId(),visitId())
})
