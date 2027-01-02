import test from 'node:test'
import assert from 'node:assert/strict'
import {presentations,artDirection} from '../src/services/presentation.js'
import {siteRequest} from '../src/services/actionDesign.js'

const choices=['Modern','Editorial','Elegant'].map((design,i)=>({
 design,frame:'round',grid:['list','tiles','feature'][i],tone:'pine',intent:'consult',first:'Gallery',
 direction:{composition:['panorama','split','poster'][i],face:'serif',crop:'top',image:'arch',paper:'#0F212A'}
}))
test('A set has three applications of the brief or remains entirely legacy',()=>{
 assert.ok(presentations.safeParse({choices}).success)
 assert.ok(!presentations.safeParse({choices:choices.map(p=>({...p,direction:choices[0].direction}))}).success)
 const old=choices.map(({direction,...p})=>p)
 assert.ok(presentations.safeParse({choices:old}).success)
 assert.ok(!presentations.safeParse({choices:[old[0],...choices.slice(1)]}).success)
})
test('Model output cannot supply extra fields, URLs or executable styles',()=>{
 for(const edit of [{image:'https://example.org'},{paper:'#fff'},{paper:'#ffffff;display:none'},{crop:'25'},{face:'font'},{css:'h1{}'}]){
  assert.ok(!artDirection.safeParse({...choices[0].direction,...edit}).success)
 }
 assert.ok(!siteRequest.safeParse({channel:'website',work:'Ceramics',language:'en',provider:'gemini',consent:true}).success)
})

test('The six-theme planner rejects short, repeated and partially manual batches',async()=>{
 const {themeBatch,repeatsTheme}=await import('../src/services/presentation.js')
 const {sampleThemes}=await import('../scripts/fixture-themes.mjs')
 const batch=sampleThemes(choices)
 const valid=rows=>themeBatch.safeParse({choices:rows}).success
 assert.ok(valid(batch))
 assert.ok(!valid(batch.slice(0,5)))
 assert.ok(!valid([...batch.slice(0,5),batch[0]]))
 assert.ok(!valid(batch.map((p,i)=>i?p:{...p,direction:undefined})))
 const history=batch.map(row=>row.direction)
 assert.ok(repeatsTheme(history,{...history[0],crop:'left',paper:history[0].paper.toUpperCase()}))
 assert.ok(!repeatsTheme(history,{...history[0],image:'clinic'}))
})
test('Art direction accepts vetted graphic treatments and a unique page order',()=>{
 const style={...choices[0].direction,composition:'orbit',mark:'sun',button:'pill',display:'mosaic',sequence:['About','FAQ']}
 assert.deepEqual(artDirection.parse(style),style)
 for(const delta of [{mark:'<svg>'},{button:'link'},{display:'table'},{sequence:['Gallery','Gallery']},{sequence:['About','Buy']}]){
  assert(!artDirection.safeParse({...style,...delta}).success)
 }
})
