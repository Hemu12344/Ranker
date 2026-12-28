import {useEffect,useMemo,useState} from 'react'
import {splitItems,buildIdeas} from './businessIdeas.mjs'

export {splitItems}
export function useDrafts(b){
 const [catalog,setCatalog]=useState({rows:[],status:'loading'})
 useEffect(()=>{
  const controller=new AbortController()
  fetch(import.meta.env.BASE_URL+'catalogue/categories.json',{signal:controller.signal})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(rows=>{if(!Array.isArray(rows))throw Error();setCatalog({rows,status:'ready'})})
   .catch(()=>{if(!controller.signal.aborted)setCatalog({rows:[],status:'unavailable'})})
  return ()=>controller.abort()
 },[])
 const data=useMemo(()=>buildIdeas(catalog.rows,b),[catalog.rows,b])
 return {data,status:catalog.status}
}
