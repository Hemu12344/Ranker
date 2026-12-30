// Run with an isolated Mongo replica set and a client built with VITE_API_URL=/api.
import {randomBytes} from 'node:crypto'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import express from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
import User from '../src/models/user.js'
import presence from '../src/routes/presence.js'
import growth from '../src/routes/growth.js'
import StoreOrder from '../src/models/StoreOrder.js'

assert.equal(process.env.NODE_ENV,'test')
process.env.JWT_SECRET=randomBytes(48).toString('hex')
const nonce=randomBytes(8).toString('hex')
await mongoose.connect('mongodb://127.0.0.1:27017/pilot_'+nonce+'?replicaSet=rs0')
const app=express()
app.use(express.json())
app.use('/api/presence',presence)
app.use('/api/growth',growth)
const dist=fileURLToPath(new URL('../../client/dist/',import.meta.url))
app.use(express.static(dist))
app.get('/p/*path',(_,res)=>res.sendFile(dist+'index.html'))
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const id = () => new mongoose.Types.ObjectId()
async function fixture(name) {
  const workspaceId = id(), businessId = id(), userId = id(), viewerId = id()
  await Workspace.collection.insertOne({_id:workspaceId,name,plan:'growth',status:'active',billingMode:'manual',paidEndsAt:new Date(Date.now()+86400000)})
  await Business.collection.insertOne({_id:businessId,workspaceId,name,isActive:true})
  for(const [uid,role] of [[userId,'owner'],[viewerId,'client_viewer']]) {
    await User.collection.insertOne({_id:uid,name:role,email:uid+'@example.invalid',status:'active',emailVerified:true,tokenVersion:0,memberships:[{workspace:workspaceId,role,status:'active'}]})
  }
  const token = uid => jwt.sign({userId:String(uid),workspaceId:String(workspaceId),tokenVersion:0},process.env.JWT_SECRET,{expiresIn:'10m'})
  return {workspaceId,businessId,owner:token(userId),viewer:token(viewerId),manage:'/presence/manage/'+businessId,public:'/presence/public/'+name}
}
try{
 const a=await fixture('pilot-grocery'),b=await fixture('second-store')
 const child=spawn('python',['scripts/cash-pilot.py'],{stdio:['pipe','inherit','inherit']})
 child.stdin.end(JSON.stringify({base,manage:a.manage,owner:a.owner,viewer:a.viewer,other:b.owner}))
 const [exit]=await once(child,'exit')
 assert.equal(exit,0)
 const order=await StoreOrder.findOne({cash:true,status:'fulfilled'})
 assert.equal(order.operations.length,5)
 assert.equal(order.paymentStatus,'refunded')
 // Synthetic partial gateway refund to check both real aggregation pipelines.
 await StoreOrder.collection.insertOne({workspaceId:a.workspaceId,businessId:a.businessId,reference:nonce,createdAt:new Date(),paymentMode:'live',paymentStatus:'paid',status:'fulfilled',totalMinor:100000,refundedMinor:20000})
 for(const endpoint of [a.manage+'/store-insights','/growth/'+a.businessId+'/pulse']){
  const response=await fetch(base+'/api'+endpoint,{headers:{Authorization:'Bearer '+a.owner}})
  const {data}=await response.json()
  assert.equal(data.orders.paidMinor,80000)
 }
 console.log('PASS: Net paid = INR 800 in store insights and growth pulse')
}finally{
 await new Promise(resolve=>server.close(resolve))
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
