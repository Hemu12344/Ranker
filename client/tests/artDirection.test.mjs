import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {pictures,imagePath,brandTokens,validDirection,localDirection,inkFor} from '../src/simple/artDirection.mjs'
import {localChoices,dress,validSet} from '../src/simple/presentation.mjs'

test('Local comparison works in Hindi and never fetches generated URLs',()=>{
 for(const id of pictures.filter(x=>x!=='graphic')){
  assert.ok(existsSync(new URL('../public'+imagePath(id),import.meta.url)),id)
 }
 assert.equal(imagePath('https://example.org'),null)
 assert.equal(localDirection('सोने के आभूषण').image,'jewel')
 assert.equal(localDirection('मोबाइल की मरम्मत').image,'tools')
 assert.equal(localDirection('custom precision equipment').image,'graphic')
 assert.equal(localDirection('Interior design',1).image,'lounge')
})
test('The owner can change the layout without modifying photos, hidden sections or service data',()=>{
 const choices=localChoices('Interior design','website').map((p,i)=>({...p,direction:localDirection('Interior design',i)}))
 assert.ok(validSet(choices))
 assert.ok(!validSet(choices.map(p=>({...p,direction:choices[1].direction}))))
 const profile={name:'My studio',catalogue:['Kitchens'],photos:[{src:'/owner'}],website:{enabled:true,hiddenSections:['About']}}
 const next=dress(profile,choices[1])
 assert.deepEqual(next.photos,profile.photos)
 assert.deepEqual(next.catalogue,profile.catalogue)
 assert.deepEqual(next.website.hiddenSections,['About'])
 assert.equal(next.presentation.direction.composition,'split')
 assert.ok(!profile.presentation)
})
test('Brand colour controls always choose a contrasting ink and reject invalid style values',()=>{
 for(let i=0;i<256;i++){
  const channel=i.toString(16).padStart(2,'0'),color='#'+channel.repeat(3)
  const luminance=i<=10?i/255/12.92:((i/255+.055)/1.055)**2.4
  assert.ok((inkFor(color)==='#ffffff'?1.05/(luminance+.05):(luminance+.05)/.05)>=4.5)
 }
 const direction=localDirection('Wedding',2)
 assert.ok(validDirection(direction))
 assert.equal(brandTokens(direction)['--at-slant'],'italic')
 for(const change of [{paper:'url(a)'},{face:'script'},{crop:'-1'},{image:'data:image'},{html:true}]){
  assert.deepEqual(brandTokens({...direction,...change}),{})
 }
})

test('Six complete AI options are required and voice selection reaches the last card',async()=>{
 const {validBatch}=await import('../src/simple/presentation.mjs')
 const {spokenDesign}=await import('../src/simple/studio.mjs')
 const rows=localChoices('Ceramics','store')
 const batch=[...rows,...rows].map((p,i)=>({...p,direction:localDirection('Ceramics',i),invitation:'Explore the collection'}))
 assert.ok(validBatch(batch))
 assert.ok(!validBatch(batch.slice(0,5)))
 assert.ok(!validBatch([...batch.slice(0,5),batch[0]]))
 assert.equal(spokenDesign('छठा डिज़ाइन',batch,[0,1,2,3,4,5],0),5)
})
test('Editing the visual order respects existing sections and never re-enables hidden content',()=>{
 const direction={...localDirection('Bakery'),composition:'folio',mark:'loop',button:'soft',display:'journal',sequence:['FAQ','About','Gallery']}
 const website={enabled:true,sectionOrder:['About','Gallery','FAQ','Booking'],hiddenSections:['Gallery']}
 const out=dress({website},{...localChoices('Bakery','website')[0],first:'FAQ',direction})
 assert.deepEqual(out.website.sectionOrder,['FAQ','About','Gallery','Booking'])
 assert.deepEqual(out.website.hiddenSections,['Gallery'])
 assert.equal(out.presentation.direction.mark,'loop')
 for(const change of [{mark:'svg'},{button:'custom'},{display:'script'},{sequence:['FAQ','FAQ']},{sequence:['Services','Store']}]){
  assert(!validDirection({...direction,...change}))
 }
})
