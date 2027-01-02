import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUpRight,FileText,Plus,RefreshCw,X} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {money,translate} from './quote.mjs'
import Composer from './Composer'
import PlanFit from './PlanFit'
import Quote from './Quote'
import './desk.css'

function Totals({totals,t}){
 return <div className="qd-stats">
 <div><small>{t('To collect','लेना बाकी','Lena baaki')}</small><strong>{money(totals.awaiting)}</strong></div>
 <div><small>{t('Net this month','इस माह मिले','Is maheene mile')}</small><strong>{money(totals.received-totals.returned)}</strong></div>
 <div><small>{t('Due to review','आज देखें','Aaj dekhein')}</small><strong>{totals.due}</strong></div>
 </div>
}
function Sources({data,t}){
 if(!data.channels.length)return null
 return <details className="qd-insight"><summary>{t('Payments by source','कहाँ से कितनी रकम मिली','Kahan se kitna mila')}</summary>
 {data.channels.map(c=><div key={c.source}>
 <div className="qd-between"><strong>{c.source}</strong><b>{money(c.net)}</b></div>
 <small>{money(c.received)} {t('received','मिले','mile')} · {money(c.returned)} {t('returned','लौटाए','lautaye')}</small>
 </div>)}
 <p>{t('Check the cost of each channel before spending more. These amounts exclude marketing costs.','खर्च बढ़ाने से पहले हर स्रोत की लागत देखें। यहाँ प्रचार का खर्च नहीं घटाया है।','Aur kharch karne se pehle har channel ki cost dekhein. Marketing cost nahi ghataai hai.')}</p></details>
}
function Desk({name,business,language,leadId,close,updateHome}){
 const t=translate(language)
 const [session]=useState(()=>localStorage.getItem('rankai_token'))
 const path='/presence/manage/'+business+'/estimates'
 const modal=useRef(null),body=useRef(null),print=useRef(null)
 const [data,set]=useState(),[view,filter]=useState('focus'),[page,go]=useState(1)
 const [tab,open]=useState('quotes'),[busy,lock]=useState(true),[error,fail]=useState(''),[note,say]=useState('')
 useEffect(()=>{
  const dialog=modal.current
  dialog.showModal()
  const ctrl=new AbortController()
  api.get(path,{expectedSession:session,signal:ctrl.signal,params:{leadId}}).then(r=>{
   if(!ctrl.signal.aborted){set(r.data);updateHome(r.data)}
  }).catch(()=>{if(!ctrl.signal.aborted)fail('Quotes unavailable. Check workspace access and reopen.')})
   .finally(()=>{if(!ctrl.signal.aborted)lock(false)})
  return ()=>{ctrl.abort();dialog.close()}
 },[path,session,leadId,updateHome])
 function reset(next){
  open(next);say('');fail('');body.current?.scrollTo(0,0)
 }
 async function run(task){
  if(busy)return
  lock(true);fail('');say('')
  try{await task()}
  catch(e){
   const status=e.response?.status
   fail(({400:'Check the amounts, details and dates. Remove any private details.',409:'This record or customer changed. Refresh before trying again.',429:'Check the monthly allowance or try again in a minute.',503:'Service unavailable. You can still enter the items yourself.'})[status]||'Could not confirm this action. Refresh and check the history before retrying.')
  }finally{lock(false)}
 }
 async function reload(next=view,n=1){
  const r=await api.get(path,{expectedSession:session,params:{view:next,page:n,leadId}})
  if(!r.data.rows.length&&n>1)return reload(next,n-1)
  set(r.data);updateHome(r.data);go(n);filter(next);reset('quotes')
 }
 async function save(fields){
  await api.post(path,fields,{expectedSession:session})
  await reload('open')
  say(t('Quote saved privately.','भाव सेव हो गया।','Quote save ho gaya.'))
 }
 function modify(body){
  run(async()=>{
   await api.post(path+'/change',body,{expectedSession:session})
   if(body.action==='declined')await reload('declined')
   else if(['returned','reopen'].includes(body.action))await reload('open')
   else {
    const row=data.rows.find(r=>r._id===body.id)
    if(body.action==='received'&&row.totalMinor===row.receivedMinor+body.amountMinor)await reload('paid')
    else await reload(view,page)
   }
   say(t('Updated. No message sent.','सेव हो गया। कोई संदेश नहीं भेजा।','Save ho gaya. Message nahi bheja.'))
  })
 }
 function share(row,text,mode){
  run(async()=>{
   await api.post(path+'/check',{id:row._id,revision:row.revision},{expectedSession:session})
   if(!modal.current?.open||!sameSession(session,localStorage.getItem('rankai_token')))return
   if(mode==='copy'){
    try{await navigator.clipboard.writeText(text);say('Copied. Nothing was sent.')}
    catch{fail('Clipboard unavailable. Select the preview text to copy.')}
   }else{
    print.current.textContent=text
    try{window.print()}finally{print.current.textContent=''}
   }
  })
 }
 const tabs=[['quotes',t('Quotes','भाव','Quotes')],['new',t('New quote','नया भाव','Naya quote')],['plans',t('Plan help','प्लान मदद','Plan help')]]
 const views=[['focus',t('Next','अगला','Agla')],['due',t('Due','आज','Aaj')],['open',t('Open','खुले','Open')],['paid',t('Paid','चुकाए','Paid')],['declined',t('Declined','अस्वीकृत','Declined')],['all',t('All','सभी','Sab')]]
 return createPortal(<dialog className="qd qd-modal" ref={modal} aria-label="Quotes and collections" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <pre className="qd-print" ref={print}/>
 <div className="qd-top"><div className="qd-between"><div><small>{name}</small><h2>{t('Quotes & payments','भाव और भुगतान','Quotes aur payment')}</h2></div><button aria-label="Close quotes" disabled={busy} onClick={close}><X size={20}/></button></div>
 {data&&<nav>{tabs.map(([key,label])=><button key={key} disabled={busy} aria-pressed={key===tab} onClick={()=>reset(key)}>{key==='new'&&<Plus size={15}/>}{label}</button>)}</nav>}</div>
 {error&&<div className="qd-alert" role="alert">{error}</div>}
 {note&&<div className="qd-alert" role="status">{note}</div>}
 <div ref={body} className="qd-body">
 {!data&&busy&&<p role="status">Loading quotes…</p>}
 {data&&<fieldset disabled={busy} aria-busy={busy}>
 {tab==='quotes'&&<>
 <Totals totals={data.totals} t={t}/>
 <p>{t('Manual entries for this business. Net is receipts less refunds, this month in IST.','यहाँ आप खुद लेनदेन दर्ज करते हैं। इस माह की रकम में रिफ़ंड घटाए हैं।','Khud likhi hui payments, is maheene ke refunds ghata kar.')}</p>
 <Sources data={data} t={t}/>
 <div className="qd-between"><label>{leadId?'CRM · ':''}{t('Show','देखें','Dekhein')}<select value={view} onChange={e=>run(()=>reload(e.target.value))}>{views.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <button aria-label="Refresh quotes" onClick={()=>run(()=>reload(view,page))}><RefreshCw size={17}/></button></div>
 {!data.rows.length&&<div className="qd-zero"><FileText size={26}/><h3>{t('No quotes here yet','यहाँ कोई भाव नहीं है','Abhi koi quote nahi hai')}</h3>
 <p>{t('Add your work and price. Review the total before you share.','काम और दाम लिखें। भेजने से पहले कुल जाँचें।','Kaam aur daam likhein. Bhejne se pehle total dekhein.')}</p>
 <button className="qd-go" onClick={()=>reset('new')}>{t('Create quote','भाव बनाएँ','Quote banayein')}</button></div>}
 {data.rows.map(row=><Quote key={row._id+':'+row.revision} {...{row,name,t,language,busy,modify,share}} day={data.day}/>)}
 <div className="qd-row">{view==='focus'&&data.more?<button onClick={()=>run(()=>reload('open'))}>View open quotes</button>:<>
 {page>1&&<button onClick={()=>run(()=>reload(view,page-1))}>Previous</button>}
 {data.more&&<button onClick={()=>run(()=>reload(view,page+1))}>Next page</button>}</>}</div>
 </>}
 <div hidden={tab!=='new'}><Composer key={data.used} {...{data,session,t,leadId,path,busy,run}} save={fields=>run(()=>save(fields))} showPlans={()=>reset('plans')}/></div>
 {tab==='plans'&&<PlanFit {...{data,session,t,language}}/>}
 </fieldset>}
 </div></dialog>,document.body)
}

export default function DealDesk({name,business,language,leadId,compact=false}){
 const [show,open]=useState(false),[summary,update]=useState(null)
 const t=translate(language)
 const launch=<button type="button" className="qd-launch" aria-haspopup="dialog" onClick={()=>open(true)}>{t('Open quotes','भाव देखें','Quotes dekhein')}<ArrowUpRight size={16}/></button>
 return <>{compact?launch:<section className="qd qd-home">
 <div className="qd-between"><div><small>{t('Direct sales','सीधी बिक्री','Seedhi sale')}</small>
 <h2>{t('Quotes & payments','भाव और भुगतान','Quotes aur payment')}</h2></div>{launch}</div>
 {summary?<Totals totals={summary.totals} t={t}/>:<p>{t('Quote a price, follow up and keep track of what’s owed.','दाम भेजें, अगली बातचीत तय करें और बकाया देखें।','Daam batayein, agli baat tay karein aur baaki rakam dekhein.')}</p>}</section>}
 {show&&<Desk {...{name,business,language,leadId}} close={()=>open(false)} updateHome={update}/>}</>
}
