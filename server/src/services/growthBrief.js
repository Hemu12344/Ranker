import { evidenceGaps } from './visibilityTools.js'

const rank = { critical: 0, high: 1, medium: 2, low: 3 }
export const advisorDailyLimits = Object.freeze({ trial: 1, starter: 2, growth: 4, agency: 8, enterprise: 12 })
export const advisorGoals = ['priorities', 'visibility', 'website', 'leads', 'content']
export function localDay(now = new Date(), timezone = 'Asia/Kolkata') {
  let parts
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  }
  const value = type => parts.find(p => p.type === type).value
  return [value('year'), value('month'), value('day')].join('-')
}
const cap = (value, max = 500) => String(value ?? '').slice(0, max)
const dateOf = (doc, key) => doc?.[key] || doc?.createdAt || null
function actualAnswer(r) {
  return ['gemini', 'openai', 'claude', 'perplexity'].includes(r.provider) && r.status === 'completed' &&
    typeof r.rawResponse === 'string' && r.rawResponse.trim() &&
    ['mentioned', 'not_mentioned'].includes(r.geoAnalysis?.mentionStatus)
}
export function buildGrowthBrief({ business, day, scan, website, profile, leads, recommendations, competitors, marks = [], extended = false }) {
  const tasks = []
  const add = (key, kind, priority, title, observation, steps, page, source, recordId = null, trackable = false) => {
    tasks.push({ key, kind, priority: rank[priority] === undefined ? 'medium' : priority, title: cap(title, 200),
      observation: cap(observation, 1000), steps: (steps || []).slice(0, 4).map(s => cap(s, 350)), page, source, recordId, trackable })
  }
  const observed = (label, doc, field) => ({ label, id: String(doc._id), at: dateOf(doc, field) })
  const actual = (scan?.results || []).filter(actualAnswer)
  const mentions = actual.filter(r => r.geoAnalysis.mentionStatus === 'mentioned').length
  // A completed mock-only or uncertain-only scan is not a measurement.
  const visibility = scan === undefined ? null : {
    answers: actual.length, mentions: actual.length ? mentions : null,
    observedAt: actual.length ? dateOf(scan, 'completedAt') : null,
  }
  const websiteIssues = website?.checks?.filter(c => c.status === 'needs_attention') || []
  const profileIssues = profile?.findings?.filter(c => c.status === 'needs_attention') || []
  if (leads?.due > 0) add('leads:due', 'leads', 'high', 'Follow up with open enquiries',
    `${leads.due} open enquiries are due today or earlier.`, ['Open the due follow-ups list.', 'Record the outcome and next follow-up date.'],
    'leads', { label: 'Lead CRM', at: leads.observedAt })
  if (scan !== undefined && !actual.length) add('scan:setup', 'measurement', 'medium', 'Collect a real AI visibility baseline',
    'No eligible provider answers were measured in the latest completed scan.', ['Run a scan using a configured real AI provider.', 'Review the answers and evidence.'], 'scans', { label: 'AI scans', at: dateOf(scan, 'completedAt') })
  if (!business.website) add('profile:website', 'profile', 'medium', 'Add your official website',
    'No website is configured in the business profile.', ['Add your official public website before running technical audits.'], 'businesses', { label: 'Business profile' })
  else if (website === null) add('website:setup', 'website', 'medium', 'Run your first website audit',
    'No saved website audit is available.', ['Inspect the public website to identify technical opportunities.'], 'seo', { label: 'Website audit' })
  if (website && !website.checks?.some(c => ['passed','needs_attention'].includes(c.status))) add('website:retry', 'website', 'medium', 'Retry website HTML measurement',
    'The latest audit contains no measured HTML checks.', ['Review the partial audit and retry when the website is reachable.'], 'seo', observed('Website audit', website, 'auditedAt'))
  if (profile === null) add('profile:setup', 'profile', 'medium', 'Check business profile completeness',
    'No saved profile audit is available.', ['Run a profile check and review missing information.'], 'growth', { label: 'Profile audit' })
  for (const rec of recommendations || []) {
    add('recommendation:' + rec._id, rec.category, rec.priority, rec.title, rec.description,
      rec.actionItems, 'recommendations', observed('Saved recommendation', rec, 'lastSeenAt'), String(rec._id), true)
  }
  if (websiteIssues.length) {
    const sorted = [...websiteIssues].sort((a, b) => (rank[website.actionPlan?.find(x => x.key === a.key)?.priority] ?? 2) - (rank[website.actionPlan?.find(x => x.key === b.key)?.priority] ?? 2))
    for (const c of sorted.slice(0, 6)) {
      const plan = website.actionPlan?.find(x => x.key === c.key)
      add('website:' + website._id + ':' + c.key, 'website', plan?.priority || 'medium',
        c.title, c.observation, [c.action || plan?.recommendation].filter(Boolean), 'seo',
        observed('Website audit', website, 'auditedAt'), null, true)
    }
  }
  for (const finding of [...profileIssues].sort((a, b) => (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2)).slice(0, 5)) {
    add('profile:' + profile._id + ':' + finding.key, 'profile', finding.priority, finding.title, finding.description,
      [finding.recommendation], 'growth', observed('Profile audit', profile, 'auditedAt'), null, true)
  }
  const gaps = actual.length && competitors !== undefined ? evidenceGaps([scan], business, extended ? competitors : []) : null
  const opportunities = (gaps?.gaps || []).slice(0, extended ? 8 : 2).map((g, index) => ({
    key: 'opportunity:' + scan._id + ':' + index,
    prompt: cap(g.prompt), provider: g.provider, evidenceType: g.evidenceType, rivals: extended ? g.competitors : [],
    action: g.action, source: observed('AI scan', scan, 'completedAt'),
  }))
  for (const o of opportunities) add(o.key, 'opportunity', 'medium', 'Review a missed customer question',
    o.prompt + ' · ' + o.provider, ['Review the observed AI answer.', 'Confirm actual customer relevance before improving content.'],
    'geo', o.source, null, true)
  // Unique identifiers are tied to the source observation; a newer audit can surface the issue again.
  const unique = [...new Map(tasks.map(t => [t.key, t])).values()]
  const markMap = new Map(marks.map(m => [m.key, m.status]))
  for (const r of recommendations || []) markMap.set('recommendation:' + r._id, r.status || 'pending')
  const current = unique.map(t => ({ ...t, status: markMap.get(t.key) || 'pending' })).sort((a, b) =>
    (rank[a.priority] - rank[b.priority]) || a.key.localeCompare(b.key))
  const limit = extended ? 24 : 8
  return {
    day, business: { id: String(business._id), name: business.name },
    metrics: { visibility, websiteIssues: website?.checks?.some(c => ['passed','needs_attention'].includes(c.status)) ? websiteIssues.length : null,
      profileIssues: profile?.findings?.some(c => ['passed','needs_attention'].includes(c.status)) ? profileIssues.length : null,
      dueLeads: leads?.due ?? null, missedQuestions: gaps?.missing ?? null,
      websiteObservedAt: dateOf(website, 'auditedAt'), profileObservedAt: dateOf(profile, 'auditedAt') },
    sources: Object.fromEntries(Object.entries({ scan, website, profile, leads, recommendations, competitors }).map(([key, value]) =>
      [key, value === undefined ? 'unavailable' : value === null ? 'not_measured' : 'available'])),
    actions: current.filter(t => t.status === 'pending').slice(0, limit),
    completed: current.filter(t => t.status === 'completed').slice(0, limit),
    dismissed: current.filter(t => t.status === 'dismissed').slice(0, limit),
    opportunities, extended,
    actionCoverage: { pending: current.filter(t => t.status === 'pending').length, shown: Math.min(limit, current.filter(t => t.status === 'pending').length) },
    limitations: 'Latest saved observations only. AI mentions are sampled answers, not Google rankings. Missed questions are observations, not search volume. Completing an action records your work, not a verified SEO improvement.',
  }
}
export function validateAdvice(raw, allowedKeys) {
  const data = typeof raw === 'string' ? JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')) : raw
  if (!data || !Array.isArray(data.priorities) || !data.priorities.length || data.priorities.length > 3) throw new Error('Invalid advisor response')
  const known = new Set(allowedKeys)
  const seen = new Set()
  return data.priorities.map(p => {
    if (!p || !known.has(p.key) || seen.has(p.key) || typeof p.reason !== 'string' || !p.reason.trim() || p.reason.length > 400) throw new Error('Invalid advisor priority')
    seen.add(p.key)
    return { key: p.key, reason: p.reason.trim() }
  })
}
