import {useEffect,useState} from 'react'
import api from '../src/services/api'
import {scheduleEffect} from '../scheduleEffect'
import './operations.css'

const titles={approve:'Approve',decline:'Decline',revoke:'Revoke'}

function Requests({status}) {
  const [page,setPage]=useState(1)
  const [items,setItems]=useState(null)
  const [version,reload]=useState(0)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>scheduleEffect(()=>{
    const controller=new AbortController()
    setItems(null)
    setError('')
    api.get('/platform/dashboard-access',{params:{status,page},signal:controller.signal})
      .then(({data})=>{if(!controller.signal.aborted)setItems(data)})
      .catch(()=>{if(!controller.signal.aborted)setError('Could not load requests. Refresh to retry.')})
    return ()=>controller.abort()
  }),[status,page,version])
  async function decide(row,action) {
    if (busy || !confirm(titles[action]+' Advanced dashboard access for '+row.email+' in '+row.workspace+'? This decision will be logged.')) return
    setBusy(true)
    setMessage('')
    try {
      await api.patch('/platform/dashboard-access/'+row.userId+'/'+row.workspaceId,{action,revision:row.access.revision})
      setMessage('Decision saved for '+row.email+'.')
    } catch (err) {
      setMessage(err.response?.status===409?'Another decision was already recorded. Updated list below.':'Decision unconfirmed. Check the latest status before retrying.')
    } finally {
      reload(i=>i+1)
      setBusy(false)
    }
  }
  return <>
    <button type="button" disabled={busy} onClick={()=>reload(i=>i+1)}>Refresh requests</button>
    <p role="status">{message || (!items&&!error?'Loading requests…':'')}</p>
    {error&&<p role="alert">{error}</p>}
    {items?.rows.map(row=><article key={row.userId+row.workspaceId}>
      <div><strong>{row.workspace}</strong><p>{row.name} · {row.email}</p>
        <small>{new Date(row.access.changedAt).toLocaleString('en-IN')} · Workspace {row.workspaceId}</small>
      </div>
      <div>{(status==='approved'?['revoke']:['approve','decline']).map(action=>
        <button key={action} type="button" disabled={busy} onClick={()=>decide(row,action)}>{titles[action]}</button>)}</div>
    </article>)}
    {items&&!items.rows.length&&<p>No {status} requests.</p>}
    {page>1&&<button disabled={busy} onClick={()=>setPage(n=>n-1)}>Previous page</button>}
    {items?.more&&<button disabled={busy} onClick={()=>setPage(n=>n+1)}>Next page</button>}
  </>
}

export default function DashboardRequests(){
  const [status,setStatus]=useState('pending')
  return <section className="surfaceV access-requests">
    <h2>Advanced dashboard access</h2>
    <p>Approve the dashboard for one customer in one workspace. Plans, permissions and usage limits stay the same.</p>
    <nav>{['pending','approved'].map(key=><button type="button" key={key} onClick={()=>setStatus(key)}
      aria-pressed={status===key}>{key==='pending'?'Pending':'Approved'}</button>)}</nav>
    <Requests key={status} status={status}/>
  </section>
}
