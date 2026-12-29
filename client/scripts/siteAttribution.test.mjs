import test from 'node:test'
import assert from 'node:assert/strict'
import {trafficSource,trackedSection} from '../src/siteTools.mjs'
test('anonymous attribution only sends broad categories',()=>{
 assert.equal(trafficSource('','growbhaya.amplify.app'),'Direct')
 assert.equal(trafficSource('https://www.google.co.in/search?q=private','growbhaya.amplify.app'),'Search')
 assert.equal(trafficSource('https://instagram.com/private','growbhaya.amplify.app'),'Social')
 assert.equal(trafficSource('https://growbhaya.amplify.app/p/test','growbhaya.amplify.app'),'Direct')
 assert.equal(trafficSource('https://notgoogle.com/a','growbhaya.amplify.app'),'Referral')
 assert.equal(trafficSource('not a URL','growbhaya.amplify.app'),'Other')
 assert.equal(trackedSection('shop'),'shop')
 assert.equal(trackedSection('customer@example.com'),'home')
})