const GROUPS = {
  technical: [
    'https', 'canonical', 'viewport',
    'language', 'index', 'robots', 'sitemap',
  ],
  onPage: [
    'title', 'description', 'h1',
    'image_alt', 'internal', 'headings',
  ],
  geoReadiness: [
    'schema', 'entity_name',
    'service_coverage', 'location_coverage',
  ],
  social: ['og_title', 'og_image'],
}

const HIGH_PRIORITY = [
  'index', 'https', 'title',
  'robots', 'canonical',
]

const LOW_PRIORITY = [
  'og_title', 'og_image', 'language',
]

export function calculateSEOScore(checks = []) {
  const measured = checks.filter(c =>
    ['passed', 'needs_attention'].includes(c.status)
  )

  const score = items => items.length
    ? Math.round(
        items.filter(c => c.status === 'passed').length
        / items.length * 100
      )
    : null

  const categories = Object.fromEntries(
    Object.entries(GROUPS).map(([name, keys]) => [
      name,
      score(measured.filter(c => keys.includes(c.key))),
    ])
  )

  return {
    overall: score(measured),
    categories,
    totalChecks: checks.length,
    measuredChecks: measured.length,
    passed: measured.filter(c => c.status === 'passed').length,
    needsAttention: measured.filter(
      c => c.status === 'needs_attention'
    ).length,
    methodology: 'Grovaya heuristic checklist score, not a search ranking or AI visibility measurement.',
  }
}

export function buildSEOActionPlan(checks = []) {
  const weights = { high: 3, medium: 2, low: 1 }

  return checks
    .filter(c => c.status === 'needs_attention')
    .map(c => ({
      key: c.key,
      title: c.title,
      priority: HIGH_PRIORITY.includes(c.key)
        ? 'high'
        : LOW_PRIORITY.includes(c.key)
          ? 'low'
          : 'medium',
      observation: c.observation,
      recommendation: c.action,
    }))
    .sort((a, b) =>
      weights[b.priority] - weights[a.priority]
    )
}