import robotsParser from 'robots-parser'

import {
  secureCrawlFetch,
  sameWebsite,
} from './secureFetch.js'

async function loadRobotsPolicy(origin, deadline) {
  const robotsUrl = new URL(
    '/robots.txt',
    origin
  ).href

  try {
    const response = await secureCrawlFetch(
      robotsUrl,
      origin,
      { deadline }
    )

    // Do not reuse another origin's policy.
    if (new URL(response.url).origin !== origin) {
      throw new Error('Cross-origin robots redirect')
    }

    if ([404, 410].includes(response.statusCode)) {
      return {
        origin,
        url: robotsUrl,
        status: 'missing',
        sitemaps: [],
        crawlDelay: null,
        allowed: () => true,
      }
    }

    if (
      response.statusCode !== 200 ||
      response.unsupported ||
      !/^text\/plain(?:\s*;|$)/i.test(
        response.contentType
      )
    ) {
      throw new Error('Robots policy unavailable')
    }

    const parser = robotsParser(
      robotsUrl,
      response.body
    )

    return {
      origin,
      url: robotsUrl,
      status: 'found',

      sitemaps: parser
        .getSitemaps()
        .filter(url => sameWebsite(url, origin))
        .slice(0, 10),

      crawlDelay:
        parser.getCrawlDelay('RankAI-Crawler') ?? null,

      allowed: url =>
        parser.isAllowed(
          url,
          'RankAI-Crawler'
        ) !== false,
    }
  } catch {
    return {
      origin,
      url: robotsUrl,
      status: 'unavailable',
      sitemaps: [],
      crawlDelay: null,
      allowed: () => false,
    }
  }
}

export async function analyzeRobots(
  website,
  deadline
) {
  const target = new URL(website)

  const primaryOrigin = target.origin

  const alternate = new URL(primaryOrigin)

  alternate.hostname = target.hostname.startsWith('www.')
    ? target.hostname.slice(4)
    : `www.${target.hostname}`

  const origins = [
    ...new Set([
      primaryOrigin,
      alternate.origin,
    ]),
  ]

  const policies = new Map()

  for (const origin of origins) {
    if (Date.now() >= deadline) break

    const policy = await loadRobotsPolicy(
      origin,
      deadline
    )

    policies.set(origin, policy)
  }

  const primary = policies.get(primaryOrigin)

const decision = value => {
  try {
    const url = new URL(value)

    const policy = policies.get(url.origin)

    if (
      !policy ||
      policy.status === 'unavailable'
    ) {
      return {
        allowed: false,

        reason: 'robots_unavailable',
      }
    }

    if (!policy.allowed(url.href)) {
      return {
        allowed: false,

        reason: 'robots_disallowed',
      }
    }

    return {
      allowed: true,

      reason: 'allowed',
    }
  } catch {
    return {
      allowed: false,

      reason: 'invalid_url',
    }
  }
}

const allowed = value =>
  decision(value).allowed

  const available = [...policies.values()]

  const sitemaps = [
    ...new Set(
      available.flatMap(policy => policy.sitemaps)
    ),
  ].slice(0, 10)

  const crawlDelay = Math.max(
    0,
    ...available.map(
      policy => Number(policy.crawlDelay) || 0
    )
  )

  return {
    report: {
      status: primary?.status || 'unavailable',

      url: primary?.url,

      sitemaps,

      crawlDelay,

      homepageAllowed: allowed(website),

      observation:
        'Robots policies are evaluated independently for each website origin.',

      origins: available.map(policy => ({
        origin: policy.origin,
        status: policy.status,
        url: policy.url,
        crawlDelay: policy.crawlDelay,
        sitemapCount: policy.sitemaps.length,
      })),
    },

    allowed,
  }
}