import SetupBudget from '../src/models/SetupBudget.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse,input,generate,suggest} from '../src/services/setupAI.js'
const b={name:'Demo',country:'IN',city:'Test'}
const text=JSON.stringify({categories:['Cafe','cafe','<bad>'],services:['A']})
test('required fields',()=>assert.equal(input({}),null))
test('exclude secrets',()=>assert.deepEqual(input({...b,token:'private'}),input(b)))
test('dedupe',()=>assert.deepEqual(parse(text).categories,['Cafe']))
test('invalid content',()=>assert.throws(()=>parse('{}')))
for(const p of ['gemini','openai'])test(p+' mock',async()=>{
 const result=await generate(b,p,'m','k',async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text}]}}],choices:[{message:{content:text}}]})}))
 assert.deepEqual(result.services,['A'])
})
test('quota, cache and workspace separation',async t=>{
 const used=new Map()
 t.mock.method(SetupBudget,'reserve',async (id,tool)=>{
  assert.equal(tool,'suggestions')
  used.set(id,(used.get(id)||0)+1)
  return used.get(id)<=8
 })
 const old=global.fetch
 const saved={...process.env}
 Object.assign(process.env,{SETUP_AI_PROVIDER:'gemini',SETUP_AI_MODEL:'mock',GEMINI_API_KEY:'mock'})
 let calls=0
 global.fetch=async()=>{calls++;return {ok:true,json:async()=>({candidates:[{content:{parts:[{text}]}}]})}}
 const res={status(n){this.code=n;return this},json(v){return v}}
 const run=(id,regen=false)=>suggest({body:{...b,regenerate:regen},workspaceId:id},res)
 try{
 await run('x');await run('x');await run('y')
 assert.equal(calls,2)
 for(let i=0;i<7;i++)await run('x',true)
 await run('x',true)
 assert.equal(res.code,429)
 assert.equal(calls,9)
 SetupBudget.reserve.mock.mockImplementation(async()=>{throw Error('Budget unavailable')})
 await run('y',true)
 assert.equal(res.code,503)
 assert.equal(calls,9)
 }finally{global.fetch=old;for(const k of ['SETUP_AI_PROVIDER','SETUP_AI_MODEL','GEMINI_API_KEY'])if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}
})
