import test from 'node:test'
import assert from 'node:assert/strict'
import { DAY, cadenceDays, monitorPolicy, scheduleAllowed, nextEligibleRun, weekKey, configuredProviders } from '../src/services/monitoringPolicy.js'
import { compareMonitoringScans, compareWebsiteChecks, eventEnabled } from '../src/services/monitoringEvidence.js'
import { buildGrowthBrief } from '../src/services/growthBrief.js'
const business = { _id: 'b', name: 'Our Business', aliases: ['Our Shop'], website: 'https://example.com' }
const approved = [{ _id: 'r1', name: 'Rival One', status: 'approved' }, { _id: 'r2', name: 'Rival Two', status: 'pending' }]
const result = (prompt, answer, overrides = {}) => ({ provider: 'gemini', model: 'test-model', status: 'completed',
  prompt, rawResponse: answer, evidenceType: 'ai_generated', geoAnalysis: { mentionStatus: 'not_mentioned' }, ...overrides })
test('plans require active saved questions, allow weekly trial, and gate daily and website monitoring', () => {
  assert.equal(scheduleAllowed('trial', 'geo', 'weekly', 3), true)
  assert.equal(scheduleAllowed('trial', 'geo', 'daily', 1), false)
  assert.equal(scheduleAllowed('trial', 'website', 'weekly'), false)
  assert.equal(scheduleAllowed('trial', 'report', 'weekly'), true)
  assert.equal(scheduleAllowed('growth', 'geo', 'daily', 5), true)
  assert.equal(scheduleAllowed('growth', 'geo', 'daily', 6), false)
  assert.equal(scheduleAllowed('starter', 'website', 'daily'), false)
  assert.equal(scheduleAllowed('unknown', 'geo', 'weekly', 1), false)
  assert.equal(monitorPolicy('agency').websites > monitorPolicy('starter').websites, true)
})
test('schedule cooldown and fixed UTC Monday quotas', () => {
  const now = new Date('2026-12-28T08:00:00Z')
  assert.equal(+nextEligibleRun(now, null, 'report', 'weekly'), +now)
  const previous = new Date(+now - 1000)
  assert.equal(+nextEligibleRun(now, previous, 'geo', 'daily'), +previous + DAY)
  assert.equal(+nextEligibleRun(now, previous, 'website', 'weekly'), +previous + 7 * DAY)
  assert.equal(cadenceDays('report', 'daily'), 7)
  assert.equal(weekKey(new Date('2026-12-27T23:59:59Z')), '2026-12-21')
  assert.equal(weekKey(now), '2026-12-28')
})
test('provider selection never allows mock or incomplete credentials', () => {
  assert.deepEqual(configuredProviders({ GEMINI_API_KEY: 'configured', GEMINI_MODEL: 'model', OPENAI_API_KEY: 'configured', ALLOW_MOCK_PROVIDER: 'true' }), ['gemini'])
  assert.deepEqual(configuredProviders({}), [])
})
test('exactly comparable results only; match current approved rivals in both samples', () => {
  const before = { results: [result('A', 'Rival One'), result('B', 'Rival Two'), result('C', 'Rival One')] }
  const after = { results: [result('A', 'Our Business', { geoAnalysis: { mentionStatus: 'mentioned' } }), result('B', 'Rival One and Rival Two'), result('C', 'Our Shop', { geoAnalysis: { mentionStatus: 'mentioned' } })] }
  const change = compareMonitoringScans(before, after, business, approved)
  assert.equal(change.pairs, 3)
  assert.equal(change.beforeMentions, 0)
  assert.equal(change.afterMentions, 2)
  assert.deepEqual(change.changes, [{ id: 'r1', name: 'Rival One', before: 2, after: 1 }])
})
test('model changes, duplicate keys, uncertain and mock answers cannot trigger an alert', () => {
  const a = { results: [result('A','x'), result('B','x'), result('C','x'), result('D','x'), result('E','x'), result('F','x'), result('G','x')] }
  const b = { results: [result('A','y'), result('B','y',{ model:'other' }), result('C','y',{provider:'mock'}),
    result('D','y',{geoAnalysis:{mentionStatus:'uncertain'}}), result('E','y'), result('E','z'),
    result('F','y',{evidenceType:'search_grounded'}), result('G','',{status:'failed'})] }
  const change = compareMonitoringScans(a, b, business, approved)
  assert.equal(change.pairs, 1)
  assert.equal(change.eligible, false)
  assert.deepEqual(change.changes, [])
})
test('newly approved names present in both answers do not create artificial movement', () => {
  const scan = { results: ['A','B','C'].map(p => result(p,'Rival One')) }
  const change = compareMonitoringScans(scan, scan, business, approved)
  assert.equal(change.eligible, true)
  assert.deepEqual(change.changes, [])
})
test('website changes compare identical URL, version, and measured checks only', () => {
  const base = { url:'https://example.com/', auditVersion:2, httpStatus:200, checks: [
    {key:'title', status:'passed'}, {key:'h1',status:'needs_attention'}, {key:'social',status:'unknown'} ] }
  const after = { ...base, checks: [{key:'title',title:'Page title',status:'needs_attention'}, {key:'h1',title:'H1',status:'passed'}, {key:'social', status:'needs_attention'}, {key:'new',status:'needs_attention'}] }
  assert.deepEqual(compareWebsiteChecks(base, after).newIssues.map(x=>x.key), ['title'])
  assert.deepEqual(compareWebsiteChecks(base, after).resolved.map(x=>x.key), ['h1'])
  assert.equal(compareWebsiteChecks(base, {...after,httpStatus:null}).comparable, false)
  assert.equal(compareWebsiteChecks(base, {...after,url:'https://other.example/'}).comparable, false)
  assert.equal(compareWebsiteChecks(base, {...after,auditVersion:3}).comparable, false)
})
test('notification delivery respects workspace user preferences; competitor alerts opt in', () => {
  assert.equal(eventEnabled('competitorActivity',{}),false)
  assert.equal(eventEnabled('competitorActivity',{competitorActivity:true}),true)
  assert.equal(eventEnabled('weeklyReports',{weeklyReports:false}),false)
  assert.equal(eventEnabled('rankingChanges',{rankingChanges:false}),false)
  assert.equal(eventEnabled('websiteIssues',{monitoringAlerts:false}),false)
  assert.equal(eventEnabled('monitoringAlerts',{inAppNotifications:false}),false)
  assert.equal(eventEnabled('weeklyReports',{}),true)
})
test('PageSpeed-only partial audit does not look like zero technical problems', () => {
  const brief=buildGrowthBrief({business,day:'2026-12-28',website:{_id:'w',checks:[],httpStatus:null},profile:null,scan:null,leads:{due:0},competitors:[],recommendations:[]})
  assert.equal(brief.metrics.websiteIssues,null)
  assert.ok(brief.actions.some(x=>x.key==='website:retry'))
})
