import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {directions,picture,plan,recommend,editPlan,aiVersion,acceptable} from '../src/studio/planner.mjs'
import {documentFor,images,validEmail} from '../src/studio/site.mjs'
import {dashboardFor,draftChange,readDraft,taskFor,canManage} from '../src/studio/workspace.mjs'
import {profileFor,prepareRegistration,shopForRegistration,forgetRegistration,storeFields} from '../src/studio/shopEntry.mjs'
import {peekBrief,sendBrief,clearBrief,studioLink} from '../src/studio/entry.mjs'

test('plans a multilingual site and resolves every category photograph locally',()=>{
 assert.ok(directions.length>=18)
 for(const d of directions)for(const id of d.photos)assert.ok(existsSync(new URL('../public'+picture(id),import.meta.url)),id)
 for(const [phrase,id] of [['Wedding photography','photo'],['हलवाई मिठाई बेकरी','bake'],['Pune mein yoga classes','wellness'],
  ['Dental clinic','health'],['Flowers and plants','plants'],['Travel tours','travel'],['Interior design studio','design']]){
  assert.equal(recommend(phrase).id,id)
 }
 assert.equal(acceptable('My number is 9999888877'),false)
 assert.equal(acceptable('key <script>'),false)
 assert.equal(acceptable('Visit https://example.com'),false)
})
test('agent handles reversible, scoped edits and rejects unsupported actions',()=>{
 const s=plan('Yoga in Delhi','Sukoon','hinglish')
 assert.equal(editPlan(s,'dark theme').palette,'Ink')
 assert.equal(editPlan(s,'headline: gallery first').headline,'gallery first')
 assert.deepEqual(editPlan(s,'headline: gallery first').order,s.order)
 assert.equal(editPlan(s,'गैलरी पहले').order[0],'gallery')
 assert.equal(editPlan(s,'gallery hatao').order.includes('gallery'),false)
 assert.equal(editPlan(s,'Add service: Private sessions').items.at(-1),'Private sessions')
 assert.equal(editPlan(s,'About: We teach movement').about,'We teach movement')
 assert.equal(editPlan(s,'publish and charge'),null)
 assert.throws(()=>aiVersion(s,{headline:'Test'}))
 assert.equal(aiVersion(s,{headline:'Sessions',tagline:'Start now',cta:'Book',aboutTitle:'Our approach',design:'invalid'}).layout,s.layout)
 assert.equal(s.palette,'Moss')
})
test('generated HTML is escaped, standalone and omits the prompt and hidden section',()=>{
 const site={...plan('Photography','Example','en'),brief:'private prompt',headline:'<script>window.x=1</script>',email:'invalid@email',order:['contact']}
 const html=documentFor(site,images(site))
 assert.match(html,/&lt;script&gt;/)
 assert.doesNotMatch(html,/<script|private prompt|mailto:|id="gallery"/)
 assert.equal(validEmail('artist@example.org'),true)
 assert.equal(validEmail('artist@example.org?bcc=a'),false)
})
test('handoffs exclude user input from links and reset after use',()=>{
 sendBrief('Sukoon: yoga')
 assert.equal(studioLink('hi',true),'/studio?lang=hi&agent=1')
 assert.equal(peekBrief(),'Sukoon: yoga')
 clearBrief()
 assert.equal(peekBrief(),null)
 const business=storeFields('Aaroh: Online store for mugs, plates in Jaipur')
 assert.deepEqual(storeFields('Aaroh | Jaipur | mugs, plates'),business)
 assert.equal(storeFields('Contact | Jaipur | 9999888877'),null)
 const info={...business,language:'hi',theme:'Muse',category:'Craft'}
 const ref=prepareRegistration(info)
 assert.equal(shopForRegistration(ref,'en'),null)
 assert.equal(shopForRegistration('wrong','hi'),null)
 assert.equal(shopForRegistration(ref,'hi').preferredDesign,'Editorial')
 assert.equal(profileFor({...info,theme:'unknown'}),null)
 assert.equal(profileFor({...info,offer:'x'.repeat(181)}),null)
 forgetRegistration()
 assert.equal(shopForRegistration(ref,'hi'),null)
})
test('task routing and navigation follow business intent and permissions, with no user-facing modes',()=>{
 const owner={workspaceRole:'owner'}
 assert.equal(canManage(owner),true)
 assert.equal(canManage({workspaceRole:'client_viewer'}),false)
 assert.equal(dashboardFor({guidedStart:'web'},owner,'small'),'advanced')
 assert.equal(dashboardFor({guidedStart:'local'},owner,'medium'),'simple')
 assert.equal(dashboardFor({guidedStart:'team',advancedAccess:{status:'pending'}},owner),'simple')
 assert.equal(dashboardFor({},owner,'medium'),'advanced')
 assert.equal(dashboardFor({},owner,'small'),'simple')
 for(const [text,key] of [['show my orders','orders'],['orders dikhao','orders'],['check stock','products'],['edit my website','website'],['open discounts','offers'],['I design products','']]){
  assert.equal(taskFor(text),key)
 }
})
test('paid website updates are bound to a business and revision, change copy only and never publish',()=>{
 const b={_id:'b1',name:'Aranya',category:'Architecture'}
 const draft={name:b.name,location:'Pune',catalogue:['Planning'],theme:'Forest',about:'Our story',hours:'10–6',whatsapp:'',
  website:{enabled:true,design:'Editorial',tagline:'Design in Pune',headline:'Our city',aboutTitle:'About',cta:'Enquire',booking:true,
   gallery:true,faq:[],services:[],commerce:{mode:'manual',refund:'Prior policy'}},photos:[{src:'existing',alt:'Office'}]}
 const page={draft,websiteTier:'advanced',revision:9}
 const initial=readDraft(b,page,'en')
 assert.equal(draftChange(b,page,initial).diff.length,0)
 const site=editPlan(initial,'Headline: In the city')
 const {body,diff}=draftChange(b,page,site)
 assert.deepEqual(body,{action:'draft',revision:9,profile:{...draft,website:{...draft.website,headline:'In the city'}}})
 assert.deepEqual(diff,[{field:'headline',from:'Our city',to:'In the city'}])
 assert.equal(draftChange({...b,_id:'b2'},page,site),null)
 assert.equal(draftChange(b,{...page,revision:10},site),null)
 assert.equal(draftChange(b,{...page,websiteTier:'basic'},site),null)
 assert.equal(draftChange(b,page,{...site,intro:'x'.repeat(241)}),null)
 assert.equal(draftChange(b,{websiteTier:'premium',revision:0},plan('Design studio',b.name,'en')).body.action,'draft')
})

test('explicit guest rejoin cannot carry authenticated or mismatched drafts',async()=>{
 const {offerGuestCanvas,guestCanvas,clearGuestCanvas}=await import('../src/studio/entry.mjs')
 const site=plan('Mugs and vases','Atelier','en')
 assert.equal(offerGuestCanvas({...site,source:'account'},'t'),false)
 assert.equal(offerGuestCanvas(site,''),false)
 assert.equal(offerGuestCanvas(site,'right'),true)
 assert.equal(guestCanvas('other'),null)
 assert.deepEqual(guestCanvas('right'),site)
 clearGuestCanvas()
 assert.equal(guestCanvas('right'),null)
 const {collectionFor}=await import('../src/landing/storeThemes.mjs')
 assert.equal(collectionFor('Mugs, plates, vases','Mitti').id,'craft')
 assert.equal(collectionFor('Custom leather handbags','Nomad').id,'fashion')
})
