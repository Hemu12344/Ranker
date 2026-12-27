
import dns from 'node:dns/promises'
import { Agent, fetch } from 'undici'
import { isIP } from 'node:net'

import {
  calculateSEOScore,
  buildSEOActionPlan,
} from './seoScoring.js'

import { analyzeSEOContent } from './seoContent.js'
import { analyzePageSpeed } from './pageSpeed.js'

// ==================================================
// CONFIGURATION
// ==================================================

const MAX_REDIRECTS = 3
const MAX_BYTES = 1024 * 1024
const DNS_TIMEOUT = 5000
const REQUEST_TIMEOUT = 22000
const FETCH_BUDGET = 50000

const err = message =>
  Object.assign(new Error(message), {
    status: 422,
  })

// ==================================================
// PUBLIC IP VALIDATION - SSRF PROTECTION
// ==================================================

export function isPublicIPv4(ip) {
  if (isIP(ip) !== 4) return false

  const [a, b, c] = ip.split('.').map(Number)

  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (
      a === 192 &&
      (
        b === 168 ||
        b === 0 ||
        (b === 88 && c === 99)
      )
    ) ||
    (
      a === 198 &&
      (
        b === 18 ||
        b === 19 ||
        (b === 51 && c === 100)
      )
    ) ||
    (a === 203 && b === 0 && c === 113)
  )
}

// ==================================================
// WEBSITE URL VALIDATION
// ==================================================

export function parseAuditURL(value) {
  let url

  try {
    url = new URL(value)
  } catch {
    throw err(
      'Set a valid http or https website URL in the business profile.'
    )
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    isIP(url.hostname) ||
    !url.hostname.includes('.') ||
    url.hostname.endsWith('.') ||
    /(^|\.)(localhost|local|internal|lan|test|invalid|example|onion)$/i.test(
      url.hostname
    )
  ) {
    throw err(
      'Only public HTTP(S) website hostnames on standard ports are supported.'
    )
  }

  url.hash = ''

  return url
}

// ==================================================
// SYSTEM DNS RESOLUTION
// ==================================================

async function resolvePublicAddresses(
  hostname,
  timeout = DNS_TIMEOUT
) {
  let timer

  try {
    const addresses = await Promise.race([
      dns.lookup(hostname, {
        family: 4,
        all: true,
      }).then(records =>
        records.map(record => record.address)
      ),

      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(
            err('Website DNS resolution timed out.')
          )
        }, timeout)
      }),
    ])

    if (
      !addresses.length ||
      addresses.some(ip => !isPublicIPv4(ip))
    ) {
      throw err(
        'Website resolves to an unsupported or private network address.'
      )
    }

    return [...new Set(addresses)]
  } catch (error) {
    console.warn('[WebsiteAudit] DNS failure:', {
      hostname,
      code: error.code,
      message: error.message,
    })

    if (error.status === 422) {
      throw error
    }

    throw err('Website DNS lookup failed.')
  } finally {
    clearTimeout(timer)
  }
}

// ==================================================
// SECURE UNDICI HTTP REQUEST
// ==================================================

async function requestPage(url, ip, timeout) {
  const dispatcher = new Agent({
    connect: {
      timeout: Math.min(timeout, 10000),

      family: 4,

      autoSelectFamily: false,

      // Pin the validated public IP.
      // Do not perform a second DNS lookup.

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

      signal: AbortSignal.timeout(timeout),

      headers: {
        'User-Agent': 'RankAI-WebsiteAudit/2.1',

        Accept:
          'text/html,application/xhtml+xml',

        'Accept-Encoding':
          'gzip, deflate, br',
      },
    })

    // Handle redirects manually

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.has('location')
    ) {
      return {
        redirect: response.headers.get('location'),
      }
    }

    // Accept successful responses only

    if (response.status !== 200) {
      throw err(
        `Website returned HTTP ${response.status}.`
      )
    }

    // Validate content type

    const type =
      response.headers.get('content-type') || ''

    if (
      !/^(text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(
        type.trim()
      )
    ) {
      throw err(
        'Website did not return HTML content.'
      )
    }

    // Validate declared content size

    const contentLength = Number(
      response.headers.get('content-length') || 0
    )

    if (contentLength > MAX_BYTES) {
      throw err(
        'Website exceeds the audit size limit.'
      )
    }

    const chunks = []

    let bytes = 0

    // Undici automatically decodes compressed HTML.
    // Enforce the limit on decoded bytes as well.

    for await (const chunk of response.body) {
      bytes += chunk.byteLength

      if (bytes > MAX_BYTES) {
        throw err(
          'Website exceeds the audit size limit.'
        )
      }

      chunks.push(Buffer.from(chunk))
    }

    return {
      url: url.href,

      status: response.status,

      headers: Object.fromEntries(
        response.headers
      ),

      bytes,

      html: Buffer.concat(chunks).toString('utf8'),
    }
  } catch (error) {
    if (error.status === 422) {
      throw error
    }

    console.warn(
      '[WebsiteAudit] Transport failure:',
      {
        hostname: url.hostname,

        ip,

        code:
          error.cause?.code ||
          error.code ||
          error.name,

        message: error.message,
      }
    )

    throw Object.assign(
      err(
        'Website connection failed or timed out.'
      ),
      {
        retryable: true,
      }
    )
  } finally {
    await dispatcher.destroy().catch(() => {})
  }
}

// ==================================================
// SECURE WEBSITE FETCHING WITH IP FALLBACK
// ==================================================

async function fetchPage(start) {
  let url = parseAuditURL(start)

  const original = url

  const deadline = Date.now() + FETCH_BUDGET

  const normalizeHost = host =>
    host.toLowerCase().replace(/^www\./, '')

  for (
    let hop = 0;
    hop <= MAX_REDIRECTS;
    hop++
  ) {
    const dnsRemaining = deadline - Date.now()

    if (dnsRemaining <= 0) {
      throw Object.assign(
        err('Website fetch deadline exceeded.'),
        {
          retryable: true,
        }
      )
    }

    const addresses =
      await resolvePublicAddresses(
        url.hostname,
        Math.min(DNS_TIMEOUT, dnsRemaining)
      )

    let result

    let lastError

    // Try up to two validated public IP addresses.

    for (const ip of addresses.slice(0, 2)) {
      const remaining = deadline - Date.now()

      if (remaining <= 0) {
        break
      }

      try {
        result = await requestPage(
          url,
          ip,
          Math.min(
            REQUEST_TIMEOUT,
            remaining
          )
        )

        break
      } catch (error) {
        if (!error.retryable) {
          throw error
        }

        lastError = error

        console.warn(
          '[WebsiteAudit] IP attempt failed:',
          {
            hostname: url.hostname,
            ip,
            message: error.message,
          }
        )
      }
    }

    if (!result) {
      throw (
        lastError ||
        Object.assign(
          err('Website fetch deadline exceeded.'),
          {
            retryable: true,
          }
        )
      )
    }

    // Successful HTML response

    if (!result.redirect) {
      return result
    }

    // Validate redirect count

    if (hop === MAX_REDIRECTS) {
      throw err(
        'Website exceeded the redirect limit.'
      )
    }

    let next

    try {
      next = parseAuditURL(
        new URL(result.redirect, url).href
      )
    } catch (error) {
      if (error.status === 422) {
        throw error
      }

      throw err(
        'Website returned an invalid redirect.'
      )
    }

    // Block cross-domain redirects

    if (
      normalizeHost(next.hostname) !==
      normalizeHost(original.hostname)
    ) {
      throw err(
        'Cross-domain redirects are not supported.'
      )
    }

    // Block HTTPS downgrade

    if (
      url.protocol === 'https:' &&
      next.protocol !== 'https:'
    ) {
      throw err(
        'Insecure website redirect blocked.'
      )
    }

    url = next
  }

  throw err(
    'Website exceeded the redirect limit.'
  )
}

// ==================================================
// HTML HELPERS
// ==================================================

const text = s =>
  String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300)

function attr(tag, key) {
  const match = new RegExp(
    '(?:^|\\s)' +
    key +
    '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))',
    'i'
  ).exec(tag)

  return (
    match?.[1] ??
    match?.[2] ??
    match?.[3] ??
    ''
  )
}

// ==================================================
// STATIC HTML SEO INSPECTION
// ==================================================

export function inspectHTML(
  html,
  headers = {},
  url = ''
) {
  // Website scripts are never executed.

  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(
      /<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
      ''
    )

  const meta = [
    ...markup.matchAll(/<meta\b[^>]*>/gi),
  ].map(x => x[0])

  const links = [
    ...markup.matchAll(/<link\b[^>]*>/gi),
  ].map(x => x[0])

  const value = name =>
    attr(
      meta.find(
        x =>
          attr(x, 'name').toLowerCase() === name
      ) || '',
      'content'
    )

  const title = text(
    markup.match(
      /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i
    )?.[1]
  )

  const description = text(
    value('description')
  )

  const canonical = attr(
    links.find(x =>
      attr(x, 'rel')
        .toLowerCase()
        .split(/\s+/)
        .includes('canonical')
    ) || '',
    'href'
  ).slice(0, 500)

  const h1 = [
    ...markup.matchAll(
      /<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi
    ),
  ]
    .map(m => text(m[1]))
    .slice(0, 20)

  const language = attr(
    markup.match(/<html\b[^>]*>/i)?.[0] || '',
    'lang'
  )

  const robots = [
    ...meta
      .filter(tag =>
        ['robots', 'googlebot'].includes(
          attr(tag, 'name').toLowerCase()
        )
      )
      .map(tag =>
        attr(tag, 'content')
      ),

    headers['x-robots-tag'],
  ]
    .filter(Boolean)
    .join(', ')

  const images = [
    ...markup.matchAll(/<img\b[^>]*>/gi),
  ].map(x => x[0])

  const missing = images.filter(
    tag => !/\salt\s*=/i.test(tag)
  ).length

  const social = key =>
    meta.some(
      tag =>
        attr(tag, 'property').toLowerCase() === key &&
        attr(tag, 'content').trim()
    )

  const titles =
    markup.match(/<title\b[^>]*>/gi) || []

  const heads = meta.filter(
    tag =>
      attr(tag, 'name').toLowerCase() ===
      'description'
  )

  const canonicals = links.filter(tag =>
    attr(tag, 'rel')
      .toLowerCase()
      .split(/\s+/)
      .includes('canonical')
  )

  let validCanonical = false

  try {
    validCanonical =
      !!canonical.trim() &&
      ['http:', 'https:'].includes(
        new URL(
          canonical,
          url || undefined
        ).protocol
      )
  } catch {
    // Invalid canonical URL
  }

  // Internal navigation analysis

  const internal = [
    ...markup.matchAll(/<a\b[^>]*>/gi),
  ].some(([tag]) => {
    const href = attr(tag, 'href').trim()

    try {
      const dest = new URL(href, url)

      const base = new URL(url)

      return (
        dest.origin === base.origin &&
        dest.pathname !== base.pathname
      )
    } catch {
      return false
    }
  })

  // Structured data analysis

  const jsonLd = [
    ...html.matchAll(
      /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
    ),
  ].filter(
    x =>
      attr(x[1], 'type').toLowerCase() ===
      'application/ld+json'
  )

  let validJsonLd = 0

  for (const block of jsonLd) {
    try {
      JSON.parse(block[2])

      validJsonLd++
    } catch {
      // Invalid JSON-LD
    }
  }

  const check = (
    key,
    title,
    passed,
    observation,
    action
  ) => ({
    key,

    title,

    status: passed
      ? 'passed'
      : 'needs_attention',

    observation,

    action,
  })

  return [
    // HTTPS

    check(
      'https',
      'HTTPS',
      url.startsWith('https:'),
      url.startsWith('https:')
        ? 'Final URL uses HTTPS'
        : 'Final URL uses HTTP',
      'Serve the website securely over HTTPS.'
    ),

    // Page title

    check(
      'title',
      'Page title',
      !!title && titles.length === 1,
      titles.length > 1
        ? titles.length + ' title tags'
        : title || 'No title detected',
      'Add a descriptive page title.'
    ),

    // Meta description

    check(
      'description',
      'Meta description',
      !!description && heads.length === 1,
      heads.length > 1
        ? heads.length + ' description tags'
        : description || 'No description detected',
      'Write a factual, relevant description.'
    ),

    // Main heading

    check(
      'h1',
      'Main heading',
      h1.length === 1 && !!h1[0],
      h1.length
        ? h1.join(' | ')
        : 'No H1 detected',
      'Use a clear main heading. Review multiple headings for clarity.'
    ),

    // Canonical URL

    check(
      'canonical',
      'Canonical hint',
      validCanonical &&
        canonicals.length === 1,
      canonicals.length > 1
        ? canonicals.length + ' canonical hints'
        : canonical || 'No canonical hint detected',
      'Review canonical URL if duplicate URLs exist.'
    ),

    // Mobile viewport

    check(
      'viewport',
      'Mobile viewport',
      !!value('viewport'),
      text(value('viewport')) ||
        'No viewport meta detected',
      'Check responsive viewport settings.'
    ),

    // Page language

    check(
      'language',
      'Page language',
      !!language,
      language || 'No lang attribute detected',
      'Declare the primary document language.'
    ),

    // Indexability

    check(
      'index',
      'Noindex directive',
      !/\b(noindex|none)\b/i.test(robots),
      text(robots) ||
        'No explicit noindex found',
      'If this page should be discoverable, review indexing directives.'
    ),

    // Image alternative text

    ...(images.length
      ? [
          check(
            'image_alt',
            'Image alternatives',
            missing === 0,
            missing +
              ' of ' +
              images.length +
              ' images without an alt attribute',
            'Describe informative images. Use an empty alt attribute for decorative images.'
          ),
        ]
      : []),

    // Internal navigation

    check(
      'internal',
      'Internal navigation',
      internal,
      internal
        ? 'Link to another path found'
        : 'No other same-origin page linked in static HTML',
      'Link to a relevant service or contact page if one exists.'
    ),

    // Open Graph title

    check(
      'og_title',
      'Social share title',
      social('og:title'),
      social('og:title')
        ? 'og:title present'
        : 'No og:title found',
      'Set a clear Open Graph title for shared links.'
    ),

    // Open Graph image

    check(
      'og_image',
      'Social share image',
      social('og:image'),
      social('og:image')
        ? 'og:image present'
        : 'No og:image found',
      'Choose a public image you have permission to share.'
    ),

    // JSON-LD structured data

    check(
      'schema',
      'JSON-LD syntax',
      jsonLd.length > 0 &&
        validJsonLd === jsonLd.length,
      validJsonLd +
        ' parseable blocks / ' +
        jsonLd.length +
        ' detected',
      'Consider relevant structured data. Syntax alone does not establish rich-result eligibility.'
    ),
  ]
}

// ==================================================
// SAFE GOOGLE PAGESPEED ANALYSIS
// ==================================================

async function safePageSpeed(url) {
  try {
    return await analyzePageSpeed(url)
  } catch (error) {
    console.warn(
      '[WebsiteAudit] PageSpeed unavailable:',
      {
        code:
          error.code ||
          'PAGESPEED_ERROR',
      }
    )

    return {
      status: 'unavailable',

      message:
        'Google PageSpeed measurements are currently unavailable.',
    }
  }
}

// ==================================================
// ADVANCED SEO INTELLIGENCE ENGINE V2.1
// ==================================================

export async function auditWebsite(
  url,
  business = {}
) {
  const start = Date.now()

  const target = parseAuditURL(url)

  let page

  try {
    page = await fetchPage(target.href)
  } catch (error) {
    // Security and validation failures must not
    // trigger a fallback request.

    if (!error.retryable) {
      throw error
    }

    console.warn(
      '[WebsiteAudit] HTML unavailable. Attempting PageSpeed-only audit.'
    )

    // Revalidate the target before external analysis.

    await resolvePublicAddresses(
      target.hostname
    )

    const performance = await safePageSpeed(
      target.href
    )

    // If both services fail, reject the audit.

    if (performance.status !== 'completed') {
      throw error
    }

    // Return partial results without inventing
    // SEO scores or HTML measurements.

    return {
      auditVersion: 2,

      url: target.href,

      httpStatus: null,

      htmlBytes: null,

      elapsedMs: Date.now() - start,

      checks: [],

      scores: calculateSEOScore([]),

      content: {
        title: '',
        description: '',
        headings: [],
        keywordCoverage: [],
        serviceCoverage: [],
        wordCount: null,
      },

      performance,

      actionPlan: [],

      auditedAt: new Date(),

      limitations:
        'Partial audit: website HTML retrieval failed or timed out. SEO and GEO checks were not measured. Only Google PageSpeed measurements are available.',
    }
  }

  // Technical SEO checks

  const basicChecks = inspectHTML(
    page.html,
    page.headers,
    page.url
  )

  // Advanced content and keyword analysis

  const content = analyzeSEOContent(
    page.html,
    business
  )

  const checks = [
    ...basicChecks,
    ...content.checks,
  ]

  // SEO scores

  const scores = calculateSEOScore(checks)

  // Prioritized action plan

  const actionPlan = buildSEOActionPlan(checks)

  // Google PageSpeed analysis

  const performance = await safePageSpeed(
    page.url
  )

  // Complete audit response

  return {
    auditVersion: 2,

    url: page.url,

    httpStatus: page.status,

    htmlBytes: page.bytes,

    elapsedMs: Date.now() - start,

    checks,

    scores,

    content,

    performance,

    actionPlan,

    auditedAt: new Date(),

    limitations:
      'Single static HTML page. Keyword coverage is literal text matching, not search volume or ranking. GEO readiness is a heuristic, not measured AI visibility. PageSpeed lab and field metrics are separate; missing measurements are unavailable.',
  }
}
