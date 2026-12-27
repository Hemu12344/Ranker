const PUBLIC_PAGE_LIMITS = {
  trial: 5,
  starter: 10,
  growth: 25,
  agency: 50,
  enterprise: 100,
}

export function getCrawlAccess(
  plan,
  verified,
  existingLimits
) {
  const publicLimit =
    PUBLIC_PAGE_LIMITS[plan] || 5

  const pages = verified
    ? existingLimits.pages
    : Math.min(
        publicLimit,
        existingLimits.pages
      )

  return {
    ...existingLimits,

    pages,

    mode: verified
      ? 'verified'
      : 'public',

    verified: Boolean(verified),
  }
}

export function getProcessingLimit(maxPages) {
  return Math.min(
    2500,
    maxPages * 5
  )
}