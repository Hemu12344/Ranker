function findDuplicates(pages, field) {
  const groups = new Map()

  for (const page of pages) {
    const value = String(page[field] || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()

    if (!value) continue

    if (!groups.has(value)) {
      groups.set(value, new Set())
    }

    groups.get(value).add(
      page.finalUrl || page.url
    )
  }

  return [...groups.entries()]
    .filter(([, urls]) => urls.size > 1)
    .map(([value, urls]) => ({
      value,
      count: urls.size,
      urls: [...urls],
    }))
}

export function summarizeCrawl(pages) {
  const successful = pages.filter(
    page => page.status === 'success'
  )

  const uniquePages = [
    ...new Map(
      successful.map(page => [
        page.finalUrl || page.url,
        page,
      ])
    ).values(),
  ]

  const failed = pages.filter(
    page => page.status === 'failed'
  )

  const blocked = pages.filter(
    page => page.status === 'blocked'
  )

  const skipped = pages.filter(
    page => page.status === 'skipped'
  )

  const broken = pages.filter(
    page => [404, 410].includes(page.statusCode)
  )

  const brokenLinks = broken.map(page => ({
    url: page.url,

    statusCode: page.statusCode,

    linkedFrom: uniquePages
      .filter(source =>
        source.internalLinks?.includes(page.url)
      )
      .map(source => source.url),
  }))

  const duplicateTitles = findDuplicates(
    uniquePages,
    'title'
  )

  const duplicateDescriptions = findDuplicates(
    uniquePages,
    'description'
  )

  const measured = uniquePages.filter(
    page => Number.isFinite(page.seoScore)
  )

  const healthScore = measured.length
    ? Math.round(
        measured.reduce(
          (sum, page) => sum + page.seoScore,
          0
        ) / measured.length
      )
    : null

  return {
    healthScore,

    processedPages: pages.length,

    successfulPages: uniquePages.length,

    failedPages: failed.length,

    blockedPages: blocked.length,

    skippedPages: skipped.length,

    indexablePages: uniquePages.filter(
      page => page.indexable === true
    ).length,

    nonIndexablePages: uniquePages.filter(
      page => page.indexable === false
    ).length,

    criticalIssues: uniquePages.reduce(
      (sum, page) =>
        sum +
        (page.issues || []).filter(
          issue => issue.severity === 'high'
        ).length,
      0
    ),

    brokenLinks,

    duplicateTitles,

    duplicateDescriptions,

    methodology:
      'Average SEO checklist score of successfully measured unique pages. Unmeasured pages are excluded. This is not a Google ranking score.',
  }
}