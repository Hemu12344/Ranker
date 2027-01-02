import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {CheckCircle2} from 'lucide-react'
import api from '../src/services/api'
import {money,planFit} from './quote.mjs'

const path='/subscriptions/plan-question'
const topics={estimate:'Quotes & follow-ups',setup:'Account setup',launch:'Launch my business',billing:'Billing'}
function Help({target,session,t,language}){
 const [topic,choose]=useState('estimate'),[info,set]=useState(),[failed,fail]=useState(false),[busy,lock]=useState(false)
 const [version,refresh]=useState(0)
 const [lang,change]=useState(['hi','hinglish'].includes(language)?language:'en')
 useEffect(()=>{
  const ctrl=new AbortController()
  api.get(path,{signal:ctrl.signal,expectedSession:session}).then(r=>{
   if(!ctrl.signal.aborted){set(r.data);fail(false)}
  }).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
  return ()=>ctrl.abort()
 },[version,session])
 const row=info?.row
 async function submit(){
  const ask={action:'ask',target,language:lang,topic,consent:true,revision:0}
  if(!confirm(row?'Remove your request and any reply?':info.sandbox?'Save a test request in this private demo?':'Share your plan, selected topic and language with Growbhaya for an in-app reply?'))return
  lock(true)
  try{
   await api.post(path,row?{action:'withdraw',revision:row.revision}:ask,{expectedSession:session})
   set(null);refresh(v=>v+1)
  }catch{fail(true)}
  finally{lock(false)}
 }
 if(failed)return <button onClick={()=>refresh(v=>v+1)}>Reload plan help</button>
 if(!info)return <p>Checking requests…</p>
 return <div className="qd-help"><h3>{t('Want help deciding?','प्लान चुनने में मदद चाहिए?','Plan chunne mein help chahiye?')}</h3>
 {info.sandbox&&<p>Practice only. No live support or billing here.</p>}
 {row?<><p role="status">{topics[row.topic]} · {row.status==='waiting'?t('Awaiting reply','जवाब का इंतज़ार','Jawab ka intezaar'):'Growbhaya'}</p>
 {row.answer&&<blockquote>{row.answer}</blockquote>}
 <div className="qd-row"><button onClick={()=>refresh(v=>v+1)}>Check reply</button><button disabled={busy} onClick={submit}>{row.answer?'Clear request':'Withdraw request'}</button></div></>:
 <><div className="qd-dates"><label>Topic<select value={topic} onChange={e=>choose(e.target.value)}>{Object.entries(topics).map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>
 <label>Reply in<select value={lang} onChange={e=>change(e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option></select></label></div>
 <p>{t('Share the plan, topic and language for an in-app reply. No customer details or charges.','प्लान, विषय और भाषा भेजें। जवाब यहीं मिलेगा। कोई शुल्क नहीं।','Plan, topic aur language share karein. Reply yahin aayega. Free hai.')}</p>
 <button disabled={busy} onClick={submit}>{info.sandbox?'Try plan help':t('Ask Growbhaya','मदद माँगें','Help lein')}</button></>}
 <small>Available here for 30 days or until removed.</small></div>
}
export default function PlanFit({data,session,t,language}){
 const [need,type]=useState(String(data.used+1)),[margin,change]=useState('')
 const fit=planFit(data,need,margin)
 const current=data.plans.find(p=>p.id===data.plan)
 return <div>
 <h3>{t('Which plan fits?','कौन सा प्लान सही है?','Kaunsa plan sahi hai?')}</h3>
 <p>{current.name} · {data.used} / {current.max} quotes saved across your workspace this calendar month (IST).</p>
 <div className="qd-dates"><label>{t('Quotes per month','हर महीने कितने भाव','Har month quotes')}<input inputMode="numeric" maxLength={6} value={need} onChange={e=>type(e.target.value)}/></label>
 <label>{t('Profit per sale ₹ (optional)','प्रति बिक्री बचत ₹ (वैकल्पिक)','Har sale ka profit ₹ (optional)')}<input inputMode="decimal" value={margin} onChange={e=>change(e.target.value)} maxLength={10}/></label></div>
 {fit?<>{fit.covered&&<p className="qd-save"><CheckCircle2 size={18}/> {t('Your current plan covers this volume.','मौजूदा प्लान इतना काम कर सकता है।','Abhi ka plan kaafi hai.')}</p>}
 {fit.target?<div className="qd-offer"><small>{t('Lowest paid plan for this quote volume','इस ज़रूरत के लिए सबसे किफ़ायती पेड प्लान','Is volume ke liye lowest paid plan')}</small>
 <div className="qd-between"><h3>{fit.target.name}</h3><strong>{fit.target.price?money(fit.target.price)+' / 30 days':'Custom'}</strong></div>
 <p>{fit.target.max} saved quotes per calendar month</p>
 {fit.breakEven&&<p><b>{fit.breakEven}</b> extra {fit.breakEven===1?'sale':'sales'} at your stated profit would cover the fee. Earnings vary.</p>}
 {!data.rehearsal&&<Link className="qd-go" to="/dashboard/subscription">See subscription terms</Link>}</div>:<p>Ask about a higher limit before paying.</p>}
 <Help target={fit.target?.id||'enterprise'} {...{session,language,t}}/></>:<p>Enter at least one quote.</p>}
 </div>
}
