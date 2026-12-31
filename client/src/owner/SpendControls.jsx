import {useState} from 'react'
import {Wallet} from 'lucide-react'
import api from '../src/services/api'

const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100)
export default function SpendControls({data,refresh}) {
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  async function save(row,review=false){
    if(busy)return
    const {provider,revision,paused}=row
    const action=review?'Reconcile':paused?'Resume':'Pause'
    const used=review?window.prompt('Confirmed cost in paise from the provider statement. Enter 0 only for a confirmed free attempt.'):'0'
    if(used===null)return
    if(!/^\d{1,10}$/.test(used)||Number(used)>1e9)return notify('Enter a whole number of paise.')
    const reason=window.prompt(action+' '+provider+' · '+(review?money(Number(used)):'all enrolled workspaces')+
      '. Enter a reason or invoice reference (8–300 characters).')
    if(reason===null)return
    if(reason.trim().length<8||reason.length>300)return notify('Enter a reason of 8–300 characters.')
    if(!window.confirm(action+' '+provider+'? This decision will be logged.'))return
    lock(true)
    try{
      if(review)await api.post('/platform/ai-spend/review',{id:row._id,used:Number(used),reason})
      else await api.patch('/platform/ai-spend',{provider,revision,paused:!paused,reason})
      notify('Decision recorded.')
    }catch{notify('Unable to confirm. Check the latest balances before retrying.')}
    finally{refresh();lock(false)}
  }
  return <section className="surfaceV ops-controls">
    <h2><Wallet/>AI budgets · {data.period}</h2>
    <p>Enrolled workspaces · UTC month · estimated costs from configured rates. Held amounts count toward the cap.</p>
    {message&&<p role="status">{message}</p>}
    {data.providers.map(row=><div className="ops-control" key={row.provider}>
      <div><strong>{row.provider} · {row.calls} calls</strong>
        <small>{money(row.used)} used · {money(row.held)} held · {money(row.limit)} limit</small>
        <small>{row.tokens.toLocaleString()} / {row.tokenLimit.toLocaleString()} tokens including reservations</small>
      </div>
      <span>{row.paused?'Paused':row.limit?'Metered':'No funding'}</span>
      <button type="button" disabled={busy} onClick={()=>save(row)}>{row.paused?'Resume':'Pause'}</button>
    </div>)}
    {!!data.holds.length&&<details><summary>Review unresolved costs · oldest 25</summary>
      {data.holds.map(row=><div key={row._id} className="ops-control">
        <div><strong>{row.provider} · {row.model}</strong><small>{new Date(row.createdAt).toLocaleString()} · {row.workspace}</small></div>
        <span>{money(row.reserve)}</span>
        <button type="button" disabled={busy} onClick={()=>save(row,true)}>Review</button>
      </div>)}
    </details>}
  </section>
}
