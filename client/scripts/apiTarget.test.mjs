import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apiTarget} from '../src/apiTarget.mjs'

const live='https://ranker-ai-backend.onrender.com/api'
const preview='pr-33-dud6--growbhaya-b9nwrd.amplify.app'
const staging='https://pilot-staging.onrender.com/api'
test('unpaired PR cannot send requests to the live Render service',()=>{
  for (const url of [undefined,live,live+'/', '/api',staging+'?token=bad',
    'http://pilot-staging.onrender.com/api','https://bad@pilot-staging.onrender.com/api',
    'https://pilot-staging.onrender.com.example/api']) {
    assert.equal(apiTarget(preview,live,url,true),null)
  }
  assert.equal(apiTarget(preview,live,staging,true),staging)
  assert.equal(apiTarget('rankai-git-pilot-abc.vercel.app',live,undefined,true),null)
})
test('normal deployments and loopback tests retain their API targets',()=>{
  for (const host of ['www.growbhaya.com','growbhaya.com','growbhaya-b9nwrd.amplify.app']) {
    assert.equal(apiTarget(host,undefined,staging,true),live)
    assert.equal(apiTarget(host,'/api',staging,true),'/api')
  }
  assert.equal(apiTarget('localhost',undefined,undefined,false),'http://localhost:5000/api')
})
