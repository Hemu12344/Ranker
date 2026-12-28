import { compareScans } from './visibilityTools.js'
import { compareWebsiteChecks } from './monitoringEvidence.js'

const DAY = 86400000
const cap = (value, max) => String(value ?? '').trim().slice(0, max)
const millis = value => value ? new Date(value).getTime() : NaN

// Roadmaps are snapshots of actual evidence, not generated forecasts.
export function planRoadmap(brief, now = new Date(), extended = false) {
  const actions = (brief.actions || []).slice(0, extended ? 12 : 5)
  const tasks = actions.map((a, i) => ({
    key: 'task-' + (i + 1), title: cap(a.title, 200), detail: cap(a.observation, 600),
    steps: (a.steps || []).slice(0, 4).map(s => cap(s, 350)),
    source: cap(a.source?.label, 100), evidenceAt: a.source?.at || null,
    page: a.page, milestone: i < (extended ? 5 : 2) ? 30 : 60,
  }))
  if (!tasks.length) tasks.push({ key: 'baseline', title: 'Review your next measurable growth goal',
    detail: 'No open tasks were returned by the current brief. Review saved evidence and collect a fresh baseline if needed.',
    steps: ['Review your business profile and existing measurements.'], source: 'Planning suggestion', page: 'growth', milestone: 30 })
  tasks.push({ key: 'review', title: 'Review progress and prioritise remaining work', detail: 'Review completed tasks and confirm which observations still need attention.',
    steps: ['Check your open recommendations and business profile.'], source: 'Planning suggestion', page: 'growth', milestone: 60 },
  { key: 'measure', title: 'Measure the change with comparable evidence', detail: 'Repeat the same prompts and website checks where applicable; compare the observations with your baseline.',
    steps: ['Collect follow-up measurements.', 'Review before vs after results; document the next goal.'], source: 'Planning suggestion', page: 'growth', milestone: 90 })
  return tasks.map(t => ({ ...t, dueAt: new Date(now.getTime() + t.milestone * DAY), completedAt: null }))
}

export function compareProgress(kind, before, after, anchor, extended = false) {
  if (!before || !after || String(before._id) === String(after._id)) throw new Error('Choose two different saved observations.')
  const end = millis(kind === 'scan' ? before.completedAt : before.auditedAt)
  // A follow-up must start after the previous measurement completed.
  const finish = millis(kind === 'scan' ? after.completedAt : after.auditedAt)
  const start = kind === 'scan' ? millis(after.createdAt) : Number.isFinite(after.elapsedMs) && after.elapsedMs >= 0 ? finish - after.elapsedMs : NaN
  if (!Number.isFinite(end) || !Number.isFinite(start) || !Number.isFinite(finish) || finish < start || end >= start)
    throw new Error('Select non-overlapping observations in chronological order.')
  if (anchor && !(end < millis(anchor) && millis(anchor) < start))
    throw new Error('The completion must fall between the baseline and follow-up measurement.')
  if (kind === 'scan') {
    const { pairs, ...result } = compareScans(before, after)
    return { kind, ...result, eligible: result.total >= 3,
      ...(extended ? { pairs: pairs.slice(0, 100).map(({ prompt, provider, model, evidenceType, before, after }) => ({ prompt, provider, model, evidenceType, before, after })) } : {}) }
  }
  const checked = compareWebsiteChecks(before, after)
  const statuses = rows => {
    const map = new Map(), duplicate = new Set()
    for (const c of rows || []) {
      if (!c.key || !['passed', 'needs_attention'].includes(c.status)) continue
      if (map.has(c.key)) duplicate.add(c.key)
      map.set(c.key, c.status)
    }
    for (const key of duplicate) map.delete(key)
    return map
  }
  const a = statuses(before.checks), b = statuses(after.checks)
  const keys = checked.comparable ? [...a.keys()].filter(k => b.has(k)) : []
  const resolved = keys.filter(k => a.get(k) === 'needs_attention' && b.get(k) === 'passed')
  const newIssues = keys.filter(k => a.get(k) === 'passed' && b.get(k) === 'needs_attention')
  const title = key => after.checks.find(c => c.key === key)?.title || key
  return { kind, eligible: keys.length > 0, total: keys.length,
    beforeCount: keys.length ? keys.filter(k => a.get(k) === 'passed').length : null,
    afterCount: keys.length ? keys.filter(k => b.get(k) === 'passed').length : null,
    resolvedCount: resolved.length, newIssueCount: newIssues.length,
    ...(extended ? { resolved: resolved.map(title), newIssues: newIssues.map(title) } : {}),
    methodology: 'Same final URL and audit version, HTTP 200, and checks measured in both audits. Counts are observed checks, not ranking scores or proof of causality.' }
}

export function validateContentDraft(raw) {
  const value = JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
  if (!value || typeof value.headline !== 'string' || typeof value.caption !== 'string') throw new Error('Invalid content draft')
  const headline = value.headline.trim(), caption = value.caption.trim()
  if (!headline || headline.length > 64 || !caption || caption.length > 650) throw new Error('Invalid content length')
  return { headline, caption }
}

export function memoryTimeline({ scans = [], websites = [], recommendations = [], marks = [], events = [], notes = [], tasks = [] }) {
  const items = [
    ...scans.map(x => ({ id: 'scan:' + x._id, at: x.completedAt, type: 'AI scan', title: 'AI scan completed', detail: 'Saved scan; compare eligible provider answers to measure change.' })),
    ...websites.map(x => ({ id: 'audit:' + x._id, at: x.auditedAt, type: 'Website audit', title: 'Website observation saved', detail: x.httpStatus ? 'HTTP ' + x.httpStatus : 'HTTP status unavailable' })),
    ...recommendations.map(x => ({ id: 'rec:' + x._id, at: x.completedAt, type: 'Work recorded', title: x.title, detail: 'Recommendation marked complete; impact not yet established.' })),
    ...marks.map(x => ({ id: 'action:' + x._id, at: x.updatedAt, type: 'Work recorded', title: 'Growth brief action marked complete', detail: 'Completion recorded, not a verified outcome.' })),
    ...events.map(x => ({ id: 'event:' + x._id, at: x.observedAt, type: 'Monitoring', title: x.title, detail: x.description })),
    ...notes.map(x => ({ id: 'note:' + x._id, at: x.createdAt, type: 'Your note', title: 'Business decision', detail: x.text })),
    ...tasks.filter(x => x.completedAt).map(x => ({ id: 'roadmap:' + x.key, at: x.completedAt, type: 'Roadmap', title: x.title, detail: 'Task marked complete.' })),
  ]
  return items.filter(x => Number.isFinite(millis(x.at))).sort((a, b) => millis(b.at) - millis(a.at)).slice(0, 60)
}
