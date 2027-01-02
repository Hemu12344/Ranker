import test from 'node:test'
import assert from 'node:assert/strict'
import {paise,parseList,planFit,review,quoteText} from '../src/revenue/quote.mjs'

test('exact quote totals for Indian amounts and Hindi quantities',()=>{
 const example=parseList('२ × चाँदी @ ₹१,२५०.५०\n1 x Cover @ 199')
 assert.equal(review(example).total,270000)
 assert.equal(review(example).valid,true)
 assert.equal(paise('1,10,345.60'),11034560)
 for(const x of ['.2','12,34','1.999','1e5','-100','Infinity','1000000.01'])assert.equal(paise(x),0)
 for(const x of ['a 300','2 x dance @ -45','1 x sketch @ 1.3\nno price'])assert.equal(parseList(x),null)
 assert.equal(review(parseList('1 x work @ 10,00,000\n1 x cover @ 1')).valid,false)
 assert.equal(review(parseList('1001 x work @ 1')).valid,false)
})
test('lowest fitting plan respects trial and recommend no upgrade when covered',()=>{
 const data={plan:'trial',plans:[{id:'trial',max:3,price:0},{id:'pro',max:120,price:29900},{id:'basic',max:30,price:19900},{id:'enterprise',max:1000,price:null}]}
 assert.equal(planFit(data,3,'').covered,true)
 assert.equal(planFit(data,4,'').covered,false)
 assert.equal(planFit(data,30,200).target.id,'basic')
 assert.equal(planFit(data,31,150).breakEven,2)
 assert.equal(planFit(data,121,'').breakEven,null)
 assert.equal(planFit(data,1001,1).target,undefined)
 assert.equal(planFit(data,'-2',''),null)
})
test('share text excludes private follow-up and lead data',()=>{
 const quote={_id:'abcdef',leadId:'NEVER_EXPOSE',nextDate:'2027-01-02',stage:'accepted',receivedMinor:50000,totalMinor:250100,
 items:[{description:'Visit',quantity:2,unitMinor:125050}]}
 const text=quoteText('Yours',quote,'hi')
 assert.match(text,/बाकी ₹2,001/)
 assert.doesNotMatch(text,/2027|NEVER_EXPOSE/)
})
