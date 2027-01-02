import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {ist,estimate,transition,update} from '../src/services/dealBook.js'
import {extractItems} from '../src/services/quoteAssistant.js'
const now=new Date('2026-12-31T18:30Z')
const today=ist(now)
const row={request:randomUUID(),source:'Offline',items:[{description:'Art',quantity:2,unitMinor:5000}],validUntil:today,nextDate:today}
test('IST calendar, strict quote format and server-calculated totals',()=>{
 assert.equal(today,'2027-01-01')
 assert.equal(ist(now,-1),'2026-12-31')
 assert.equal(estimate(row,now).totalMinor,10000)
 for(const invalid of [{totalMinor:1},{items:[]},{nextDate:'2026-12-31'},{validUntil:'2027-02-29'},{validUntil:ist(now,91)},
  {items:[{description:'Art',quantity:1000,unitMinor:100001}]}])assert.equal(estimate({...row,...invalid},now),null)
})
test('paid and returned transitions require explicit amounts and leave a trace',()=>{
 const base={...row,journal:[],stage:'accepted',receivedMinor:3000,totalMinor:10000}
 const move=(action,amountMinor,props)=>transition({...base,...props},{action,amountMinor},now)
 assert.equal(move('received',7001),null)
 assert.equal(move('returned',3001),null)
 assert.equal(move('received',7000).stage,'paid')
 assert.equal(move('received',7000,{stage:'sent'}),null)
 assert.equal(move('declined'),null)
 assert.equal(move('accepted',undefined,{stage:'sent',validUntil:ist(now,-1)}),null)
 assert.equal(move('received',1000,{journal:Array(200)}),null)
 const input={id:'a'.repeat(24),revision:0,action:'received',amountMinor:50}
 assert.equal(update.safeParse(input).success,false)
 assert.equal(update.safeParse({...input,confirmed:true}).success,true)
 assert.equal(update.safeParse({...input,confirmed:true,amountMinor:-1}).success,false)
})
test('AI-assisted extraction discards prices or quantities absent from the note',()=>{
 const input='2 Lamps 1,200, Wrap'
 const line={quantity:'2',description:'Lamps',price:'1,200'}
 const parse=item=>extractItems(input,JSON.stringify({items:[line,item]})).items
 assert.deepEqual(parse({description:'Wrap',quantity:'2',price:'9999'}),[{...line,price:'1200'},{description:'Wrap',quantity:'',price:''}])
 assert.throws(()=>parse({...line,description:'Free item'}))
 assert.throws(()=>parse({...line,action:'buy'}))
})
