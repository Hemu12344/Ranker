export const CRAWLER_LIMITS = {
  trial: {
    pages: 5,
    crawls: 1,
    depth: 1,
  },

  starter: {
    pages: 25,
    crawls: 5,
    depth: 2,
  },

  growth: {
    pages: 100,
    crawls: 20,
    depth: 3,
  },

  agency: {
    pages: 250,
    crawls: 50,
    depth: 4,
  },

  enterprise: {
    pages: 500,
    crawls: 100,
    depth: 5,
  },
}

export function getCrawlerLimits(plan) {
  return CRAWLER_LIMITS[plan] || CRAWLER_LIMITS.trial
}

export function getCrawlPeriod() {
  return new Date().toISOString().slice(0, 7)
}