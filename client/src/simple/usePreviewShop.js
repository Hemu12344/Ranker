import {useEffect,useState} from 'react'
import api from '../src/services/api'

export function usePreviewShop(business,session){
 const [snapshot,receive]=useState(null)
 const [retry,attempt]=useState(0)
 const [basket,update]=useState({})
 useEffect(()=>{
  if(!business)return
  const controller=new AbortController()
  api.get('/presence/manage/'+business+'/store-preview',{expectedSession:session,signal:controller.signal,timeout:12000})
   .then(({data})=>{if(!controller.signal.aborted)receive(data)})
   .catch(()=>{if(!controller.signal.aborted)receive(false)})
  return ()=>controller.abort()
 },[business,session,retry])
 function adjust(id,n){
  update(items=>({...items,[id]:Math.min(10,Math.max(0,(items[id]||0)+n))}))
 }
 return {snapshot,basket,adjust,reload:()=>{receive(null);update({});attempt(n=>n+1)}}
}
