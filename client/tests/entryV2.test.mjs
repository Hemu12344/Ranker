import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanBrief,saveBrief,readBrief,journeys} from '../src/v2/paths.mjs'
test('only public fields survive the tab handoff and it expires',()=>{
 const fake=new Map(), storage={setItem:(k,v)=>fake.set(k,v),getItem:k=>fake.get(k),removeItem:k=>fake.delete(k)}
 const fields={website:'a.in',city:'Delhi',goal:'Enquiries',token:'hidden',owner:true}
 assert.equal(saveBrief(storage,'web',fields,1),true)
 assert.deepEqual(readBrief(storage,'web',2),{website:'https://a.in/',city:'Delhi',goal:'Enquiries'})
 assert.equal(readBrief(storage,'team',2),null)
 assert.equal(readBrief(storage,'web',1800001),null)
 assert.equal(cleanBrief('web',{...fields,website:'localhost'}),null)
 assert.equal(cleanBrief('web',{...fields,goal:'9876543210'}),null)
 assert.equal(journeys.length,3)
})
