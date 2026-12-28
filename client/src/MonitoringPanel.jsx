import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowUpRight, CalendarClock, Globe2, RefreshCw, ShieldCheck } from 'lucide-react'
import api from './src/services/api'
import './monitoringPanel.css'

const format = value => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
const errorText = error => error.response?.data?.message || 'Monitoring service unavailable. Try refreshing.'
const groups = {
  geo: { title: 'AI visibility monitoring', icon: Activity, description: 'Repeat the same saved questions with a real AI provider. Each run consumes one scan and one response per question from your existing monthly quota.' },
  website: { title: 'Website SEO monitoring', icon: Globe2, description: 'Audit your verified public website weekly. Compare saved checks for new or resolved technical issues. Expired ownership verification pauses requests.' },
  report: { title: 'Weekly growth report', icon: CalendarClock, description: 'Save a 7-day report to Reports and notify eligible workspace members in-app. No external AI call is required.' },
}
function MonitorTask({ kind, data, schedule, businessId, reload }) {
  const info = groups[kind], Icon = info.icon
  const [enabled, setEnabled] = useState(Boolean(schedule?.enabled))
  const [cadence, setCadence] = useState(schedule?.cadence || 'weekly')
  const [provider, setProvider] = useState(schedule?.provider || data.providers[0] || '')
  const [promptIds, setPromptIds] = useState(schedule?.promptIds?.map(String) || [])
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const p = data.policy
  const allowed = kind === 'geo' ? p.prompts > 0 && data.providers.length > 0 : kind === 'website' ? data.websiteAuditAllowed && data.websiteVerified : p.reports > 0
  const canEnable = data.active && allowed && data.schedulerEnabled
  const missing = promptIds.filter(id => !data.prompts.some(p => p._id === id))
  const invalid = enabled && (!canEnable || (kind === 'geo' && (!data.providers.includes(provider) || !promptIds.length || promptIds.length > p.prompts || missing.length || (cadence === 'daily' && !p.daily))))
  async function save(event) {
    event.preventDefault()
    setSaving(true); setNotice('')
    try {
      const response = await api.put('/monitoring/' + businessId + '/' + kind, {
        enabled, cadence: kind === 'geo' ? cadence : 'weekly', ...(kind === 'geo' && provider ? { provider } : {}),
        promptIds: kind === 'geo' ? promptIds : [], revision: schedule?.revision || 0,
      })
      setNotice(response.data.message)
      reload()
    } catch (error) { setNotice(errorText(error)) }
    finally { setSaving(false) }
  }
  return <form className="gmon-card" onSubmit={save}>
    <div className="gmon-card-head"><Icon size={20}/><h3>{info.title}</h3><span className={schedule?.enabled ? 'gmon-badge gmon-on' : 'gmon-badge'}>{schedule?.enabled ? 'Enabled' : 'Paused'}</span></div>
    <p>{info.description}</p>
    <label className="gmon-check"><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} disabled={saving || (!canEnable && !enabled)}/> Enable scheduled runs</label>
    {kind === 'geo' && <>
      <div className="gmon-fields"><label>Frequency<select value={cadence} onChange={e => setCadence(e.target.value)} disabled={saving}><option value="weekly">Weekly</option><option value="daily" disabled={!p.daily}>Daily · Growth and above</option></select></label>
        <label>Provider<select value={provider} onChange={e => setProvider(e.target.value)} disabled={saving}><option value="">Select provider</option>{[...new Set([...data.providers, provider].filter(Boolean))].map(x => <option key={x} value={x} disabled={!data.providers.includes(x)}>{x}</option>)}</select></label></div>
      <details className="gmon-prompts" open={enabled && !promptIds.length}><summary>Saved questions · {promptIds.length}/{p.prompts}</summary>
        {data.prompts.length ? data.prompts.map(prompt => <label className="gmon-check" key={prompt._id}><input type="checkbox" checked={promptIds.includes(prompt._id)} disabled={saving || (!promptIds.includes(prompt._id) && promptIds.length >= p.prompts)} onChange={e => setPromptIds(old => e.target.checked ? [...old, prompt._id] : old.filter(x => x !== prompt._id))}/>{prompt.text}</label>) :
          <p>No active questions. <Link to={'/dashboard/scans?business=' + businessId}>Create questions in AI scans.</Link></p>}
        {!!missing.length && <button type="button" onClick={() => setPromptIds(old => old.filter(id => !missing.includes(id)))}>Remove {missing.length} unavailable selections</button>}
      </details>
    </>}
    {kind === 'website' && <div className="gmon-verification"><ShieldCheck size={16}/>{data.websiteVerified ? 'Website ownership verified' : <Link to={'/dashboard/crawler?business=' + businessId}>Verify website ownership first <ArrowUpRight size={13}/></Link>}</div>}
    {kind !== 'geo' && <p>Workspace weekly allowance: {data.usage[kind] || 0}/{kind === 'website' ? p.websites : p.reports} attempts used.</p>}
    {!canEnable && <p className="gmon-warn">{!data.schedulerEnabled ? 'Scheduled monitoring is temporarily paused by the operator.' : !data.active ? 'An active subscription is required.' : kind === 'website' ? 'An active paid website-audit plan and current ownership verification are required.' : 'This schedule is unavailable with the current plan or provider configuration.'}</p>}
    <dl className="gmon-state"><div><dt>Next scheduled attempt</dt><dd>{schedule?.enabled ? format(schedule.nextRunAt) : 'Paused'}</dd></div><div><dt>Last attempt</dt><dd>{schedule?.lastStatus || 'Not run'} · {format(schedule?.lastStartedAt)}</dd></div></dl>
    {schedule?.lastMessage && <p>{schedule.lastMessage}</p>}
    <div className="gmon-card-foot"><button type="submit" disabled={saving || Boolean(invalid)}>{saving ? 'Saving…' : enabled ? 'Save and enable' : 'Save paused'}</button>
      {schedule?.lastEntityId && <Link to={kind === 'geo' ? '/dashboard/scans/' + schedule.lastEntityId : '/dashboard/' + (kind === 'website' ? 'seo' : 'reports') + '?business=' + businessId}>View last result <ArrowUpRight size={13}/></Link>}</div>
    {notice && <p role="status">{notice}</p>}
  </form>
}

export default function MonitoringPanel({ b }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const path = '/monitoring/' + b._id
  const reload = () => { setLoading(true); setError(''); setAttempt(n => n + 1) }
  useEffect(() => {
    const controller = new AbortController()
    api.get(path, { signal: controller.signal }).then(r => { if (!controller.signal.aborted) setData(r.data.data) })
      .catch(e => { if (!controller.signal.aborted) setError(errorText(e)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [path, attempt])
  return <section className="gmon-wrap" aria-label="Automated monitoring and alerts">
    <div className="gh-panel">
      <div className="gh-between"><h2><Activity size={18}/> Automated monitoring</h2><button disabled={loading} onClick={reload}><RefreshCw size={14}/>{loading ? 'Checking…' : 'Refresh status'}</button></div>
      <p>Choose which tasks Grovaya should run automatically. Schedules are off until you enable them. Your first eligible attempt is due immediately; later attempts follow the selected interval while the backend is available. Missed runs are not replayed in bulk.</p>
      {error && <p role="alert" className="gmon-warn">{error}</p>}
      {data ? <div className="gmon-grid">{Object.keys(groups).map(kind => {
        const s = data.schedules.find(s => s.kind === kind)
        return <MonitorTask key={kind + ':' + (s?.revision || 0)} kind={kind} data={data} schedule={s} businessId={b._id} reload={reload}/>
      })}</div> : <p role="status">{loading ? 'Loading schedules…' : 'Schedules unavailable.'}</p>}
      {data && <p>Weekly report and website allowances reset Monday 00:00 UTC. Pausing stops future runs; work already started may finish. Failed external attempts can count against allowance.</p>}
    </div>
    <div className="gh-panel">
      <div className="gh-between"><h2>Monitoring alerts</h2><Link to="/dashboard/notifications">Notification preferences <ArrowUpRight size={14}/></Link></div>
      <p>Changes are based on saved evidence, with at least three comparable AI answers. Enable competitor activity notifications in Settings to receive those alerts in the workspace feed.</p>
      {data?.events?.length ? data.events.map(event => <article className="gmon-event" key={event._id}>
        <div><strong>{event.title}</strong><p>{event.description}</p><small>{format(event.observedAt)}</small></div><Link to={event.path}>Open <ArrowUpRight size={14}/></Link>
      </article>) : <p>No saved monitoring alerts yet. Run comparable scans or enable schedules to start collecting evidence.</p>}
    </div>
  </section>
}
