import {useState} from 'react'
import {Copy,Printer} from 'lucide-react'
import {after,displayDate,money,paise,quoteText} from './quote.mjs'

function Ledger({row,change,t,busy}){
 const [kind,set]=useState(''),[amount,type]=useState('')
 const max=kind==='returned'?row.receivedMinor:row.totalMinor-row.receivedMinor
 const value=paise(amount)
 function start(k){set(k);type('')}
 const adding=kind==='received'
 return kind?<div className="qd-help"><label>{adding?t('Money received ₹','मिली रकम ₹','Mile ₹'):t('Money returned ₹','लौटाई रकम ₹','Wapas diye ₹')} · Max {money(max)}
 <input inputMode="decimal" autoComplete="off" maxLength={12} value={amount} onChange={e=>type(e.target.value)}/></label>
 <p>{t('Record only money that already changed hands. This entry moves no funds.','सिर्फ़ हो चुका लेनदेन दर्ज करें। यहाँ पैसे ट्रांसफ़र नहीं होते।','Sirf jo payment ho chuki hai use likhein. Yahan paise transfer nahi hote.')}</p>
 <div className="qd-row"><button onClick={()=>set('')}>Cancel</button>
 <button disabled={!value||value>max||busy} className="qd-go" onClick={()=>{
  if(confirm((adding?'Already received ':'Already returned ')+money(value)+'? Save this manual entry?'))change(kind,{amountMinor:value,confirmed:true})
 }}>{t('Confirm entry','दर्ज करें','Confirm karein')}</button></div></div>:<div className="qd-row">
 {row.stage==='accepted'&&<button className="qd-go" onClick={()=>start('received')}>{t('Record payment','भुगतान दर्ज करें','Payment likhein')}</button>}
 {row.receivedMinor>0&&<button onClick={()=>start('returned')}>{t('Record refund','रिफ़ंड दर्ज करें','Refund likhein')}</button>}</div>
}
export default function Quote({row,name,day,t,language,modify,share,busy}){
 const [date,when]=useState(''),[review,set]=useState(false)
 const {stage,validUntil,nextDate,receivedMinor,totalMinor}=row
 const won=['accepted','paid'].includes(stage)
 const expired=!won&&validUntil<day
 const active=!['paid','declined'].includes(stage)
 const blocked=expired||row.blocked
 const max=won?after(day,90):validUntil
 const change=(action,fields)=>modify({action,id:row._id,revision:row.revision,...fields})
 const due=nextDate<=day
 const tip=row.blocked?t('Contact paused. Check the customer record.','संपर्क बंद है। ग्राहक रिकॉर्ड देखें।','Contact band hai. Customer record dekhein.'):
 expired?t('Expired. Agree on a new price before making a fresh quote.','समय समाप्त। नया भाव तय करें।','Time khatam. Naya daam tay karein.'):
 stage==='draft'?t('Review and share when ready.','जाँचकर भेजें।','Check karke share karein.'):
 !due?t('Next follow-up','अगली बातचीत','Agli baat')+' · '+displayDate(nextDate):
 stage==='sent'?t('Ask if the price and timing work.','दाम और समय की पुष्टि करें।','Daam aur time confirm karein.'):
 t('Check the outstanding balance with your customer.','ग्राहक से बकाया की पुष्टि करें।','Customer se baaki rakam check karein.')
 const text=quoteText(name,row,language)
 return <article className="qd-quote">
 <div className="qd-between"><small>#{row._id.slice(-6).toUpperCase()} · {row.source}</small><span className="qd-pill">{stage}</span></div>
 <div className="qd-between"><strong>{row.items[0].description}{row.items.length>1?' + '+(row.items.length-1):''}</strong><b>{money(totalMinor)}</b></div>
 {won&&<p>{money(receivedMinor)} {t('received','मिले','mile')} · <strong>{money(totalMinor-receivedMinor)} {t('left','बाकी','baaki')}</strong></p>}
 {active&&<p className="qd-tip">{tip}</p>}
 {!blocked&&stage!=='declined'&&<button onClick={()=>set(!review)} aria-expanded={review}>{review?t('Hide preview','छिपाएँ','Hide'):t('Preview & share','देखें और शेयर करें','Dekhein aur share karein')}</button>}
 {review&&<div><pre>{text}</pre>
 <small>Estimate only. Confirm you have permission to share. Sharing won’t update its status.</small>
 <div className="qd-row"><button onClick={()=>share(row,text,'copy')}><Copy size={15}/>Copy</button><button onClick={()=>share(row,text,'print')}><Printer size={15}/> Print / PDF</button></div></div>}
 <div className="qd-row">
 {stage==='draft'&&!blocked&&<button className="qd-go" onClick={()=>change('sent')}>{t('Mark sent','भेज दिया','Bhej diya')}</button>}
 {stage==='sent'&&!expired&&<button className="qd-go" onClick={()=>change('accepted')}>{t('Mark accepted','मंज़ूर हुआ','Manzoor hua')}</button>}
 {stage==='declined'&&!blocked&&<button onClick={()=>change('reopen')}>Reopen</button>}</div>
 {won&&<Ledger {...{row,t,change,busy}}/>}
 <details><summary>{t('Items & history','विवरण और हिसाब','Details aur history')}</summary>
 {row.items.map((i,j)=><p key={j}>{i.description} · {i.quantity} × {money(i.unitMinor)}</p>)}
 <small>Valid until {displayDate(validUntil)}</small>
 {row.journal.map((j,i)=><p key={i}>{new Date(j.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})} · {j.event} {j.amountMinor?money(j.amountMinor):''}</p>)}</details>
 {active&&!blocked&&<details><summary>{t('Set follow-up date','अगली तारीख़ चुनें','Agli date rakhein')}</summary><div className="qd-row">
 <label>Review on<input type="date" min={day} value={date} max={max} onChange={e=>when(e.target.value)}/></label>
 <button disabled={date<day||date>max} onClick={()=>change('later',{nextDate:date})}>Save date</button></div></details>}
 {active&&!receivedMinor&&<button className="qd-quiet" onClick={()=>{if(confirm('Close this quote as declined?'))change('declined')}}>{t('Close as declined','अस्वीकृत','Mana kar diya')}</button>}
 </article>
}
