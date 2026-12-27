import test from 'node:test'
import assert from 'node:assert/strict'

import {
  normalizeCrawlURL,
  sameWebsite,
} from '../src/services/crawler/secureFetch.js'

import {
  summarizeCrawl,
} from '../src/services/crawler/crawlScoring.js'

import {
  getCrawlerLimits,
} from '../src/config/crawlerLimits.js'

test('removes URL fragments', () => {
  assert.equal(
    normalizeCrawlURL(
      '/services#pricing',
      'https://example.com'
    ),

    'https://example.com/services'
  )
})

test('rejects unsupported protocols', () => {
  assert.equal(
    normalizeCrawlURL(
      'javascript:alert(1)',
      'https://example.com'
    ),

    null
  )
})

test('rejects private IP literals', () => {
  assert.equal(
    normalizeCrawlURL(
      'http://127.0.0.1'
    ),

    null
  )
})

test('rejects URLs containing credentials', () => {
  assert.equal(
    normalizeCrawlURL(
      'https://user:pass@example.com'
    ),

    null
  )
})

test('allows same website links', () => {
  assert.equal(
    sameWebsite(
      'https://example.com/about',
      'https://example.com'
    ),

    true
  )
})

test('blocks external domains', () => {
  assert.equal(
    sameWebsite(
      'https://another.com',
      'https://example.com'
    ),

    false
  )
})

test('blocks insecure downgrade', () => {
  assert.equal(
    sameWebsite(
      'http://example.com',
      'https://example.com'
    ),

    false
  )
})

test('empty crawl has unavailable score', () => {
  assert.equal(
    summarizeCrawl([]).healthScore,

    null
  )
})

test('calculates measured page average', () => {
  const summary = summarizeCrawl([
    {
      url: 'https://example.com/a',
      status: 'success',
      seoScore: 80,
    },

    {
      url: 'https://example.com/b',
      status: 'success',
      seoScore: 60,
    },

    {
      url: 'https://example.com/c',
      status: 'failed',
      seoScore: null,
    },
  ])

  assert.equal(summary.healthScore, 70)
})

test('detects duplicate titles', () => {
  const summary = summarizeCrawl([
    {
      url: 'https://example.com/a',
      status: 'success',
      title: 'Same title',
    },

    {
      url: 'https://example.com/b',
      status: 'success',
      title: 'Same title',
    },
  ])

  assert.equal(
    summary.duplicateTitles.length,
    1
  )
})

test('detects confirmed broken URLs', () => {
  const summary = summarizeCrawl([
    {
      url: 'https://example.com/missing',
      status: 'failed',
      statusCode: 404,
    },
  ])

  assert.equal(
    summary.brokenLinks.length,
    1
  )
})

test('network timeout is not a confirmed broken link', () => {
  const summary = summarizeCrawl([
    {
      url: 'https://example.com/slow',
      status: 'failed',
      statusCode: null,
    },
  ])

  assert.equal(
    summary.brokenLinks.length,
    0
  )
})

test('enforces starter plan limits', () => {
  assert.equal(
    getCrawlerLimits('starter').pages,
    25
  )
})

test('enforces growth plan limits', () => {
  assert.equal(
    getCrawlerLimits('growth').pages,
    100
  )
})