import {
  normalizeCrawlURL,
  sameWebsite,
} from './secureFetch.js'

const excludedPaths =
  /(?:^|\/)(?:api|cdn-cgi|auth|login|logout|signin|signup|register|cart|checkout|account|admin|wp-admin|wp-json|oauth|callback|password-reset)(?:\/|$)/i

const excludedExtensions =
  /\.(?:jpg|jpeg|png|gif|webp|svg|ico|pdf|zip|gz|mp4|mp3|css|js|woff2?|ttf|xml|json|txt)$/i

const trackingParams =
  /^(utm_.*|gclid|fbclid|msclkid|dclid|_ga)$/i

const sensitiveParams =
  /^(token|access_token|session|sessionid|password|code|signature|auth)$/i

export function classifyCrawlURL(value, base) {
  const normalized = normalizeCrawlURL(value, base)

  if (!normalized) {
    return { allowed: false, reason: 'invalid_url' }
  }

  if (!sameWebsite(normalized, base)) {
    return { allowed: false, reason: 'external_url' }
  }

  const url = new URL(normalized)

  let pathname

  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    return { allowed: false, reason: 'invalid_path' }
  }

  if (excludedPaths.test(pathname)) {
    return { allowed: false, reason: 'utility_endpoint' }
  }

  if (excludedExtensions.test(pathname)) {
    return { allowed: false, reason: 'non_html_resource' }
  }

  for (const key of [...url.searchParams.keys()]) {
    if (sensitiveParams.test(key)) {
      return { allowed: false, reason: 'sensitive_parameter' }
    }

    if (trackingParams.test(key)) {
      url.searchParams.delete(key)
    }
  }

  url.searchParams.sort()

  return {
    allowed: true,
    url: url.href,
    reason: 'content_candidate',
  }
}