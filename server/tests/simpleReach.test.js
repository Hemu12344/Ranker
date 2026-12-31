import {test} from 'node:test'
import assert from 'node:assert/strict'
import {siteForAudit,reachSummary,publishedDetails} from '../src/services/simpleReach.js'
const business={name:'Test',city:'Mathura'}
test('a publisher gets their live URL, drafts and shared host citations never stand in for a shop',()=>{
  assert.equal(siteForAudit(business,{slug:'private-shop',live:null}),'')
  assert.equal(siteForAudit(business,{handle:'test-shop',live:{name:'Test'}}),'https://www.growbhaya.com/p/test-shop')
  assert.equal(siteForAudit({...business,website:'https://test.example'},{handle:'test-shop',live:{}}),'https://test.example')
  assert.equal(siteForAudit(business,{slug:'../bad',live:{}}),'')
})
test('local view distinguishes absent evidence from zero hits and honors plan detail',()=>{
  const base={business,website:'',approved:[{name:'Test competitor'}],allowed:false,
    board:{providers:[],deep:false,rows:[],scans:0}}
  const empty=reachSummary(base)
  assert.equal(empty.ai.total,0)
  assert.equal(empty.competitors[0].mentions,null)
  assert.equal(empty.audit,null)
  const full=reachSummary({...base,board:{providers:[{total:2,hits:0}],scans:1,deep:true,
    rows:[{names:['Test competitor'],cited:true},{names:[],cited:false}]}})
  assert.equal(full.ai.citations,null)
  assert.equal(full.ai.hits,0)
  assert.equal(full.ai.total,2)
  assert.equal(full.competitors[0].mentions,1)
})
test('publication checks ignore private drafts and never return the merchant text',()=>{
  const draft={name:'Private',hours:'Private hours'}
  assert.equal(publishedDetails({draft}),null)
  const live={name:'Asha',location:'Mathura',catalogue:['Rice'],about:'Kirana'}
  assert.deepEqual(publishedDetails({draft,live}),{total:5,passed:4,next:'pageHours'})
})
