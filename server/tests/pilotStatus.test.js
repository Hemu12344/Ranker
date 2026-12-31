import test from 'node:test'
import assert from 'node:assert/strict'
import {pilotStatus} from '../scripts/pilot-status.mjs'
const sha='a'.repeat(40)
const preview='https://pr-33-sample--growbhaya-b9nwrd.amplify.app'
const stage='https://pilot-staging.onrender.com'
const jobs=['checks','runtime-audit (server)','runtime-audit (client)','isolated-commerce','mobile-storefront','preview']
const green=jobs.map((name,id)=>({name,id,head_sha:sha,details_url:preview,status:'completed',conclusion:'success',
  app:{slug:id===5?'aws-amplify-gen-3':'github-actions'}}))
function fixture({runs=green,url=stage,change=false,pilotStaging=true,permissive=false}={}){
  let reads=0
  return async(path,opts)=>{
    assert.equal(opts.redirect,'error')
    assert.equal(opts.credentials,'omit')
    if(path.endsWith('/pulls/33'))return Response.json({state:'open',head:{sha:change&&reads++?'b'.repeat(40):sha,repo:{full_name:'Hemu12344/growbhaya'}}})
    if(path.includes('/check-runs?filter=all')){
      const page=Number(new URL(path).searchParams.get('page'))
      return Response.json({total_count:runs.length,check_runs:runs.slice((page-1)*6,page*6)})
    }
    if(path.startsWith(preview+'/'))return new Response('<meta name="growbhaya-revision" content="'+sha+'"><meta name="growbhaya-preview-api" content="'+url+'/api">')
    assert.ok(path.startsWith(stage+'/api/'))
    const headers={'access-control-allow-origin':preview}
    if(opts.method==='OPTIONS'&&opts.headers.Origin!==preview&&!permissive)return new Response(null,{status:204})
    if(opts.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,
      'access-control-allow-methods':'GET,POST','access-control-allow-headers':'content-type,authorization,pragma,cache-control'}})
    return Response.json(path.endsWith('/site')?{content:{},plans:{trial:{}}}:
      {revision:sha,pilotStaging,status:path.endsWith('/live')?'alive':'ready'},{headers})
  }
}
test('paired preview, all five jobs and one successful Amplify run pass',async()=>{
  assert.equal((await pilotStatus(33,sha,stage,fixture())).passed,true)
})
test('another Amplify run on a later page cannot be masked by a successful preview',async()=>{
  for(const status of ['completed','in_progress']){
    const runs=[...green,{...green[5],id:99,status}]
    const result=await pilotStatus(33,sha,stage,fixture({runs}))
    assert.equal(result.passed,false)
    assert.ok(result.blockers.some(b=>b.includes('found 2')))
  }
})
test('reject a missing job, wrong revision, stale head or a foreign preview',async()=>{
  for(const runs of [green.slice(1),[...green,{...green[0],id:77,head_sha:'incorrect'}],
    [...green.slice(0,5),{...green[5],details_url:preview+'.example.com'}]])
    assert.equal((await pilotStatus(33,sha,stage,fixture({runs}))).passed,false)
  await assert.rejects(pilotStatus(33,sha,stage,fixture({change:true})),/head changed/)
})
test('unpaired and production targets cannot pass or receive a request',async()=>{
  for(const url of ['https://ranker-ai-backend.onrender.com',undefined,'https://unrelated.example.org',stage+'/']){
    const result=await pilotStatus(33,sha,url,fixture({url}))
    assert.equal(result.paired,false)
    assert.equal(result.passed,false)
  }
  assert.equal((await pilotStatus(33,sha,stage,fixture({url:'https://wrong.onrender.com'}))).paired,false)
})

test('refuse services without staging safeguards or with production origin access',async()=>{
  for(const config of [{pilotStaging:false},{permissive:true}]){
    const result=await pilotStatus(33,sha,stage,fixture(config))
    assert.equal(result.passed,false)
    assert.equal(result.paired,false)
  }
})
