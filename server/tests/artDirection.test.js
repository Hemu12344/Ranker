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
