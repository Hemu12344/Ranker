import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readBrief,briefProvider,extractSpans,privateNumber,rankStyles} from '../src/services/shopBrief.js'
import {shopLimits} from '../src/services/shopCredits.js'

const text='Mathura mein Asha Kirana par bread aur doodh milte hain'
const facts={name:'Asha Kirana',city:'Mathura',offer:'bread aur doodh'}
test('one model must be explicitly set, with a matching key and a finite allowance',()=>{
  assert.equal(briefProvider({OPENAI_API_KEY:'test',SIMPLE_BRIEF_PROVIDER:'openai'}),null)
  assert.equal(briefProvider({SIMPLE_BRIEF_PROVIDER:'other',SIMPLE_BRIEF_MODEL:'m'}),null)
  assert.deepEqual(Object.values(shopLimits),[3,10,30,60,120])
  assert.ok(privateNumber.test('12345 67890'))
})
for (const [provider,host] of Object.entries({claude:'api.anthropic.com',perplexity:'api.perplexity.ai',
  openai:'api.openai.com',gemini:'generativelanguage.googleapis.com'})) {
  test(provider+' returns only verbatim business facts, single mocked request',async()=>{
    let calls=0
    const result=await readBrief({provider,model:'test',key:'synthetic'},text,async(url,opts)=>{
      calls++
      assert.equal(new URL(url).hostname,host)
      assert.equal(opts.redirect,'error')
      assert.ok(!opts.body.includes('synthetic'))
      if(provider==='perplexity')assert.deepEqual(JSON.parse(opts.body).tools,[])
      const value=JSON.stringify({...facts,price:89,approved:true})
      return {ok:true,json:async()=>provider==='claude'?{content:[{type:'text',text:value}]}:provider==='gemini'?
        {candidates:[{content:{parts:[{text:value}]}}]}:{output:[{type:'message',content:[{type:'output_text',text:value}]}]}}
    })
    assert.equal(calls,1)
    assert.deepEqual(result,facts)
  })
}
test('guesses and unsolicited actions do not reach the confirmation screen',()=>{
  assert.deepEqual(extractSpans(text,'{"city":"Delhi","name":"Asha Kirana","publish":true}'),{name:'Asha Kirana'})
  assert.throws(()=>extractSpans(text,'{"name":"Invention"}'))
  assert.throws(()=>extractSpans(text,'invalid response'))
})

for (const provider of ['gemini','openai','perplexity','claude'])test(provider+' recommends only three distinct template IDs',async()=>{
  const run=reply=>rankStyles({provider,model:'test',key:'test'},{styles:[1,2,3,4]},async()=>({ok:true,json:async()=>({
    candidates:[{content:{parts:[{text:reply}]}}],content:[{type:'text',text:reply}],
    output:[{type:'message',content:[{type:'output_text',text:reply}]}]
  })}))
  assert.deepEqual(await run('{"picks":[3,0,1]}'),{picks:[3,0,1]})
  await assert.rejects(run('{"picks":[2,2,2]}'))
  await assert.rejects(run('{"picks":[1,2,4]}'))
  await assert.rejects(run('{"picks":[2,0,1],"publish":true}'))
})
