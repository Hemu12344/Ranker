import test from 'node:test'
import assert from 'node:assert/strict'

import {
  calculateSEOScore,
  buildSEOActionPlan,
} from '../src/services/seoScoring.js'

import {
  analyzeSEOContent,
} from '../src/services/seoContent.js'

test('SEO score excludes unmeasured checks', () => {
  const result = calculateSEOScore([
    { key: 'https', status: 'passed' },
    { key: 'title', status: 'needs_attention' },
    { key: 'schema', status: 'not_measured' },
  ])

  assert.equal(result.overall, 50)
  assert.equal(result.measuredChecks, 2)
  assert.equal(result.categories.geoReadiness, null)
})

test('Empty audit does not produce fake score', () => {
  assert.equal(calculateSEOScore([]).overall, null)
})

test('Action plan sorts high priority first', () => {
  const result = buildSEOActionPlan([
    { key: 'og_title', status: 'needs_attention' },
    { key: 'index', status: 'needs_attention' },
  ])

  assert.equal(result[0].key, 'index')
  assert.equal(result[0].priority, 'high')
})

test('Content analyzer detects configured keywords', () => {
  const result = analyzeSEOContent(`
    <html>
      <head><title>Gym in Mathura</title></head>
      <body>
        <h1>Fitness Centre</h1>
        <p>Rank Fitness offers gym training in Mathura.</p>
      </body>
    </html>
  `, {
    name: 'Rank Fitness',
    city: 'Mathura',
    keywords: ['gym', 'fitness'],
    services: ['gym training'],
  })

  assert.equal(result.keywordCoverage[0].inTitle, true)
  assert.equal(result.serviceCoverage[0].found, true)
})

test('Missing configured keywords are not invented', () => {
  const result = analyzeSEOContent('<h1>Welcome</h1>')
  assert.equal(result.keywordCoverage.length, 0)
})