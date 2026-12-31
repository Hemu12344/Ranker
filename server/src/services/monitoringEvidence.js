import { analyzeCompetitors } from './ai/analyzers/competitor.analyzer.js'

const valid = r => ['gemini', 'openai', 'claude', 'perplexity'].includes(r.provider) && r.status === 'completed' &&
  typeof r.rawResponse === 'string' && Boolean(r.rawResponse.trim()) &&
  typeof r.model === 'string' && Boolean(r.model) && typeof r.prompt === 'string' && Boolean(r.prompt.trim()) &&
  ['ai_generated', 'search_grounded'].includes(r.evidenceType) &&
  ['mentioned', 'not_mentioned'].includes(r.geoAnalysis?.mentionStatus)
const signature = r => JSON.stringify([r.provider, r.model, r.prompt, r.evidenceType])
function index(scan) {
  const map = new Map(), duplicates = new Set()
  for (const r of scan?.results || []) if (valid(r)) {
    const key = signature(r)
    if (map.has(key)) duplicates.add(key)
    map.set(key, r)
  }
  for (const key of duplicates) map.delete(key)
  return map
}
export function compareMonitoringScans(before, after, business, approved = []) {
  const a = index(before), b = index(after)
  const pairs = [...a].filter(([key]) => b.has(key)).map(([key, previous]) => [previous, b.get(key)])
  const count = pairs.length
  if (count < 3) return { pairs: count, eligible: false, changes: [] }
  const beforeMentions = pairs.filter(([r]) => r.geoAnalysis.mentionStatus === 'mentioned').length
  const afterMentions = pairs.filter(([, r]) => r.geoAnalysis.mentionStatus === 'mentioned').length
  // Apply the same current approved-name matcher to both recorded answers.
  // A newly approved name alone cannot produce a false change.
  const rivals = new Map(approved.filter(c => c.status === 'approved').map(c => [String(c._id), { id: String(c._id), name: c.name, before: 0, after: 0 }]))
  const candidates = approved.filter(c => c.status === 'approved')
  for (const [previous, current] of pairs) {
    for (const [field, response] of [['before', previous], ['after', current]]) {
      const matched = analyzeCompetitors(business, response.rawResponse, candidates).competitorDetails
      for (const id of new Set(matched.map(x => String(x.businessId)))) if (rivals.has(id)) rivals.get(id)[field]++
    }
  }
  const changes = [...rivals.values()].filter(c => c.before !== c.after)
    .sort((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before) || x.name.localeCompare(y.name))
  return { pairs: count, eligible: true, beforeMentions, afterMentions, changes,
    methodology: 'Same prompt, provider, reported model and evidence type; duplicate, failed, mock and uncertain answers excluded. Rival names matched in both samples against the current approved list. Counts are observations, not market share or Google rankings.' }
}
export function compareWebsiteChecks(before, after) {
  // Missing/partial measurement and different pages/versions cannot be a regression.
  if (!before?.checks?.length || !after?.checks?.length || before.url !== after.url ||
      before.auditVersion !== after.auditVersion || before.httpStatus !== 200 || after.httpStatus !== 200)
    return { comparable: false, newIssues: [], resolved: [] }
  const known = new Map(before.checks.filter(c => ['passed', 'needs_attention'].includes(c.status)).map(c => [c.key, c.status]))
  const newIssues = [], resolved = []
  for (const check of after.checks) {
    const old = known.get(check.key)
    if (old === 'passed' && check.status === 'needs_attention') newIssues.push({ key: check.key, title: check.title, observation: check.observation })
    if (old === 'needs_attention' && check.status === 'passed') resolved.push({ key: check.key, title: check.title })
  }
  return { comparable: true, newIssues, resolved }
}
export function eventEnabled(type, preferences = {}) {
  if (preferences.inAppNotifications === false) return false
  if (type === 'competitorActivity') return preferences.competitorActivity === true
  if (type === 'websiteIssues' || type === 'monitoringAlerts') return preferences.monitoringAlerts !== false
  return preferences[type] !== false
}
