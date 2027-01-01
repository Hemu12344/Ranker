import assert from 'node:assert/strict'
import test from 'node:test'
import {readDraft,draftChange} from '../src/studio/workspace.mjs'
import {plan} from '../src/studio/planner.mjs'
import {storeRequest,storeFields,tuneShop} from '../src/studio/shopEntry.mjs'
import {documentFor,images} from '../src/studio/site.mjs'
import {quickCopy,publicFacts,checkedProposal,withSelection,localEdit,safeFacts} from '../src/studio/coauthor.mjs'

test('local store edits only use unambiguous merchant prices',()=>{
 const draft={name:'Craft',items:[{title:'Mugs',price:''},{title:'Jars',price:'120'}]}
 assert.equal(storeRequest('Mitti: Jaipur mein mugs ki dukaan hai'),true)
 assert.equal(storeRequest('Website only for my shop'),false)
 assert.equal(storeFields('Mitti: Jaipur mein mugs ki dukaan hai').name,'Mitti')
 assert.equal(storeFields('मिट्टी: जयपुर में कप की दुकान').city,'जयपुर')
 const result=tuneShop(draft,'dark grid; Mugs ₹440; Jars=209','en')
 assert.deepEqual(result,{tone:'night',grid:'tiles',items:[{title:'Mugs',price:'440'},{title:'Jars',price:'209'}]})
 assert.equal(draft.items[1].price,'120')
 assert.equal(tuneShop(draft,'Mugs = 200; Unknown = 50','hi'),null)
 assert.equal(tuneShop({...draft,items:[draft.items[0],draft.items[0]]},'Mugs = 250','hi'),null)
 assert.equal(tuneShop(draft,'green blue grid','en'),null)
 assert.equal(tuneShop(draft,'publish','en'),null)
})
test('a local proposal can be previewed or discarded and never includes contact fields',()=>{
 const s={...plan('Yoga, group classes','Sukoon','hi'),email:'demo@example.org',cover:'sensitive image',brief:'private instruction'}
 const facts=publicFacts(s,'hero')
 assert.doesNotMatch(JSON.stringify(facts),/sensitive|private|@/)
 assert.equal(safeFacts(facts,'Write a better intro'),true)
 assert.equal(safeFacts(facts,'contact me at 9987678866'),false)
 assert.equal(localEdit(s,'dark theme aur gallery pehle').order[0],'gallery')
 assert.equal(localEdit(s,'dark theme; publish'),null)
 assert.equal(withSelection(s,quickCopy(s,'faq')).faq.length,2)
 assert.equal(s.faq.length,0)
 assert.throws(()=>checkedProposal({about:'No',price:88},'story',[]))
 assert.throws(()=>checkedProposal({description:'<a>hello</a>'},'product',[]))
 assert.throws(()=>checkedProposal({services:[{name:'Not known',description:'Yes'}]},'services',[]))
})
test('hosted service descriptions, FAQ and design are explicitly reviewed and tier scoped',()=>{
 const b={_id:'a',name:'Art'}
 const draft={name:'Art',catalogue:['Vases'],theme:'Ocean',about:'Handmade',photos:[],prices:['720'],
 website:{enabled:true,headline:'Work',tagline:'Craft',cta:'Explore',aboutTitle:'Story',design:'Modern',services:[],faq:[],gallery:true,booking:true}}
 const page={draft,revision:3,websiteTier:'advanced'}
 const before=readDraft(b,page,'en')
 const after=withSelection(before,{services:[{name:'Vases',description:'<Fine> ceramics'},{name:'Other',description:'Not offered'}],
  faq:[{question:'How?',answer:'Call us'}],layout:'Elegant',palette:'Rose'})
 assert.match(documentFor(after,images(after)),/&lt;Fine&gt; ceramics/)
 assert.deepEqual(draftChange(b,page,after).diff,[])
 const options={services:true,faq:true,visual:true}
 const {diff,body}=draftChange(b,page,after,options)
 assert.deepEqual(diff.map(r=>r.field),['layout','palette','faq','services'])
 assert.deepEqual(body.profile.website.services,[after.services[0]])
 assert.deepEqual(body.profile.prices,draft.prices)
 assert.equal(body.profile.theme,'Plum')
 assert.equal(body.profile.website.booking,true)
 assert.equal(body.action,'draft')
 assert.equal(draftChange(b,{...page,revision:4},after,options),null)
 assert.deepEqual(draftChange(b,{...page,websiteTier:'premium'},after,options).body.profile.website.faq,[])
 assert.equal(draftChange(b,page,{...after,faq:[{question:'Incomplete',answer:''}]},options),null)
})
