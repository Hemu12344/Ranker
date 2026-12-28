import test from 'node:test'
import assert from 'node:assert/strict'
import { planRoadmap, compareProgress, validateContentDraft, memoryTimeline } from '../src/services/growthProgress.js'

const now = new Date('2026-12-28T12:00:00Z')
test('roadmap snapshots real observations, caps plan size and has 30/60/90 milestones', () => {
  const actions = Array.from({ length: 20 }, (_, i) => ({ title: 'Issue ' + i, observation: 'Observed ' + i, steps: ['Fix'], source: { label: 'Website audit', at: now }, page: 'seo' }))
  const basic = planRoadmap({ actions }, now), paid = planRoadmap({ actions }, now, true)
  assert.equal(basic.length, 7); assert.equal(paid.length, 14)
  assert.equal(basic[0].detail, 'Observed 0')
  assert.deepEqual([...new Set(basic.map(t=>t.milestone))], [30,60,90])
  assert.equal(basic.at(-1).dueAt.toISOString(), '2027-03-28T12:00:00.000Z')
  assert.equal(basic[0].completedAt, null)
  assert.equal(planRoadmap({ actions: [] }, now)[0].source, 'Planning suggestion')
})
const answer = (prompt, mentioned, overrides={}) => ({ provider:'gemini', status:'completed', model:'m', evidenceType:'ai_generated', prompt, rawResponse:'answer', geoAnalysis:{ mentionStatus:mentioned?'mentioned':'not_mentioned' }, ...overrides })
const before = { _id:'a', createdAt:'2026-12-01', completedAt:'2026-12-02', results:[answer('one',false),answer('two',true),answer('three',false),answer('mock',true,{provider:'mock'}),answer('changed',true)] }
const after = { _id:'b', createdAt:'2026-12-04', completedAt:'2026-12-05', results:[answer('one',true),answer('two',true),answer('three',false),answer('mock',true,{provider:'mock'}),answer('changed',false,{model:'different'})] }
test('impact matches real answers, excludes model changes and returns details only for extended plan', () => {
  const basic=compareProgress('scan',before,after,'2026-12-03')
  assert.equal(basic.total,3); assert.equal(basic.beforeCount,1);assert.equal(basic.afterCount,2)
  assert.equal(basic.deltaPoints,33.3);assert.equal(basic.pairs,undefined)
  assert.equal(compareProgress('scan',before,after,null,true).pairs.length,3)
})
test('overlap, reversed dates and action outside the interval are rejected', () => {
  assert.throws(()=>compareProgress('scan',after,before))
  assert.throws(()=>compareProgress('scan',before,{...after,createdAt:'2026-12-01'}))
  assert.throws(()=>compareProgress('scan',before,after,'2026-12-06'))
})
test('insufficient matches do not imply a mention rate', () => {
  const result=compareProgress('scan',before,{...after,results:[answer('one',true)]})
  assert.equal(result.eligible,false);assert.equal(result.beforeRate,null)
})
test('website impact matches the same measured check keys only', () => {
  const base={_id:'a',url:'https://example.com',auditVersion:2,httpStatus:200,elapsedMs:1000,auditedAt:'2026-12-01',checks:[{key:'x',status:'needs_attention'},{key:'y',status:'passed'},{key:'z',status:'unavailable'}]}
  const follow={...base,_id:'b',auditedAt:'2026-12-04',checks:[{key:'x',title:'Main title',status:'passed'},{key:'y',title:'Language',status:'needs_attention'},{key:'z',status:'passed'}]}
  const result=compareProgress('website',base,follow,'2026-12-03',true)
  assert.equal(result.total,2);assert.equal(result.resolvedCount,1);assert.equal(result.newIssueCount,1)
  assert.deepEqual(result.resolved,['Main title'])
  assert.equal(compareProgress('website',base,{...follow,url:'https://different.example'},null).eligible,false)
  assert.equal(compareProgress('website',base,{...follow,auditVersion:3},null).eligible,false)
})
test('validated draft allows only text within editor limits', () => {
  assert.deepEqual(validateContentDraft('{"headline":"Draft","caption":"Ask for details","extra":true}'),{headline:'Draft',caption:'Ask for details'})
  assert.throws(()=>validateContentDraft(JSON.stringify({headline:'a'.repeat(65),caption:'ok'})))
  assert.throws(()=>validateContentDraft('{"headline":"a","caption":123}'))
  assert.throws(()=>validateContentDraft('not json'))
})
test('memory is chronological and does not count task completion as outcome', () => {
  const items=memoryTimeline({notes:[{_id:'note',createdAt:now,text:'Decision'}],tasks:[{key:'task',title:'Fix title',completedAt:'2026-12-01'}],scans:[{_id:'old'}]})
  assert.equal(items.length,2);assert.equal(items[0].type,'Your note');assert.equal(items[1].detail,'Task marked complete.')
})
