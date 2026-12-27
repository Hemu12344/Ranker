import test from 'node:test'

import assert from 'node:assert/strict'

import {
  getCrawlAccess,
  getProcessingLimit,
} from '../src/config/crawlAccess.js'

const agencyLimits = {
  pages: 250,
  crawls: 50,
  depth: 3,
}

test('Public agency crawl is limited to 50 pages', () => {
  const result = getCrawlAccess(
    'agency',
    false,
    agencyLimits
  )

  assert.equal(result.pages, 50)

  assert.equal(result.mode, 'public')
})

test('Verified agency retains existing page limit', () => {
  const result = getCrawlAccess(
    'agency',
    true,
    agencyLimits
  )

  assert.equal(result.pages, 250)

  assert.equal(result.mode, 'verified')
})

test('Monthly quota is unchanged', () => {
  const result = getCrawlAccess(
    'agency',
    false,
    agencyLimits
  )

  assert.equal(result.crawls, 50)
})

test('Public access cannot exceed existing plan limit', () => {
  const result = getCrawlAccess(
    'growth',
    false,
    {
      pages: 10,
      crawls: 20,
      depth: 3,
    }
  )

  assert.equal(result.pages, 10)
})

test('Processing budget exceeds successful page budget', () => {
  assert.equal(
    getProcessingLimit(10),
    50
  )
})

test('Processing budget has an absolute upper bound', () => {
  assert.equal(
    getProcessingLimit(1000),
    2500
  )
})