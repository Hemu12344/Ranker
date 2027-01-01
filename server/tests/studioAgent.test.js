import test from 'node:test'
import assert from 'node:assert/strict'
import {agentRequest,agentTasks,parseProposal,promptFor,propose} from '../src/services/studioAgent.js'
const request={name:'Aranya',items:['Consultation','Interiors'],instruction:'Use an inviting style',context:'Delhi',task:'hero',provider:'gemini',consent:true,language:'hinglish'}
const hero={headline:'Your home',intro:'Delhi interiors',action:'Enquire'}
test('studio uses an explicit narrow consent envelope',()=>{
 assert.ok(agentRequest.safeParse(request).success)
 for(const change of [{consent:false},{orders:[]},{task:'publish'},{context:'person@example.com'},{instruction:'call 9837465544'},{items:['https://x.invalid']}]){
  assert.ok(!agentRequest.safeParse({...request,...change}).success)
 }
 assert.ok(!promptFor({...request,customers:'PRIVATE'},false).includes('PRIVATE'))
 assert.ok(!agentTasks(false).includes('product'))
})
test('studio limits provider output to the selected draft sections and supplied offerings',()=>{
 const read=(obj,task='hero')=>parseProposal(JSON.stringify(obj),{...request,task},true)
 assert.deepEqual(read(hero),hero)
 for(const change of [{price:2},{intro:'<img src=x>'},{headline:'test@example.com'},{action:'abc'.repeat(40)},{intro:'Save 80% today'}]){
  assert.throws(()=>read({...hero,...change}))
 }
 const services=request.items.map(name=>({name,description:'Contact our team'}))
 assert.deepEqual(read({services},'services'),{services})
 for(const wrong of [[...services,services[0]],services.slice(1),[{name:'Free delivery',description:'Yes'},services[1]]])assert.throws(()=>read({services:wrong},'services'))
 const site={...hero,aboutTitle:'Our work',about:'About Aranya',palette:'Moss',layout:'Modern'}
 assert.deepEqual(parseProposal(JSON.stringify(site),{...request,task:'website'},false),site)
 assert.throws(()=>read(site,'website'))
 assert.deepEqual(read({...site,services,faq:[{question:'Location?',answer:'Delhi'}]},'website').services,services)
})
test('each provider makes one constrained request, with no automatic retry, fallback or web tools',async()=>{
 for(const provider of ['gemini','openai','claude','perplexity']){
  const config={provider,model:'fixture'}
  const input={...request,provider}
  let calls=0
  const transport=async(url,options)=>{
   calls++
   const body=JSON.parse(options.body)
   assert.equal(options.redirect,'error')
   assert.equal(body.tools?.length??0,0)
   const text=JSON.stringify(hero)
   if(provider==='gemini'){
    assert.match(url,/generativelanguage\.googleapis\.com/)
    return {ok:true,json:()=>({candidates:[{content:{parts:[{thought:true,text:'skip'},{text}]}}]})}
   }
   if(provider==='claude'){
    assert.match(url,/api\.anthropic\.com/)
    return {ok:true,json:()=>({content:[{type:'text',text}]})}
   }
   if(provider==='perplexity'){
    assert.match(url,/api\.perplexity\.ai/)
    return {ok:true,json:()=>({output:[{type:'message',content:[{type:'output_text',text}]}]})}
   }
   assert.equal(body.store,false)
   assert.match(url,/api\.openai\.com/)
   return {ok:true,json:()=>({output:[{type:'message',content:[{type:'output_text',text}]}]})}
  }
  assert.deepEqual(await propose(input,false,config,transport),hero)
  await assert.rejects(propose({...input,task:'product'},false,config,transport))
  await assert.rejects(propose({...input,consent:false},true,config,transport))
  assert.equal(calls,1)
  await assert.rejects(propose(input,true,config,async()=>{calls++;return {ok:false}}))
  assert.equal(calls,2)
 }
})

test('model availability checks read metadata without sending prompts or generating tokens',async()=>{
 const {modelCheck}=await import('../src/services/studioStatus.js')
 for(const provider of ['openai','gemini']){
  const config={model:'example',provider}
  const status=await modelCheck(config,async(url,options)=>{
   assert.equal(options.method,'GET')
   assert.ok(url.endsWith('/models/example'))
   assert.ok(!options.body)
   return Response.json({id:'example',supportedGenerationMethods:['generateContent']})
  })
  assert.equal(status,'available')
  assert.equal(await modelCheck(config,async()=>new Response('',{status:401})),'credentials')
  assert.equal(await modelCheck(config,async()=>{throw Error('network')}),'unchecked')
 }
})
