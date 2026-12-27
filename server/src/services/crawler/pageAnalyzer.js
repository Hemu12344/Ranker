import { load } from 'cheerio'

import {
  inspectHTML,
} from '../websiteAudit.js'

import {
  calculateSEOScore,
} from '../seoScoring.js'

import {
  normalizeCrawlURL,
  sameWebsite,
} from './secureFetch.js'

import {
  classifyCrawlURL,
} from './urlPolicy.js'

export function analyzeCrawledPage(
  response,
  website
) {
  const $ = load(response.body)

  const policy = classifyCrawlURL(
    response.url,
    website
  )

  if (!policy.allowed) {
    return {
      finalUrl: response.url,
      statusCode: response.statusCode,
      status: 'skipped',
      seoScore: null,
      indexable: null,
      errorMessage:
        `Excluded page: ${policy.reason}`,
    }
  }

  const title = $('title')
    .first()
    .text()
    .trim()

  const description =
    $('meta[name="description"]')
      .first()
      .attr('content') || ''

  const canonical =
    $('link[rel="canonical"]')
      .first()
      .attr('href') || ''

const internalLinks = new Set()

const excludedLinks = new Set()

 $('a[href]').each((_, element) => {
  const href = $(element).attr('href')

  if (!href || href.startsWith('#')) {
    return
  }

  const normalized = normalizeCrawlURL(
    href,
    response.url
  )

  if (
    !normalized ||
    !sameWebsite(normalized, website)
  ) {
    return
  }

  const result = classifyCrawlURL(
    normalized,
    website
  )

  if (!result.allowed) {
    if (excludedLinks.size < 200) {
      const safeURL = new URL(normalized)

      safeURL.search = ''

      excludedLinks.add(safeURL.href)
    }

    return
  }

  if (result.url !== policy.url) {
    internalLinks.add(result.url)
  }
})

  const checks = inspectHTML(
    response.body,
    response.headers,
    response.url
  )

  const robots = [
    $('meta[name="robots"]').attr('content'),

    $('meta[name="googlebot"]').attr('content'),

    response.headers['x-robots-tag'],
  ]
    .filter(Boolean)
    .join(',')

  const indexable =
    !/\b(noindex|none)\b/i.test(robots)

  $('script,style,noscript,template').remove()

  const body = $('body')
    .text()
    .replace(/\s+/g, ' ')
    .trim()

  const wordCount = body
    ? body.split(/\s+/).length
    : 0

  // Exclude pages with no measurable content.
  // Do not treat all thin-content pages as utility pages.

  if (!title && !wordCount) {
    return {
      finalUrl: response.url,
      statusCode: response.statusCode,
      status: 'skipped',
      seoScore: null,
      indexable: null,
      wordCount,
      errorMessage:
        'No measurable static page content.',
      internalLinks: [...internalLinks].slice(0, 200),
    }
  }

  const issues = checks
    .filter(
      check => check.status === 'needs_attention'
    )
    .map(check => ({
      key: check.key,

      title: check.title,

      severity: [
        'index',
        'https',
        'title',
      ].includes(check.key)
        ? 'high'
        : 'medium',

      observation: check.observation,

      action: check.action,
    }))

  if (canonical) {
    const canonicalURL = normalizeCrawlURL(
      canonical,
      response.url
    )

    if (
      !canonicalURL ||
      !sameWebsite(canonicalURL, website)
    ) {
      issues.push({
        key: 'canonical_review',

        title: 'Review canonical destination',

        severity: 'medium',

        observation:
          'Canonical points outside the website or is invalid.',

        action:
          'Verify the intended canonical destination.',
      })
    }
  }

  return {
    finalUrl: response.url,

    statusCode: response.statusCode,

    status: 'success',

    title: title.slice(0, 500),

    description: description.slice(0, 1000),

    canonical: canonical.slice(0, 2048),

    indexable,

    seoScore: calculateSEOScore(checks).overall,

    wordCount,

    responseTime: response.responseTime,

    internalLinks: [...internalLinks].slice(0, 200),

    checks,

    issues,
  }
}