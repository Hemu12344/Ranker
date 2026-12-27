import dns from 'node:dns/promises'
import { Agent, fetch } from 'undici'

import {
  isPublicIPv4,
  parseAuditURL,
} from '../websiteAudit.js'

const MAX_BYTES = 2 * 1024 * 1024
const MAX_REDIRECTS = 3
const REQUEST_TIMEOUT = 12000

export function normalizeCrawlURL(value, base) {
  try {
    const url = new URL(value, base)

    if (!['http:', 'https:'].includes(url.protocol)) {
      return null
    }

    url.hash = ''

    if (url.href.length > 2048) {
      return null
    }

    return parseAuditURL(url.href).href
  } catch {
    return null
  }
}

export function sameWebsite(a, b) {
  try {
    const first = new URL(a)
    const second = new URL(b)

    const host = value =>
      value.hostname.toLowerCase().replace(/^www\./, '')

    return (
      host(first) === host(second) &&
      !first.port &&
      !second.port &&
      !(
        second.protocol === 'https:' &&
        first.protocol !== 'https:'
      )
    )
  } catch {
    return false
  }
}

async function resolvePublicIP(hostname) {
  let timer

  try {
    const records = await Promise.race([
      dns.lookup(hostname, {
        family: 4,
        all: true,
      }),

      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('DNS timeout')),
          4000
        )
      }),
    ])

    if (
      !records.length ||
      records.some(record => !isPublicIPv4(record.address))
    ) {
      throw new Error('Private or unsupported IP blocked')
    }

    return records[0].address
  } finally {
    clearTimeout(timer)
  }
}

export async function secureCrawlFetch(
  input,
  root,
  {
    allow = () => true,
    deadline = Date.now() + 45000,
  } = {}
) {
  let url = parseAuditURL(input)

  const started = Date.now()

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (Date.now() >= deadline) {
      throw new Error('Crawl deadline reached')
    }

    if (!sameWebsite(url.href, root)) {
      throw new Error('External website blocked')
    }

    if (!allow(url.href)) {
      throw new Error('URL blocked by crawl policy')
    }

    const ip = await resolvePublicIP(url.hostname)

    const remaining = deadline - Date.now()

    if (remaining <= 0) {
      throw new Error('Crawl deadline reached')
    }

    const dispatcher = new Agent({
      connect: {
        family: 4,
        autoSelectFamily: false,

        timeout: Math.min(8000, remaining),

        lookup: (_host, options, callback) => {
          if (options.all) {
            callback(null, [
              {
                address: ip,
                family: 4,
              },
            ])
          } else {
            callback(null, ip, 4)
          }
        },
      },
    })

    try {
      const response = await fetch(url, {
        dispatcher,

        redirect: 'manual',

        signal: AbortSignal.timeout(
          Math.min(REQUEST_TIMEOUT, remaining)
        ),

        headers: {
          'User-Agent': 'RankAI-Crawler/3.0',

          Accept:
            'text/html,application/xhtml+xml,application/xml,text/xml,text/plain',

          'Accept-Encoding': 'gzip, deflate, br',
        },
      })

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.has('location')
      ) {
        if (hop === MAX_REDIRECTS) {
          throw new Error('Redirect limit exceeded')
        }

        const next = parseAuditURL(
          new URL(
            response.headers.get('location'),
            url
          ).href
        )

        if (
          url.protocol === 'https:' &&
          next.protocol !== 'https:'
        ) {
          throw new Error('Insecure redirect blocked')
        }

        url = next

        continue
      }

      const contentType =
        response.headers.get('content-type') || ''

      const headers = Object.fromEntries(response.headers)

      if (response.status !== 200) {
        return {
          url: url.href,
          statusCode: response.status,
          contentType,
          headers,
          body: '',
          responseTime: Date.now() - started,
        }
      }

      if (
        !/^(text\/(html|plain|xml)|application\/(xhtml\+xml|xml))(?:\s*;|$)/i.test(
          contentType.trim()
        )
      ) {
        return {
          url: url.href,
          statusCode: response.status,
          contentType,
          headers,
          body: '',
          unsupported: true,
          responseTime: Date.now() - started,
        }
      }

      const length = Number(
        response.headers.get('content-length') || 0
      )

      if (length > MAX_BYTES) {
        throw new Error('Response exceeds size limit')
      }

      let bytes = 0

      const chunks = []

      if (response.body) {
        for await (const chunk of response.body) {
          bytes += chunk.byteLength

          if (bytes > MAX_BYTES) {
            throw new Error('Decoded response exceeds size limit')
          }

          chunks.push(Buffer.from(chunk))
        }
      }

      return {
        url: url.href,

        statusCode: response.status,

        contentType,

        headers,

        body: Buffer.concat(chunks).toString('utf8'),

        responseTime: Date.now() - started,
      }
    } finally {
      await dispatcher.destroy().catch(() => {})
    }
  }

  throw new Error('Redirect limit exceeded')
}