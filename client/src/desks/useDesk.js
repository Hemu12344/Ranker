import {useState,useEffect} from 'react'
import api from '../src/services/api'
import {scheduleEffect} from '../scheduleEffect'

export function useDesk(path){
  const [data,set]=useState(null)
  const [error,fail]=useState(false)
  const [busy,lock]=useState(false)
  const [version,refresh]=useState(0)
  const [session]=useState(()=>localStorage.getItem('rankai_token'))
  function reload(){
    set(null)
    fail(false)
    refresh(n=>n+1)
  }
  useEffect(()=>scheduleEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    api.get(path,{signal,expectedSession:session,timeout:15000}).then(r=>{
      if(!signal.aborted)set(r.data)
    }).catch(()=>{if(!signal.aborted)fail(true)})
    return ()=>controller.abort()
  }),[path,session,version])
  async function send(body,target=path){
    if(busy)return
    lock(true)
    try{
      const {data:result}=await api.post(target,body,{expectedSession:session,timeout:35000})
      reload()
      return result
    }catch{fail(true)}
    finally{lock(false)}
  }
  return {data,busy,send,reload,error}
}

export function languageCopy(lang){
  return (en,hi,hinglish)=>lang==='hi'?hi:lang==='hinglish'?hinglish:en
}
