import test from 'node:test'
import assert from 'node:assert/strict'
import {checkRelease} from '../scripts/check-release.mjs'

const site='https://shop.example', api='https://api.example'
const client='a'.repeat(40), server='b'.repeat(40)
function mockRelease(origin=site,allow='Content-Type, Authorization, Pragma, Cache-Control'){
 return async (url,options)=>{
  assert.equal(options.credentials,'omit')
  assert.equal(options.redirect,'error')
  const headers={'access-control-allow-origin':origin}
  if(url.startsWith(site+'/'))return new Response('<meta name="growbhaya-revision" content="'+client+'">')
  assert.equal(options.headers.Origin,site)
  if(url===api+'/api/auth/login'||url===api+'/api/auth/me'){
   assert.equal(options.method,'OPTIONS')
   return new Response(null,{status:204,headers:{...headers,'access-control-allow-methods':'GET, POST','access-control-allow-headers':allow}})
  }
  return Response.json(url.endsWith('/site')?{plans:{trial:{}},content:{}}:
   {revision:server,status:url.endsWith('/ready')?'ready':'alive'},{headers})
 }
}
test('release probe requires both exact revisions and the deployed origin',async()=>{
 await checkRelease(site,api,client,server,mockRelease())
 await assert.rejects(checkRelease(site,api,server,server,mockRelease()),/Frontend revision/)
 await assert.rejects(checkRelease(site,api,client,client,mockRelease()),/Backend revision/)
 await assert.rejects(checkRelease(site,api,client,server,mockRelease('*')),/Origin unavailable/)
 await assert.rejects(checkRelease('https://shop.example/path',api,client,server,mockRelease()),/HTTPS origin/)
})

test('session refresh needs authorization even when login preflight works',async()=>{
 await assert.rejects(checkRelease(site,api,client,server,mockRelease(site,'Content-Type')),/Missing authorization/)
})
