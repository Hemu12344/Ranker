import test from 'node:test'
import assert from 'node:assert/strict'
import {validPresentation,validSet,localChoices,designLabels,fields} from '../src/simple/presentation.mjs'
import {enquiryGuide} from '../src/simple/enquiryGuide.mjs'
const work='We repair astronomical instruments'
const choice=localChoices(work,'website')[0]
test('any line of work gets three editable options, with a different lead for different goals',()=>{
 for(const [text,goal] of [[work,'estimate'],['We rent astronomical instruments','dates'],['Wholesale optics','bulk'],
  ['फोटो और पोर्टफोलियो','portfolio'],['जाँच के लिए बुकिंग','visit'],['Raag sikhata hoon','consult']]){
  const options=localChoices(text,'website')
  assert.ok(validSet(options))
  assert.equal(options[0].intent,goal)
  assert.deepEqual(options,localChoices(text,'website'))
 }
 assert.equal(localChoices('Bioacoustic archive','store')[0].intent,'browse')
 assert.ok(!validSet([choice,choice,choice]))
 for(const lang of ['en','hi','hinglish']){
  const t=designLabels(lang)
  for(const key of Object.keys(fields).filter(k=>k!=='design'))for(const option of fields[key])assert.ok(t[option])
 }
})
test('offline suggestions distinguish ordinary words from booking, rental and quote requests',()=>{
 for(const work of ['किराना का सामान बेचता हूं','किराना स्टोर']){
  assert.equal(localChoices(work,'store')[0].intent,'browse')
 }
 for(const work of ['I teach different forms of music','Updates for parents','Customer success training','Current accounts','Bookkeeping for visitors']){
  assert.equal(localChoices(work,'website')[0].intent,'consult')
 }
 for(const work of ['Tent rentals','Renting a studio','Kiraye par telescope','किराए पर घर','स्कूटर किराये पर','किराया']){
  assert.equal(localChoices(work,'website')[0].intent,'dates')
 }
 assert.equal(localChoices('Customised glassware','website')[0].intent,'estimate')
 assert.equal(localChoices('Clinic appointments','website')[0].intent,'visit')
})
test('personalized enquiry text and localized prompts reach the buyer',()=>{
 const p={studioLanguage:'hi',industry:'other',presentation:{...choice,invitation:'सर्वे का खर्च पूछें'}}
 assert.equal(enquiryGuide(p).action,p.presentation.invitation)
 assert.match(enquiryGuide(p).questions[0],/खर्च/)
 assert.match(enquiryGuide({...p,studioLanguage:'hinglish',presentation:{...choice,intent:'dates'}}).questions[0],/dates/)
 assert.ok(!validPresentation({...choice,invitation:'Call 800'}))
 assert.ok(!validPresentation({...choice,invitation:'<img>'}))
})
