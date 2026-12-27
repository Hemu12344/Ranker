import test from 'node:test'
import assert from 'node:assert/strict'
import {dates,planDay,write,campaign,payload} from '../src/contentPlan.mjs'
const b={name:'Example',services:['Design','Support'],city:'Noida',area:'Sector 63 Noida'}
const d=planDay(b,0,'Hindi')
test('30 dates across leap day and year',()=>{
 assert.equal(dates('2028-02-28')[1],'2028-02-29')
 assert.equal(dates('2026-12-27')[29],'2027-01-25')
})
test('30 distinct channel and topic combinations in every language',()=>{
 for(const language of ['English','Hindi','Hinglish']){
 const rows=dates('2026-01-01').map((_,i)=>planDay(b,i,language))
 assert.equal(new Set(rows.map(x=>x.caption)).size,30)
 assert.ok(rows.every(x=>x.caption.includes(b.name)&&x.caption.includes(x.subject)&&!x.caption.includes('undefined')))
 }
})
test('Hindi, no repeated city, no website required',()=>{
 assert.match(d.caption,/तलाश/)
 assert.doesNotMatch(d.caption,/Noida, Noida/)
 assert.equal(campaign(b,d).contact,'')
})
test('rewrite resets stage and keeps revision',()=>{
 const next=write(b,{...d,stage:'Posted',revision:3,source:'Instagram'})
 assert.equal(next.stage,'Draft');assert.equal(next.revision,3);assert.match(next.caption,/#Noida/)
})
test('campaign starts with zero counts and payload does not trust ids',()=>{
 assert.equal(campaign(b,d).sales,0)
 assert.deepEqual(payload({...d,workspaceId:'foreign',day:'no'}),d)
})
