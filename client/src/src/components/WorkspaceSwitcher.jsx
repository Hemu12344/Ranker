import { useEffect,useState } from 'react'
import api from '../services/api'
import { useAuth } from '../context/authState'
export default function WorkspaceSwitcher(){
 const {workspace}=useAuth(),[items,setItems]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{let alive=true;api.get('/auth/workspaces').then(r=>alive&&setItems(r.data.data||[])).catch(()=>alive&&setError('Could not load workspaces.'));return()=>{alive=false}},[workspace?.id])
 const switchTo=async id=>{
  if(id===workspace?.id)return
  setBusy(true);setError('')
  try{const r=await api.post('/auth/switch-workspace',{workspaceId:id});localStorage.setItem('rankai_token',r.data.data.token);localStorage.removeItem('rankai_onboarding_pending');window.location.assign('/dashboard')}
  catch(e){setError(e.response?.data?.message||'Unable to switch workspace.');setBusy(false)}
 }
 return <div className="workspace-switcher">{items.length>1&&<><label htmlFor="workspace-select">Switch workspace</label><select id="workspace-select" disabled={busy} value={workspace?.id||''} onChange={e=>switchTo(e.target.value)}>{items.map(w=><option key={w.id} value={w.id}>{w.name} · {w.role}</option>)}</select></>}{error&&<small role="alert">{error}</small>}</div>
}
