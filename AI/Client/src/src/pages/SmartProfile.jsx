import {useEffect,useMemo,useState} from 'react'
import {norm,splitItems,buildIdeas} from './businessIdeas.mjs'
import './smartProfile.css'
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
 const data=useMemo(()=>buildIdeas(catalog.rows,b),[catalog.rows,b.name,b.category,b.city,b.area,b.services,b.products])
 return {data,status:catalog.status}
}
export function DraftPanel({business:b,setBusiness,ai,field}){
 const data=ai.data
 const config={
  category:['Matching categories',data.categories,false],
  description:['Suggested description',data.description?[data.description]:[],false],
  services:['Related category terms',data.related,true],
  products:['Related category terms',data.related,true],
  targetAudience:['Suggested audience',data.audiences,false],
  keywords:['Suggested local search phrases',data.keywords,true]
 }
 const [title,items,multi]=config[field]
 const existing=splitItems(b[field])
 const apply=item=>{
  if(!multi&&b[field]&&norm(b[field])!==norm(item)&&field!=='category'&&!window.confirm('Replace the current text?'))return
  setBusiness(old=>({...old,[field]:multi?splitItems(old[field]+','+item).join(', '):item}))
 }
 const remaining=items.filter(v=>multi?!existing.some(x=>norm(x)===norm(v)):norm(b[field])!==norm(v))
 if(field==='category')return <div className="gv-inline gv-category">
  <div className="gv-inline-caption"><span className="gv-sparkle" aria-hidden="true">✦</span><strong>{title}</strong></div>
  {remaining.length?<div className="gv-chip-list" aria-label={title}>{remaining.map(item=><button type="button" key={item} onClick={()=>apply(item)}>{item}<span aria-hidden="true">+</span></button>)}</div>:<small role="status">{ai.status==='loading'?'Loading category catalogue…':ai.status==='unavailable'?'Catalogue unavailable. Type any category.':b.category||b.name?'No other matching categories. You can use your own.':'Type a business name or category.'}</small>}
  <a className="gv-source" href="https://github.com/openstreetmap/id-tagging-schema" target="_blank" rel="noreferrer">Category catalogue · iD contributors</a>
 </div>
 if(!remaining.length)return null
 return <div className={'gv-inline'+(field==='description'?' gv-draft':'')}>
  <div className="gv-inline-caption"><span className="gv-sparkle" aria-hidden="true">✦</span><strong>{title}</strong></div>
  {(field==='services'||field==='products')&&<small>Related terms only. Add what you actually offer.</small>}
  <div className="gv-chip-list">{remaining.map(item=><button type="button" key={item} onClick={()=>apply(item)}>{item}<span aria-hidden="true">+</span></button>)}</div>
 </div>
}
