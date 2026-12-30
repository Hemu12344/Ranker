import {test} from 'node:test'
import assert from 'node:assert/strict'
import {publicOrigin} from '../src/publicOrigin.mjs'

test('public links prefer www only for known production aliases',()=>{
 for(const host of ['growbhaya.com','www.growbhaya.com','growbhaya-b9nwrd.amplify.app'])
  assert.equal(publicOrigin('https://'+host),'https://www.growbhaya.com')
 for(const origin of ['http://localhost:5173','https://demo.example','https://pr-30--growbhaya-b9nwrd.amplify.app'])
  assert.equal(publicOrigin(origin),origin)
})
