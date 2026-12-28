import GrowthEvent from '../models/GrowthEvent.js'
import Scan from '../models/Scan.js'
import Competitor from '../models/competitor.js'
import { compareMonitoringScans, compareWebsiteChecks } from './monitoringEvidence.js'

export async function recordGrowthEvent(scope, event) {
  try {
    await GrowthEvent.updateOne({ ...scope, fingerprint: event.fingerprint }, { $setOnInsert: { ...event, ...scope } }, { upsert: true, runValidators: true })
  } catch (error) {
    if (error.code !== 11000) throw error
  }
}
export async function recordScanChanges(scan, business) {
  if (!scan?.completedAt || !scan.createdAt || scan.status !== 'completed') return
  const scope = { workspaceId: scan.workspaceId, businessId: scan.businessId }
  const [previous, approved] = await Promise.all([
    Scan.find({ ...scope, _id: { $ne: scan._id }, status: 'completed', completedAt: { $lt: scan.createdAt } })
      .select('results completedAt createdAt').sort({ completedAt: -1, _id: -1 }).limit(5).lean(),
    Competitor.find({ ...scope, status: 'approved' }).select('name status').limit(100).lean(),
  ])
  let baseline, comparison
  for (const candidate of previous) {
    const value = compareMonitoringScans(candidate, scan, business, approved)
    if (value.eligible) { baseline = candidate; comparison = value; break }
  }
  if (!comparison) return
  const evidence = { beforeScan: baseline._id, afterScan: scan._id, pairs: comparison.pairs,
    beforeAt: baseline.completedAt, afterAt: scan.completedAt, methodology: comparison.methodology }
  const path = '/dashboard/scans/' + scan._id
  const { beforeMentions, afterMentions, pairs } = comparison
  if (beforeMentions !== afterMentions) await recordGrowthEvent(scope, {
    fingerprint: 'visibility:' + scan._id, type: 'rankingChanges',
    title: 'Observed AI visibility changed',
    description: `Business mentions changed from ${beforeMentions}/${pairs} to ${afterMentions}/${pairs} across comparable AI answers. Not a Google ranking change.`,
    path, observedAt: scan.completedAt, evidence: { ...evidence, beforeMentions, afterMentions },
  })
  if (comparison.changes.length) {
    const descriptions = comparison.changes.slice(0, 3).map(c => `${c.name}: ${c.before} → ${c.after} of ${pairs}`)
    if (comparison.changes.length > 3) descriptions.push('Additional approved rivals changed')
    await recordGrowthEvent(scope, { fingerprint: 'competitors:' + scan._id, type: 'competitorActivity',
      title: 'Approved competitor appearances changed',
      description: descriptions.join(' · ') + '. Matched AI answer samples, not market share.',
      path, observedAt: scan.completedAt, evidence: { ...evidence, changes: comparison.changes.slice(0, 20), totalChanged: comparison.changes.length },
    })
  }
}
export async function recordWebsiteChanges(scope, baseline, audit) {
  const comparison = compareWebsiteChecks(baseline, audit)
  if (!comparison.comparable || (!comparison.newIssues.length && !comparison.resolved.length)) return
  await recordGrowthEvent(scope, {
    fingerprint: 'website:' + audit._id, type: 'websiteIssues',
    title: comparison.newIssues.length ? 'New website audit findings' : 'Website checks improved',
    description: `${comparison.newIssues.length} previously passing checks now need attention; ${comparison.resolved.length} previously flagged checks now pass. Same page and audit version only.`,
    path: '/dashboard/seo?business=' + scope.businessId, observedAt: audit.auditedAt,
    evidence: { beforeAudit: baseline._id, afterAudit: audit._id, beforeAt: baseline.auditedAt, afterAt: audit.auditedAt, ...comparison },
  })
}
