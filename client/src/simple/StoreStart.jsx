import {useEffect,useState} from 'react'
import {PackagePlus} from 'lucide-react'
import api from '../src/services/api'
import {scheduleEffect} from '../scheduleEffect'
import {stockEntry} from './stockEntry.mjs'

// Draft catalogue labels never become purchasable until the owner supplies
// a price and quantity and confirms the exact product.
export default function StoreStart({business,session,names,manage,disabled,t}){
  const path='/presence/manage/'+business+'/products'
  const [version,reload]=useState(0)
  const [stock,setStock]=useState(null)
  const [name,choose]=useState('')
  const [price,charge]=useState('')
  const [quantity,count]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,say]=useState('')
  useEffect(()=>scheduleEffect(()=>{
    const controller=new AbortController()
    api.get(path,{expectedSession:session,signal:controller.signal})
      .then(({data})=>{if(!controller.signal.aborted)setStock({version,data})})
      .catch(()=>{if(!controller.signal.aborted)setStock({version,data:null})})
    return ()=>controller.abort()
  }),[path,session,version])
  const available=stock?.version===version?stock.data:undefined
  const locked=busy||disabled
  const refresh=()=>{say('');choose('');charge('');count('');reload(n=>n+1)}
  async function add(e){
    e.preventDefault()
    if(locked)return
    const entry=stockEntry(names,name,price,quantity)
    if(!entry)return say(t.stockError)
    if(!confirm([t.stockConfirm,name,'₹'+(entry.priceMinor/100).toFixed(2)+' × '+entry.stock].join(' · ')))return
    setBusy(true)
    try{
      await api.post(path,entry,{expectedSession:session})
      refresh()
    }catch{say(t.stockRetry)}
    finally{setBusy(false)}
  }
  return <section className="gs-inventory">
    <strong><PackagePlus size={18}/>{t.realStock}</strong>
    {available===undefined?<p role="status">{t.loading}</p>:!available?<p role="alert">{t.stockRetry}</p>:<>
      <p role="status">{available.data.some(row=>row.active&&row.stock>0)?t.stockReady:available.more?t.stockCheck:t.stockEmpty}</p>
      {!available.more&&<div>{names.filter(label=>!available.data.some(product=>
        product.name.toLowerCase()===label.toLowerCase())).map(label=>
        <button type="button" key={label} disabled={locked} aria-pressed={label===name}
          onClick={()=>{choose(label===name?'':label);charge('');count('');say('')}}>{label}</button>)}</div>}
      {name&&<form onSubmit={add}>
        <label>{t.stockPrice}<input required inputMode="decimal" value={price} maxLength={10} disabled={locked} onChange={e=>charge(e.target.value)}/></label>
        <label>{t.stockCount}<input required inputMode="numeric" value={quantity} maxLength={7} disabled={locked} onChange={e=>count(e.target.value)}/></label>
        <button disabled={locked}>{busy?t.loading:t.stockAdd}</button>
      </form>}
    </>}
    {error&&<p role="alert">{error}</p>}
    {(error||available===null)&&<button type="button" onClick={refresh} disabled={locked}>{t.refresh}</button>}
    <button type="button" onClick={manage} disabled={locked}>{t.manageProducts} →</button>
  </section>
}
