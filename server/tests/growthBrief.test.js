import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGrowthBrief, localDay, validateAdvice, advisorDailyLimits } from '../src/services/growthBrief.js'

const business = { _id: 'b1', name: 'Demo Business', website: 'https://example.com', aliases: [] }
const result = (overrides = {}) => ({ provider: 'gemini', status: 'completed', rawResponse: 'Observed answer', prompt: 'Where to get help?', evidenceType: 'ai_generated', geoAnalysis: { mentionStatus: 'not_mentioned' }, ...overrides })
const defaults = { business, day: '2026-12-28', website: null, profile: null, leads: { due: 0 }, recommendations: [], competitors: [] }
test('local business day respects workspace timezone and invalid settings fall back to UTC', () => {
  const now = new Date('2026-12-27T21:00:00Z')
  assert.equal(localDay(now, 'Asia/Kolkata'), '2026-12-28')
  assert.equal(localDay(now, 'UTC'), '2026-12-27')
  assert.equal(localDay(now, 'invalid'), '2026-12-27')
})
test('missing or failed evidence stays unknown, not fabricated as zero', () => {
  const r = buildGrowthBrief({ business, day: defaults.day })
  assert.equal(r.metrics.websiteIssues, null)
  assert.equal(r.metrics.dueLeads, null)
  assert.equal(r.metrics.visibility, null)
  assert.equal(r.sources.scan, 'unavailable')
  assert.equal(r.actions.length, 0)
})
test('mock, uncertain, failed and empty responses do not count', () => {
  const scan = { _id: 's1', results: [result({ provider: 'mock' }), result({ status: 'failed' }), result({ rawResponse: '' }), result({ geoAnalysis: { mentionStatus: 'uncertain' } })] }
  const r = buildGrowthBrief({ ...defaults, scan })
  assert.equal(r.metrics.visibility.answers, 0)
  assert.equal(r.metrics.visibility.mentions, null)
  assert.equal(r.metrics.missedQuestions, null)
  assert.ok(r.actions.some(a => a.key === 'scan:setup'))
})
test('real answers, brand exclusions and observed rival matching are evidence-based', () => {
  const scan = { _id: 's1', completedAt: '2026-12-28T00:00:00Z', results: [
    result({ competitorDetails: [{ name: 'Approved', verified: true }, { name: 'Unapproved', verified: true }] }),
    result({ prompt: 'Demo Business details?' }),
    result({ geoAnalysis: { mentionStatus: 'mentioned' } }),
  ] }
  const r = buildGrowthBrief({ ...defaults, scan, competitors: [{ name: 'Approved' }], extended: true })
  assert.deepEqual(r.metrics.visibility, { answers: 3, mentions: 1, observedAt: scan.completedAt })
  assert.equal(r.metrics.missedQuestions, 1)
  assert.deepEqual(r.opportunities[0].rivals, ['Approved'])
  assert.equal(buildGrowthBrief({ ...defaults, scan, competitors: [{ name: 'Approved' }] }).opportunities[0].rivals.length, 0)
})
test('completion is observation-specific and recommendation statuses are preserved', () => {
  const website = { _id: 'w1', checks: [{ key: 'title', title: 'Page title', status: 'needs_attention', observation: 'Missing', action: 'Add a title' }] }
  const mark = { key: 'website:w1:title', status: 'completed' }
  const rec = { _id: 'r1', title: 'Review', category: 'visibility', priority: 'high', status: 'dismissed' }
  const r = buildGrowthBrief({ ...defaults, website, recommendations: [rec], marks: [mark] })
  assert.equal(r.metrics.websiteIssues, 1)
  assert.equal(r.completed[0].key, mark.key)
  assert.equal(r.dismissed[0].key, 'recommendation:r1')
  assert.ok(buildGrowthBrief({ ...defaults, website: { ...website, _id: 'w2' }, marks: [mark] }).actions.some(a => a.key === 'website:w2:title'))
})
test('CRM task remains tied to actual due follow-ups and tiers show bounded opportunities', () => {
  const scan = { _id: 's1', results: Array.from({ length: 10 }, (_, i) => result({ prompt: 'Question ' + i })) }
  const input = { ...defaults, scan, leads: { due: 2 } }
  const trial = buildGrowthBrief(input)
  const paid = buildGrowthBrief({ ...input, extended: true })
  assert.equal(trial.metrics.dueLeads, 2)
  assert.equal(trial.actions[0].key, 'leads:due')
  assert.equal(trial.actions[0].trackable, false)
  assert.equal(trial.opportunities.length, 2)
  assert.equal(paid.opportunities.length, 8)
  assert.ok(advisorDailyLimits.growth > advisorDailyLimits.trial)
})
test('advisor may only prioritize unique current action keys and bounded explanations', () => {
  assert.deepEqual(validateAdvice('{"priorities":[{"key":"a","reason":"Review first"}]}', ['a']), [{ key: 'a', reason: 'Review first' }])
  for (const priorities of [[], [{ key: 'unknown', reason: 'Invented' }], [{ key: 'a', reason: 'x' }, { key: 'a', reason: 'x' }], [{ key: 'a', reason: 'x'.repeat(401) }]]) {
    assert.throws(() => validateAdvice({ priorities }, ['a']))
  }
})
