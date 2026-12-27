export async function analyzePageSpeed(url) {
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY

  if (!apiKey) {
    return {
      status: 'not_configured',
      message: 'PageSpeed API key is not configured.',
    }
  }

  try {
    const endpoint = new URL(
      'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'
    )

    endpoint.searchParams.set('url', url)
    endpoint.searchParams.set('strategy', 'mobile')
    endpoint.searchParams.set('category', 'performance')
    endpoint.searchParams.set('key', apiKey)

    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(25000),
      redirect: 'error',
    })

    if (!response.ok) {
      return {
        status: 'unavailable',
        message: `PageSpeed returned HTTP ${response.status}.`,
      }
    }

    const data = await response.json()
    const lighthouse = data.lighthouseResult
    const audits = lighthouse?.audits || {}
    const field = data.loadingExperience?.metrics || {}
    const score = lighthouse?.categories?.performance?.score

    return {
      status: lighthouse ? 'completed' : 'unavailable',
      strategy: 'mobile',
      performanceScore: Number.isFinite(score)
        ? Math.round(score * 100)
        : null,
      labMetrics: {
        lcp: audits['largest-contentful-paint']?.numericValue ?? null,
        cls: audits['cumulative-layout-shift']?.numericValue ?? null,
        fcp: audits['first-contentful-paint']?.numericValue ?? null,
        tbt: audits['total-blocking-time']?.numericValue ?? null,
        speedIndex: audits['speed-index']?.numericValue ?? null,
      },
      fieldMetrics: {
        lcp: field.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null,
        inp: field.INTERACTION_TO_NEXT_PAINT?.percentile ?? null,
        cls: field.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile != null
          ? field.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100
          : null,
      },
      measuredAt: new Date(),
    }
  } catch {
    return {
      status: 'unavailable',
      message: 'PageSpeed measurement failed or timed out.',
    }
  }
}