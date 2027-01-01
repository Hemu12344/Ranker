import {useEffect,useState} from 'react'
import {useAuth} from '../src/context/authState'
import api,{previewOnly} from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {canManage,premium} from './workspace.mjs'

export const token=()=>localStorage.getItem('rankai_token')
export const path=id=>'/presence/manage/'+encodeURIComponent(id)
const empty={rows:null,pick:'',page:null,error:false}
export function useAccess(active){
 const {user,loading,workspace}=useAuth()
 const [session]=useState(token)
 const [state,set]=useState(empty)
 const [reload,retry]=useState(0)
 const eligible=!loading&&!previewOnly&&canManage(user)
 const {rows,pick}=state
 const business=rows?.find(b=>b._id===pick)
 useEffect(()=>{
  if(!active||!eligible)return
  const controller=new AbortController()
  const {signal}=controller
  async function load(){
   try{
    const options={expectedSession:session,signal}
    if(!sameSession(session,token()))throw Error()
    if(!rows){
     const all=[]
     for(let page=1;page<=100;page++){
      const {data}=await api.get('/businesses',{...options,params:{status:'active',page,limit:100}})
      if(signal.aborted)return
      all.push(...data.data)
      if(page>=(data.pages||1))break
     }
     if(!sameSession(session,token()))throw Error()
     return set({...empty,rows:all,pick:all.length===1?all[0]._id:''})
    }
    if(!pick)return
    const {data}=await api.get(path(pick),options)
    if(!sameSession(session,token()))throw Error()
    if(!signal.aborted)set({...empty,rows,pick,page:data})
   }catch{if(!signal.aborted)set({...empty,error:true,rows,pick})}
  }
  load()
  return ()=>controller.abort()
 },[active,eligible,pick,rows,reload,session])
 return {...state,business,eligible,user,loading,workspace,session,
  checkExport:async()=>{
   if(!eligible||!pick||!premium(state.page)||!sameSession(session,token()))return false
   const {data}=await api.get(path(pick),{expectedSession:session})
   return sameSession(session,token())&&premium(data)
  },
  update:page=>set({...empty,rows,pick,page}),
  choose:id=>set({...empty,rows,pick:id}),refresh:()=>{set({...empty,rows,pick});retry(i=>i+1)}}
}
