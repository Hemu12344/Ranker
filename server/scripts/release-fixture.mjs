// CI only. Use the built SPA and real Express CORS + health routes. All network
// calls, including those for synthetic origin headers, terminate on loopback.
import assert from 'node:assert/strict'
import {checkRelease} from './check-release.mjs'
import {once} from 'node:events'
import express from 'express'
import mongoose from 'mongoose'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'

assert.equal(process.env.NODE_ENV,'test')
const sha=process.env.GITHUB_SHA
assert.match(sha,/^[a-f0-9]{40}$/)
const origins=['https://www.growbhaya.com','https://growbhaya.com','https://pr-1--fixture.amplify.app']
process.env.CLIENT_URL=[origins[0],origins[2]].join(',')
const {default:api}=await import('../src/app.js')
const staticDir=fileURLToPath(new URL('../../client/dist/',import.meta.url))
const app=express()
app.use((req,res,next)=>req.path.startsWith('/api/')?api(req,res):next())
app.use(express.static(staticDir))
app.get('/*path',(_,res)=>res.sendFile(staticDir+'index.html'))
await mongoose.connect('mongodb://127.0.0.1:27017/verify_'+randomUUID()+'?replicaSet=rs0')
const server=app.listen(0,'127.0.0.1')
try {
  await once(server,'listening')
  const request=(value,options)=>{
    const {pathname}=new URL(value)
    assert.ok(['GET','OPTIONS'].includes(options.method||'GET'))
    return fetch('http://127.0.0.1:'+server.address().port+pathname,options)
  }
  for(const origin of origins) await checkRelease(origin,'https://api.invalid',sha,sha,request)
  await assert.rejects(checkRelease('https://other.invalid','https://api.invalid',sha,sha,request),/Origin unavailable/)
  console.log('PASS: built routes, API revision, www, apex, configured preview and denied origin on loopback')
} finally {
  server.close()
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
