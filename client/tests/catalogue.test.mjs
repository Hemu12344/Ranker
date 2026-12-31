import test from 'node:test'
import assert from 'node:assert/strict'
import {additions,validBatch,appendLabels,photoSize} from '../src/simple/catalogue.mjs'

test('speech and typed lists accept Hindi, English and Hinglish',()=>{
 assert.deepEqual(additions([],'ब्रेड और दूध, दही\nTea aur paneer and Lassi'),{names:['ब्रेड','दूध','दही','Tea','paneer'],skipped:1})
 assert.deepEqual(additions([],'• Cut and colour\nCoffee\nTea','photo').names,['Cut and colour','Coffee','Tea'])
})
test('reject amounts, phone-like lines and markup instead of deriving facts',()=>{
 const entries='Paneer ₹90\nUPI contact\n000-000-0000\n०००० ००००\nA@shop\nhttps://test\nCake <b>\nMenu\nDosa'
 assert.deepEqual(additions([],entries,'photo'),{names:['Dosa'],skipped:8})
 assert.equal(validBatch([],['Coffee 90']),false)
 assert.equal(validBatch([],[' ']),false)
 assert.equal(validBatch([],['<script>']),false)
 assert.equal(validBatch([],['x'.repeat(151)]),false)
})
test('repeated names, profile duplicates and limits are handled before preview',()=>{
 const existing=Array(19).fill('Hair spa')
 assert.deepEqual(additions(existing,'HAIR   SPA, Styling, styling, Shampoo'),{names:['Styling'],skipped:3})
 assert.equal(validBatch(existing,['Nails','Facial']),false)
 assert.equal(validBatch([],['A','a']),false)
 assert.equal(validBatch([],['a','b','c','d','e','f']),false)
 assert.equal(validBatch(['Bread'],['ＢＲＥＡＤ']),false)
})
test('append labels without changing prices on old items, stock or service details',()=>{
 const profile={catalogue:['Tea'],prices:['₹20','orphan'],website:{services:[{name:'Tea'}],commerce:{mode:'manual'}}}
 const saved=structuredClone(profile)
 const candidate=appendLabels(profile,['Latte'])
 assert.deepEqual(profile,saved)
 assert.deepEqual(candidate,{...saved,catalogue:['Tea','Latte'],prices:['₹20','']})
 assert.throws(()=>appendLabels(profile,['tea']))
})
test('strict JPG and PNG type, dimensions and pixel cap checked before decoder',()=>{
 const jpeg=Uint8Array.from([255,216,255,224,0,2,255,192,0,8,8,2,0,3,0,1])
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,4,0,0,0,3,0])
 assert.deepEqual(photoSize('image/jpeg',jpeg),{width:768,height:512})
 assert.deepEqual(photoSize('image/png',png),{width:1024,height:768})
 assert.throws(()=>photoSize('image/png',jpeg))
 assert.throws(()=>photoSize('image/jpeg',jpeg.slice(0,13)))
 assert.throws(()=>photoSize('text/html',png))
 png[18]=png[22]=16
 assert.throws(()=>photoSize('image/png',png))
})
