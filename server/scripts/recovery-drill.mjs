// Only called by the disposable rs0 fixture. No supplied DB URI, external
// credentials, production restore, existing target or overwrite option.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import mongoose from 'mongoose'
import assert from 'node:assert/strict'

const digest=async collection=>{
 const hash=createHash('sha256')
 let count=0
 for await(const row of collection.find({},{promoteValues:false}).sort({_id:1})){
  hash.update(mongoose.mongo.BSON.serialize(row))
  count++
 }
 const indexes=(await collection.listIndexes().toArray()).map(({v,ns,...definition})=>definition)
   .sort((a,b)=>a.name.localeCompare(b.name))
 return {count,hash:hash.digest('hex'),indexes}
}
async function manifest(db){
 const result={}
 const collections=await db.listCollections({type:'collection'},{nameOnly:true}).toArray()
 for(const {name} of collections){
  if(!name.startsWith('system.'))result[name]=await digest(db.collection(name))
 }
 return result
}
export async function recoverFixture(name,restore){
 assert.equal(process.env.NODE_ENV,'test')
 assert.equal(process.env.CI,'true')
 assert.match(name,/^growbhaya_launch_[a-f0-9]{16}$/)
 assert.equal(restore,name.replace('_launch_','_restore_'))
 const {host,port,db}=mongoose.connection
 assert.equal(host,'127.0.0.1')
 assert.equal(port,27017)
 assert.equal(db.databaseName,name)
 const target=mongoose.connection.useDb(restore).db
 assert.equal((await target.listCollections().toArray()).length,0)
 const before=await manifest(db)
 const local=process.argv.includes('--local-tools')
 const run=(tool,args)=>execFileSync(local?tool:'docker',local?args:['exec','-i','growbhaya-ci-mongo',tool,...args],{
   env:{PATH:process.env.PATH,HOME:process.env.HOME},timeout:90000,maxBuffer:32000000
 })
 const start=performance.now()
 const data=run('mongodump',['--quiet','--host=127.0.0.1:27017','--db='+name,'--archive'])
 assert(data.length>0)
 const args=['--quiet','--archive','--stopOnError','--host=127.0.0.1:27017','--nsFrom='+name+'.*','--nsTo='+restore+'.*']
 execFileSync(local?'mongorestore':'docker',local?args:['exec','-i','growbhaya-ci-mongo','mongorestore',...args],
  {input:data,timeout:90000,env:{PATH:process.env.PATH,HOME:process.env.HOME}})
 const elapsed=performance.now()-start
 const after=await manifest(target)
 assert.deepEqual(after,before,'Restored fixture changed a document or index')
 const totals=Object.values(after)
 console.log('PASS isolated dump and restore matched '+totals.length+' collections, '+totals.reduce((n,r)=>n+r.count,0)+
  ' documents and '+totals.reduce((n,r)=>n+r.indexes.length,0)+' indexes in '+Math.ceil(elapsed)+' ms of copy time')
 return target
}
