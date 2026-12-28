export const DAY = 86400000
export const MONITOR_KINDS = ['geo', 'website', 'report']
const caps = {
  trial: { prompts: 3, daily: false, websites: 0, reports: 1 },
  starter: { prompts: 3, daily: false, websites: 5, reports: 5 },
  growth: { prompts: 5, daily: true, websites: 15, reports: 15 },
  agency: { prompts: 10, daily: true, websites: 50, reports: 50 },
  enterprise: { prompts: 10, daily: true, websites: 100, reports: 100 },
}
export function monitorPolicy(plan) {
  return caps[plan] || { prompts: 0, daily: false, websites: 0, reports: 0 }
}
export function cadenceDays(kind, cadence) {
  return kind === 'geo' && cadence === 'daily' ? 1 : 7
}
export function scheduleAllowed(plan, kind, cadence, promptCount = 0) {
  const p = monitorPolicy(plan)
  if (!MONITOR_KINDS.includes(kind) || !['daily', 'weekly'].includes(cadence)) return false
  if (kind === 'geo') return (cadence === 'weekly' || p.daily) && Number.isInteger(promptCount) && promptCount > 0 && promptCount <= p.prompts
  return cadence === 'weekly' && (kind === 'website' ? p.websites : p.reports) > 0
}
export function nextEligibleRun(now, lastStartedAt, kind, cadence) {
  const earliest = lastStartedAt ? new Date(lastStartedAt).getTime() + cadenceDays(kind, cadence) * DAY : +now
  return new Date(Math.max(+now, earliest))
}
// A UTC Monday boundary prevents timezone changes from resetting workspace quotas.
export function weekKey(now = new Date()) {
  const date = new Date(now)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7)
  return date.toISOString().slice(0, 10)
}
export function configuredProviders(env = process.env) {
  return ['gemini', 'openai'].filter(p => p === 'gemini' ? Boolean(env.GEMINI_API_KEY && env.GEMINI_MODEL) : Boolean(env.OPENAI_API_KEY && env.OPENAI_MODEL))
}
