import { scheduleEffect } from '../../scheduleEffect.js'
import {useEffect,useState,useCallback} from 'react'
import {Link} from 'react-router-dom'
import api from '../services/api'
import { Empty } from '../pages/Intelligence'
import { errorText, fmtDate } from '../pages/intelligenceData'
import '../css/Intelligence.css'
export default function ActivityFeed(){
 const [feed,setFeed]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const load=useCallback(async()=>{try{const r=await api.get('/notifications/activity');setFeed(r.data.data);setError('')}catch(e){setError(errorText(e))}},[])
 useEffect(() => scheduleEffect(()=>{load();const timer=setInterval(load,30000);return()=>clearInterval(timer)}),[load])
 return <div className="ri-panel" style={{marginBottom:18}}><div className="ri-panel-heading"><div><h2>Workspace activity</h2><p>Scans, recommendations, monitoring alerts and weekly reports · {feed?.unread||0} unread</p></div><button className="secondary-button" disabled={busy||!feed?.unread} onClick={async()=>{setBusy(true);try{await api.post('/notifications/activity/read');await load()}catch(e){setError(errorText(e))}finally{setBusy(false)}}}>Mark all read</button></div>{error&&<div className="error-banner">{error}</div>}{feed?.items?.length?feed.items.map(item=><div className="ri-row" key={item.id}><div className="ri-grow"><b>{item.title}</b><p>{item.description} · {fmtDate(item.date)}</p></div>{item.unread&&<span className="ri-pill">New</span>}<Link className="secondary-button" to={item.path}>Open</Link></div>):<Empty>{feed?.enabled===false?'In-app notifications are disabled.':'No activity to display.'}</Empty>}</div>
}

