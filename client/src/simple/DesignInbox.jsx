import {useEffect,useState,useRef} from 'react'
import {History,RotateCw} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {path,jobWords} from './inbox.mjs'
export function DesignInbox({query,session,language,onResult,watch,active,disabled,shown}){
 const [state,save]=useState({jobs:[]})
 const [revision,refresh]=useState(0)
 const latest=useRef()
 useEffect(()=>{latest.current={onResult,watch}})
 useEffect(()=>{
  const controller=new AbortController()
  const signal=controller.signal
  let timer
  async function poll(){
   try{
    const {data}=await api.post(path,JSON.parse(query),{signal,expectedSession:session,timeout:12000})
    if(signal.aborted||!sameSession(session,localStorage.getItem('rankai_token')))return
    const row=data.jobs.find(x=>x.id===active)
    save({query,session,jobs:data.jobs})
    if(active&&row?.state==='ready')latest.current.onResult(row)
    else if(active&&(!row||['stopped','review'].includes(row.state)))latest.current.watch('')
    if(data.jobs.some(x=>['running','waiting'].includes(x.state)))timer=setTimeout(poll,2400+Math.random()*800)
   }catch{
    if(!signal.aborted){save({query,session,jobs:[],failed:true});latest.current.watch('')}
   }
  }
  poll()
  return ()=>{controller.abort();clearTimeout(timer)}
 },[active,session,query,revision])
 const t=key=>jobWords(language,key)
 if(state.query!==query||state.session!==session)return null
 const jobs=state.jobs.filter(j=>!shown.includes(j.id))
 return <div className="at-inbox">
  {jobs.map(j=><div key={j.id}>
   <History size={17}/><div>{t(j.state)} {j.position?' · '+j.position:''}<small>{new Date(j.born).toLocaleString('en-IN')} · {j.provider}</small></div>
   {j.state==='ready'?<button type="button" disabled={disabled||!!active} onClick={()=>onResult(j)}>{t('ready')}</button>:
    !active&&['waiting','running'].includes(j.state)&&<button type="button" disabled={disabled} onClick={()=>watch(j.id)}>{t('resume')}</button>}
  </div>)}
  {state.failed&&<p role="alert">{t('review')}</p>}
  {!active&&<button type="button" disabled={disabled} onClick={()=>refresh(revision+1)}><RotateCw size={14}/>{t('reload')}</button>}
 </div>
}
