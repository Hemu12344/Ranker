import test from 'node:test'
import assert from 'node:assert/strict'
import {themeRequest} from '../src/simple/themeQueue.mjs'

const ticket='99999999-9999-4000-aaaa-999999999999'
const response={status:202,data:{queue:{position:10,ticket,retryMs:1234}}}
test('A wait response resumes only that ticket with the approved brief',async()=>{
 const calls=[],status=[],controller=new AbortController()
 const result=await themeRequest(async body=>{
  calls.push(body)
  return calls.length===1?response:{status:200}
 },{work:'Clothes'},controller.signal,value=>status.push(value),async()=>{})
 assert.equal(result.status,200)
 assert.deepEqual(status,[10])
 assert.deepEqual(calls,[{work:'Clothes'},{work:'Clothes',ticket}])
})
test('Closing the editor aborts waiting and network errors never repeat a model request',async()=>{
 const c=new AbortController()
 let calls=0
 await assert.rejects(themeRequest(async()=>{calls++;return response},{},c.signal,()=>c.abort()))
 assert.equal(calls,1)
 await assert.rejects(themeRequest(async()=>{calls++;throw Error('offline')},{},new AbortController().signal,()=>{}))
 assert.equal(calls,2)
})
