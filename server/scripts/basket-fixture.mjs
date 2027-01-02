import mongoose from 'mongoose'
import assert from 'node:assert/strict'
import {randomUUID,createHash,randomBytes} from 'node:crypto'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {once} from 'node:events'
import {registerBuyerRoutes,Buyer} from '../src/services/storeBuyer.js'
import {Basket} from '../src/services/savedBaskets.js'
import Product from '../src/models/StoreProduct.js'
assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.RENDER)
const id=()=>new mongoose.Types.ObjectId()
const scope={workspaceId:id(),businessId:id()}
const app=express()
app.use(express.json())
const visible=(req,res,next)=>{req.storeScope=req.params.slug==='one'?scope:{...scope,businessId:id()};next()}
registerBuyerRoutes(app,{visible,publicStore:(req,res,next)=>next(),rateLimit})
await mongoose.connect('mongodb://127.0.0.1:27017/basket_'+randomUUID()+'?replicaSet=rs0')
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
try{
 const token=randomBytes(32).toString('hex')
 const by=await Buyer.create({...scope,email:'buyer@example.invalid',sessionHash:createHash('sha256').update(token).digest('hex'),sessionExpires:new Date(Date.now()+60000)})
 const item=await Product.create({...scope,active:true,priceMinor:39900,stock:2,name:'Trial',sku:'trial'})
 const call=async(body,t=token,store='one')=>{
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/public/'+store+'/buyer/cart',{
   method:body?'POST':'GET',headers:{'content-type':'application/json','X-Store-Session':t},body:body?JSON.stringify(body):undefined})
  assert.match(response.headers.get('Cache-Control'),/no-store/)
  return {status:response.status,...(response.ok?await response.json():{})}
 }
 assert.equal((await call(null,'')).status,403)
 assert.equal((await call(null,token,'other')).status,403)
 const input={action:'save',approved:true,revision:null,items:[{productId:item.id,quantity:2}]}
 assert.equal((await call({...input,approved:false})).status,400)
 assert.equal((await call({...input,items:[...input.items,...input.items]})).status,400)
 assert.equal((await call({...input,items:[{productId:id(),quantity:1}]})).status,422)
 assert.equal((await call()).revision,null)
 const first=await call(input)
 assert.equal(first.status,200)
 assert.equal(first.items[0].priceMinor,39900)
 assert.equal((await call(input)).status,409)
 const edit={...input,revision:first.revision}
 const concurrent=await Promise.all([call(edit),call(edit)])
 assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409])
 assert.equal((await call({revision:first.revision,action:'delete'})).status,409)
 await Product.updateOne({_id:item._id},{$set:{stock:1,priceMinor:49900}})
 const current=await call()
 assert(current.items[0].changed&&!current.items[0].available)
 assert.equal(current.items[0].priceMinor,49900)
 assert.equal((await call({action:'delete',revision:current.revision})).status,200)
 assert.equal((await call()).revision,null)
 await Product.updateOne({_id:item._id},{$set:{stock:4}})
 assert.equal((await call(input)).status,200)
 await Basket.updateOne({_id:by._id},{$set:{expires:new Date(0)}})
 assert.equal((await call()).revision,null)
 assert.equal((await call(input)).status,200)
 console.log('PASS verified basket, concurrent overwrite, stale deletion, repricing, expiry, stock and cross-store isolation')
}finally{
 server.close()
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
