import mongoose from 'mongoose'

const percent = (a, b) =>
  b ? Number(((a / b) * 100).toFixed(2)) : null

export function buildCoverage(scans) {
  const providers = {}
  const daily = new Map()

  const empty = () => ({
    recorded: 0,
    completed: 0,
    failed: 0,
    uncertain: 0,
    eligible: 0,
    mentions: 0,
    other: 0,
  })

  const total = empty()

  for (const scan of scans) {
    const date = new Date(scan.createdAt)
      .toISOString().slice(0, 10)

    if (!daily.has(date)) {
      daily.set(date, { date, ...empty() })
    }

    for (const result of scan.results || []) {
      if (result.provider === 'mock') continue

      const name = result.provider || 'unknown'

      if (!providers[name]) providers[name] = empty()

      const targets = [
        total,
        providers[name],
        daily.get(date),
      ]

      for (const item of targets) {
        item.recorded++

        if (result.status === 'failed') {
          item.failed++
          continue
        }

        if (result.status !== 'completed') {
          item.other++
          continue
        }

        item.completed++

        if (
          result.geoAnalysis?.mentionStatus === 'uncertain'
        ) {
          item.uncertain++
          continue
        }

        item.eligible++

        if (
          result.geoAnalysis?.mentionStatus === 'mentioned' ||
          result.mentioned === true
        ) {
          item.mentions++
        }
      }
    }
  }

  const format = item => ({
    ...item,
    completionRate: percent(
      item.completed,
      item.recorded
    ),
    mentionRate: percent(
      item.mentions,
      item.eligible
    ),
  })

  return {
    ...format(total),
    providers: Object.fromEntries(
      Object.entries(providers).map(
        ([name, value]) => [name, format(value)]
      )
    ),
    trend: [...daily.values()]
      .map(format)
      .sort((a, b) => a.date.localeCompare(b.date)),
  }
}

export async function buildSearchIntelligence({
  workspaceId,
  businessId,
  from,
  to,
}) {
  const Snapshot = mongoose.models.SearchSnapshot

  if (!Snapshot) {
    return {
      available: false,
      observations: 0,
      keywords: [],
      reason: 'Search model unavailable.',
    }
  }

  const filter = {
    workspaceId,
    businessId,
    observedAt: {
      $gte: from,
      $lte: to,
    },
  }

  const [rows, count] = await Promise.all([
    Snapshot.find(filter)
      .sort({ observedAt: -1, _id: -1 })
      .limit(5000)
      .lean(),

    Snapshot.countDocuments(filter),
  ])

  const groups = new Map()

  for (const row of rows) {
    const key = JSON.stringify([
      row.engine,
      row.query,
      row.domain,
      row.source,
    ])

    if (!groups.has(key)) {
      groups.set(key, [])
    }

    groups.get(key).push(row)
  }

  const keywords = []

  for (const history of groups.values()) {
    const latest = history[0]
    const previous = history[1]

    const currentPosition = latest.position ?? null
    const previousPosition = previous?.position ?? null

    let movement = 'First observation'

    if (previous) {
      if (
        currentPosition === null &&
        previousPosition === null
      ) {
        movement = 'Still not seen'
      } else if (currentPosition === null) {
        movement = 'No longer seen'
      } else if (previousPosition === null) {
        movement = 'Newly detected'
      } else {
        const difference =
          previousPosition - currentPosition

        movement = difference === 0
          ? 'Stable'
          : difference > 0
            ? `Improved by ${difference}`
            : `Dropped by ${Math.abs(difference)}`
      }
    }

    keywords.push({
      query: latest.query,
      engine: latest.engine,
      source: latest.source,
      domain: latest.domain,
      position: currentPosition,
      previousPosition,
      movement,
      depth: latest.depth,
      link: latest.link || null,
      observedAt: latest.observedAt,
      leaders: [...new Set(latest.leaders || [])],
      observations: history.length,
      history: history.map(item => ({
        position: item.position ?? null,
        depth: item.depth,
        observedAt: item.observedAt,
      })).reverse(),
    })
  }

  const live = keywords.filter(
    item => item.source === 'serpapi'
  )

  return {
    available: true,
    observations: count,
    includedObservations: rows.length,
    truncated: count > rows.length,
    trackedQueries: keywords.length,
    liveQueries: live.length,
    liveDetected: live.filter(
      item => item.position !== null
    ).length,
    keywords,
  }
}

export function groupRecommendations(items = []) {
  const groups = new Map()

  const priorities = {
    high: 0,
    medium: 1,
    low: 2,
  }

  for (const item of items) {
    const key = JSON.stringify([
      item.title?.trim().toLowerCase(),
      item.category,
      item.priority,
      item.status,
    ])

    if (!groups.has(key)) {
      groups.set(key, {
        title: item.title,
        category: item.category,
        priority: item.priority,
        status: item.status,
        groupedRecords: 0,
        occurrenceCount: 0,
      })
    }

    const group = groups.get(key)

    group.groupedRecords++
    group.occurrenceCount +=
      Number(item.occurrenceCount || 0)
  }

  return [...groups.values()].sort(
    (a, b) =>
      (priorities[a.priority] ?? 9) -
      (priorities[b.priority] ?? 9)
  )
}

export function buildActionPlan(snapshot) {
  const actions = []

  if (
  snapshot.reportType !== 'seo' &&
  snapshot.coverage?.failed > 0
) {
    actions.push({
      period: 'Days 1-7',
      priority: 'High',
      action:
        'Resolve AI provider failures and improve response coverage.',
    })
  }

  for (const item of snapshot.seoAudit?.findings || []) {
    if (item.status !== 'passed' && item.recommendation) {
      actions.push({
        period: 'Days 1-7',
        priority: 'Medium',
        action: item.recommendation,
      })
    }
  }

  for (const item of snapshot.websiteAudit?.checks || []) {
    if (item.status !== 'passed') {
      actions.push({
        period: 'Days 1-7',
        priority: 'High',
        action: `Review website audit finding: ${item.title}`,
      })
    }
  }

  for (const item of snapshot.search?.keywords || []) {
    if (
      item.source === 'serpapi' &&
      item.position === null
    ) {
      actions.push({
        period: 'Days 8-14',
        priority: 'Medium',
        action:
          `Review page relevance and indexing for "${item.query}" on ${item.engine}.`,
      })
    }
  }

  for (const item of snapshot.recommendations?.grouped || []) {
    if (item.status !== 'pending') continue
    if (
  snapshot.reportType === 'seo' &&
  ['visibility', 'competitor'].includes(item.category)
) continue

    actions.push({
      period: 'Days 15-21',
      priority: item.priority,
      action: item.title,
    })
  }

  actions.push({
    period: 'Days 22-30',
    priority: 'Medium',
    action:
      'Repeat comparable measurements when sufficient provider credits are available.',
  })

  return actions.slice(0, 15)
}