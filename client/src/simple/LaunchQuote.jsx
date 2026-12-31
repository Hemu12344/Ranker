import {useState,useEffect} from 'react'
import {CheckCircle2,ReceiptText} from 'lucide-react'
import api from '../src/services/api'
import {labels} from './copy.mjs'
import './launchQuote.css'

const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value/100)
const date=value=>new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})

export default function LaunchQuote({business,session,revision,language,disabled,blocked}){
  const t=labels(language)
  const [options,setOptions]=useState([])
  const [address,select]=useState('')
  const [quote,setQuote]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [expired,setExpired]=useState(false)
  const [simulate,enable]=useState(false)
  const [open,setOpen]=useState(false)
  const path='/presence/manage/'+business+'/launch-quote'
  useEffect(()=>{
    if(!quote)return
    const timer=setTimeout(()=>setExpired(true),Math.max(0,Date.parse(quote.expiresAt)-Date.now()))
    return ()=>clearTimeout(timer)
  },[quote])
  async function send(action){
    if(busy||disabled)return
    if(action==='approve'&&!confirm([t.qConsent,quote.address,money(quote.year.totalMinor)].join(' · ')))return
    if(action==='rehearse'&&!confirm([t.qStart,quote.address,money(quote.year.totalMinor),t.qSandbox].join(' · ')))return
    if(action==='cancel'&&!confirm(t.qCancelAsk))return
    setError(false)
    setBusy(true)
    try{
      const config={expectedSession:session,timeout:12000}
      const {data}=action==='load'?await api.get(path,config):
        await api.post(path,action==='quote'?{action,address,revision}:{action,revision,id:quote.id,approved:true},config)
      if(action==='load'){
        if(data.revision!==revision)throw Error('Draft changed')
        enable(data.rehearsalEnabled)
        setOptions(data.addresses)
        select(data.quote?.address||data.addresses[0])
      }
      setExpired(false)
      setQuote(data.quote?.state==='cancelled'?null:data.quote)
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  const approved=quote?.state==='approved'
  return <section className="gs-quote">
    <button type="button" aria-expanded={open} disabled={busy||disabled} onClick={()=>{
      setOpen(!open)
      if(!open)send('load')
    }}><ReceiptText size={18}/>{t.qTitle}</button>
    {open&&<div>
      <p>{t.qSandbox}</p>
      {busy?<p role="status">{t.loading}</p>:error||expired?<><p role="alert">{t.qRefresh}</p>
        <button type="button" onClick={()=>send('load')}>{t.refresh}</button></>:quote?<div>
        <div className="gq-total"><small>{t.qYear} · {quote.store?t.storeChoice:t.leadChoice}</small>
          <strong>{money(quote.year.totalMinor)}</strong><span>{quote.address}</span></div>
        <p>{t.q_hosting} · {money(quote.year.lines.hosting/12)} {t.qMonthEquivalent}</p>
        <dl>{Object.entries(quote.year.lines).map(([key,amount])=>
          <div key={key}><dt>{t['q_'+key]}</dt><dd>{money(amount)}</dd></div>)}
          <div><dt>{t.qTax} · {quote.taxBps/100}%</dt><dd>{money(quote.year.taxMinor)}</dd></div>
          <div><dt>{t.qYear}</dt><dd>{money(quote.year.totalMinor)}</dd></div>
        </dl>
        <p><b>{t.qRenew} · {money(quote.renewal.totalMinor)}</b></p>
        <p>{t.qTerms} {quote.custom&&t.qRights}</p>
        <p>{t.qExpiry} {date(quote.expiresAt)} · v{quote.revision}</p>
        {approved?<p role="status" className="gq-status"><CheckCircle2 size={18}/>{t.qDone}</p>:
          <button type="button" className="gq-approve" disabled={disabled} onClick={()=>send('approve')}>{t.qApprove}</button>}
        {approved&&!blocked&&simulate&&(quote.rehearsal?<section className="gq-receipt" role="status">
          <strong>{t.qReceipt}</strong>
          <ul>{quote.rehearsal.steps.map(step=><li key={step}><CheckCircle2 size={16}/>{t['test_'+step]}</li>)}</ul>
          <small>#{quote.rehearsal.receipt.slice(0,8)} · {date(quote.rehearsal.expiresAt)}</small>
        </section>:<button type="button" className="gq-approve" disabled={disabled} onClick={()=>send('rehearse')}>{t.qStart}</button>)}
        <button type="button" disabled={disabled} onClick={()=>send('cancel')}>{t.qCancel}</button>
      </div>:<>
        <label>{t.qPick}
          <select value={address} onChange={e=>select(e.target.value)} disabled={disabled}>
            {options.map((v,i)=><option key={v} value={v}>{i?v:t.qShared}</option>)}
          </select>
        </label>
        <button type="button" disabled={disabled||!address} onClick={()=>send('quote')}>{t.qView}</button>
      </>}
    </div>}
  </section>
}
