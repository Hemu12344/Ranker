import {
  XMLParser,
  XMLValidator,
} from 'fast-xml-parser'

import {
  secureCrawlFetch,
  normalizeCrawlURL,
  sameWebsite,
} from './secureFetch.js'

import {
  classifyCrawlURL,
} from './urlPolicy.js'

const asArray = value =>
  Array.isArray(value)
    ? value
    : value
      ? [value]
      : []

const parser = new XMLParser({
  ignoreAttributes: true,
  processEntities: false,
  parseTagValue: false,
  removeNSPrefix: true,
  trimValues: true,
})

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms))

export async function analyzeSitemap(
  website,
  discovered = [],
  {
    allowed = () => false,
    deadline = Date.now() + 60000,
    maxUrls = 500,
    crawlDelayMs = 1000,
  } = {}
) {
  const origin = new URL(website).origin

  const queue = [
    ...discovered,

    new URL('/sitemap.xml', origin).href,

    new URL('/sitemap_index.xml', origin).href,
  ]

  const visited = new Set()

  const urls = new Set()

  const files = []

  const diagnostics = {
    totalEntries: 0,
    acceptedEntries: 0,
    duplicateEntries: 0,
    externalEntries: 0,
    blockedEntries: 0,
    excludedEntries: 0,
    invalidEntries: 0,
    unsupportedFiles: 0,
  }

  while (
    queue.length &&
    visited.size < 8 &&
    urls.size < maxUrls &&
    Date.now() < deadline
  ) {
    const candidate = normalizeCrawlURL(
      queue.shift(),
      website
    )

    if (
      !candidate ||
      visited.has(candidate) ||
      !sameWebsite(candidate, website)
    ) {
      continue
    }

    visited.add(candidate)

    if (!allowed(candidate)) {
      files.push({
        url: candidate,
        status: 'blocked',
      })

      continue
    }

    if (/\.gz$/i.test(new URL(candidate).pathname)) {
      diagnostics.unsupportedFiles++

      files.push({
        url: candidate,
        status: 'unsupported',
        reason: 'Compressed sitemap not supported.',
      })

      continue
    }

    if (Date.now() + crawlDelayMs >= deadline) {
      break
    }

    await sleep(crawlDelayMs)

    try {
      const response = await secureCrawlFetch(
        candidate,
        website,
        {
          deadline,
          allow: allowed,
        }
      )

      if (
        response.statusCode !== 200 ||
        response.unsupported
      ) {
        files.push({
          url: candidate,
          status: 'unavailable',
          statusCode: response.statusCode,
        })

        continue
      }

      if (
        /<!DOCTYPE|<!ENTITY/i.test(response.body) ||
        XMLValidator.validate(response.body) !== true
      ) {
        files.push({
          url: candidate,
          status: 'invalid',
          reason: 'Invalid or unsupported XML.',
        })

        continue
      }

      const data = parser.parse(response.body)

      if (data.sitemapindex) {
        const children = asArray(
          data.sitemapindex.sitemap
        )

        for (const child of children.slice(0, 30)) {
          const link = normalizeCrawlURL(
            child?.loc,
            website
          )

          if (
            link &&
            sameWebsite(link, website)
          ) {
            queue.push(link)
          }
        }

        files.push({
          url: candidate,
          status: 'valid',
          type: 'index',
          entries: children.length,
        })

        continue
      }

      if (!data.urlset) {
        files.push({
          url: candidate,
          status: 'invalid',
          reason: 'Unsupported sitemap structure.',
        })

        continue
      }

      const entries = asArray(
        data.urlset.url
      )

      let accepted = 0

      for (const entry of entries) {
        diagnostics.totalEntries++

        if (typeof entry?.loc !== 'string') {
          diagnostics.invalidEntries++
          continue
        }

        const normalized = normalizeCrawlURL(
          entry.loc,
          website
        )

        if (!normalized) {
          diagnostics.invalidEntries++
          continue
        }

        if (!sameWebsite(normalized, website)) {
          diagnostics.externalEntries++
          continue
        }

        const policy = classifyCrawlURL(
          normalized,
          website
        )

        if (!policy.allowed) {
          diagnostics.excludedEntries++
          continue
        }

        if (!allowed(policy.url)) {
          diagnostics.blockedEntries++
          continue
        }

        if (urls.has(policy.url)) {
          diagnostics.duplicateEntries++
          continue
        }

        urls.add(policy.url)

        accepted++

        diagnostics.acceptedEntries++

        if (urls.size >= maxUrls) break
      }

      files.push({
        url: candidate,
        status: 'valid',
        type: 'urlset',
        entries: entries.length,
        accepted,
      })
    } catch {
      files.push({
        url: candidate,
        status: 'unavailable',
      })
    }
  }

  const valid = files.some(
    file => file.status === 'valid'
  )

  return {
    status: valid
      ? urls.size
        ? 'found'
        : 'empty'
      : 'unavailable',

    discoveredUrls: urls.size,

    files,

    diagnostics,

    urls: [...urls],

    limited:
      queue.length > 0 ||
      urls.size >= maxUrls ||
      Date.now() >= deadline,
  }
}