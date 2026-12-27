import WebsiteCrawl from '../../models/WebsiteCrawl.js'
import CrawledPage from '../../models/CrawledPage.js'

import { analyzeRobots } from './robots.service.js'
import { analyzeSitemap } from './sitemap.service.js'
import { analyzeCrawledPage } from './pageAnalyzer.js'
import { summarizeCrawl } from './crawlScoring.js'
import {
  classifyCrawlURL,
} from './urlPolicy.js'
import {
  secureCrawlFetch,
  normalizeCrawlURL,
} from './secureFetch.js'

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms))

const MAX_CRAWL_TIME = 8 * 60 * 1000

export async function executeWebsiteCrawl(crawlId) {
  const crawl = await WebsiteCrawl.findOneAndUpdate(
    {
      _id: crawlId,
      status: 'pending',
      active: true,
    },

    {
      $set: {
        status: 'running',
        startedAt: new Date(),
      },
    },

    {
      new: true,
    }
  )

  if (!crawl) return

  const deadline = Date.now() + MAX_CRAWL_TIME

  const scope = {
    crawlId: crawl._id,
    workspaceId: crawl.workspaceId,
    businessId: crawl.businessId,
  }

  try {
    const website = crawl.website

    const maxPages = crawl.limits.maxPages
    const maxAttempts =
  crawl.limits.maxAttempts ||
  Math.min(2500, maxPages * 5)

    const maxDepth = crawl.limits.maxDepth

    const robots = await analyzeRobots(
      website,
      deadline
    )

    crawl.robots = robots.report

    await crawl.save()

    if (robots.report.status === 'unavailable') {
      throw new Error(
        'Crawl stopped because robots policy could not be verified.'
      )
    }

    if (!robots.allowed(website)) {
      throw new Error(
        'The website homepage is blocked by robots.txt.'
      )
    }
const delay = Math.max(
  1000,
  Number(robots.report.crawlDelay || 0) * 1000
)
    const sitemap = await analyzeSitemap(
  website,
  robots.report.sitemaps,
  {
    allowed: robots.allowed,

    deadline: Math.min(
      deadline,
      Date.now() + 60000
    ),

    maxUrls: maxPages,

    crawlDelayMs: delay,
  }
)
    crawl.sitemap = sitemap

    await crawl.save()

    const queue = []

    const discovered = new Set()

    const visited = new Set()

    const results = []

    const excluded = new Set()

const enqueue = (value, depth) => {
  const policy = classifyCrawlURL(
    value,
    website
  )

  if (!policy.allowed) {
    if (excluded.size < maxPages * 10) {
      excluded.add(String(value).slice(0, 2048))
    }

    return
  }

  const url = policy.url

  if (
    discovered.has(url) ||
    depth > maxDepth ||
    discovered.size >= maxPages * 5
  ) {
    return
  }

  discovered.add(url)

  queue.push({
    url,
    depth,
  })
}

    enqueue(website, 0)

    for (const url of sitemap.urls) {
      enqueue(url, 1)
    }

   

    let processed = 0

    let successful = 0
    const measuredURLs = new Set()

   while (
  queue.length &&
  successful < maxPages &&
  processed < maxAttempts &&
  Date.now() < deadline
) {
     const eligibleIndex = queue.findIndex(
  item => robots.allowed(item.url)
)

const current = eligibleIndex >= 0
  ? queue.splice(eligibleIndex, 1)[0]
  : queue.shift()

      if (visited.has(current.url)) continue

      visited.add(current.url)

      let result

      if (!robots.allowed(current.url)) {
      const policyDecision =
  robots.decision(current.url)

if (!policyDecision.allowed) {
  result = {
    status: 'blocked',

    blockReason: policyDecision.reason,

    errorMessage:
      policyDecision.reason ===
      'robots_unavailable'
        ? 'Robots policy unavailable for this origin.'
        : 'URL disallowed by robots.txt.',
  }
}
      } else {
        if (Date.now() + delay >= deadline) {
          queue.unshift(current)
          break
        }

        await sleep(delay)

        try {
const response = await secureCrawlFetch(
  current.url,
  website,
  {
    allow: url =>
      robots.allowed(url) &&
      classifyCrawlURL(url, website).allowed,

    deadline,
  }
)

          if (response.statusCode !== 200) {
            result = {
              status: 'failed',

              statusCode: response.statusCode,

              finalUrl: response.url,

              errorMessage:
                `HTTP ${response.statusCode}`,
            }
          } else if (
            response.unsupported ||
            !/^(text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(
              response.contentType.trim()
            )
          ) {
            result = {
              status: 'skipped',

              statusCode: response.statusCode,

              errorMessage: 'Not an HTML page.',
            }
          } else {
result = analyzeCrawledPage(
  response,
  website
)

if (result.status === 'success') {
  measuredURLs.add(
    result.finalUrl || current.url
  )

  successful = measuredURLs.size
}

for (
  const url of result.excludedLinks || []
) {
  if (excluded.size < maxAttempts * 10) {
    excluded.add(url)
  }
}

for (const link of result.internalLinks || []) {
  enqueue(
    link,
    current.depth + 1
  )
}
          }
        } catch (error) {
          result = {
            status: 'failed',

            errorMessage: String(
              error.message || 'Page fetch failed'
            ).slice(0, 300),
          }
        }
      }

      const record = {
        ...scope,

        url: current.url,

        depth: current.depth,

        ...result,
      }

      await CrawledPage.updateOne(
        {
          ...scope,
          url: current.url,
        },

        {
          $set: record,
        },

        {
          upsert: true,
        }
      )

      results.push(record)

      processed++

      await WebsiteCrawl.updateOne(
        {
          _id: crawl._id,
          workspaceId: crawl.workspaceId,
        },

        {
          $set: {
            'progress.discovered': discovered.size,

            'progress.processed': processed,

            'progress.successful': successful,
          },
        }
      )
    }

    const summary = summarizeCrawl(results)
    summary.crawlerVersion = '3.2'

summary.mode = crawl.mode || 'public'

summary.maxAttempts = maxAttempts

summary.robotsUnavailable = results.filter(
  item =>
    item.blockReason ===
    'robots_unavailable'
).length

summary.robotsDisallowed = results.filter(
  item =>
    item.blockReason ===
    'robots_disallowed'
).length

summary.coverageWarning =
  processed > 0 &&
  successful / processed < 0.5
    ? 'Low measurement coverage. Website health may not represent the entire website.'
    : ''

summary.excludedUrls = excluded.size

summary.discoveredPages = discovered.size

summary.crawlCoverage = discovered.size
  ? Math.round(
      processed / discovered.size * 100
    )
  : null

summary.measurementCoverage = processed
  ? Math.round(
      successful / processed * 100
    )
  : null

    summary.remainingQueuedPages = queue.length

summary.limitReached =
  successful >= maxPages ||
  processed >= maxAttempts
  const status = !successful
  ? 'failed'
  : (
      queue.length ||
      summary.failedPages ||
      summary.blockedPages ||
      summary.skippedPages ||
      sitemap.limited ||
      sitemap.status === 'unavailable'
    )
    ? 'partial'
    : 'completed'

    await WebsiteCrawl.updateOne(
      {
        _id: crawl._id,
        workspaceId: crawl.workspaceId,
      },

      {
        $set: {
          status,

          active: false,

          summary,

          completedAt: new Date(),

          errorMessage: successful
            ? ''
            : 'No HTML pages could be measured.',
        },
      }
    )
  } catch (error) {
    await WebsiteCrawl.updateOne(
      {
        _id: crawl._id,
        workspaceId: crawl.workspaceId,
      },

      {
        $set: {
          status: 'failed',

          active: false,

          errorMessage: String(
            error.message || 'Crawl failed'
          ).slice(0, 500),

          completedAt: new Date(),
        },
      }
    )

    console.error(
      '[WebsiteCrawler]',
      crawlId,
      error.message
    )
  }
}