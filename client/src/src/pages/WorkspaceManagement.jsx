import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/authState'
import api from '../services/api'
import WorkspaceSwitcher from '../components/WorkspaceSwitcher'
import { Empty } from './Intelligence'
import { errorText } from './intelligenceData'
import '../css/Intelligence.css'
export default function WorkspaceManagement(){
 const {user,workspace,refreshUser}=useAuth()
 const allowed=['owner','admin'].includes(user?.workspaceRole)
 const [form,setForm]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
 useEffect(()=>{let alive=true;api.get('/workspaces/settings').then(r=>{if(alive){const w=r.data.data.workspace;setForm({name:w.name,...w.settings})}}).catch(e=>alive&&setError(errorText(e))).finally(()=>alive&&setLoading(false));return()=>{alive=false}},[])
 const save=async e=>{e.preventDefault();setBusy(true);setError('');setMessage('');try{await api.patch('/workspaces/settings',form);await refreshUser();setMessage('Workspace saved.')}catch(err){setError(errorText(err))}finally{setBusy(false)}}
 const change=e=>setForm(v=>({...v,[e.target.name]:e.target.value}))
 return <div className="ri-page"><header className="ri-header"><div><p className="ri-kicker">Workspace management</p><h1>{workspace?.name||'Workspace'}</h1><p>Workspace settings, active memberships and role access.</p></div></header>{error&&<div className="error-banner">{error}</div>}{message&&<div className="success-banner">{message}</div>}<section className="ri-panel"><h2>Active workspace</h2><p>Role: {user?.workspaceRole} · Plan: {workspace?.plan} · Workspace ID: {workspace?.id}</p><WorkspaceSwitcher/><p>Each client that needs confidential reports should have a separate workspace. Viewer access is read-only within the workspace, not restricted to individual businesses.</p>{allowed&&<Link className="primary-button" to="/dashboard/team">Manage team</Link>}</section><section className="ri-panel"><h2>Workspace preferences</h2>{loading||!form?<Empty>{loading?'Loading settings…':'Settings unavailable.'}</Empty>:<form onSubmit={save}><div className="ri-grid"><label className="ri-field">Workspace name<input name="name" value={form.name} onChange={change} disabled={!allowed} minLength={2} maxLength={100} required/></label>{[['timezone',['Asia/Kolkata','Asia/Dubai','Asia/Singapore','Europe/London','Europe/Paris','America/New_York','America/Los_Angeles','UTC']],['currency',['INR','USD','GBP','EUR','AED','SGD']],['country',['IN','US','GB','AE','SG','DE','FR']]].map(([key,options])=><label className="ri-field" key={key}>{key}<select name={key} value={form[key]||options[0]} onChange={change} disabled={!allowed}>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}</div><p>Currency is a display preference; checkout currently uses INR only.</p>{allowed&&<button className="primary-button" disabled={busy}>Save settings</button>}</form>}</section></div>
}
