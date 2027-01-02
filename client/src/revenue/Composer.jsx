import {useState} from 'react'
import {Plus,Trash2,Sparkles} from 'lucide-react'
import api from '../src/services/api'
import {after,money,parseList,review} from './quote.mjs'

const blank=()=>({quantity:'1',description:'',price:''})
export default function Composer({session,data,t,leadId,path,busy,run,showPlans,save}){
 const [lines,edit]=useState([blank()]),[text,write]=useState(''),[notice,say]=useState('')
 const [source,set]=useState('Offline'),[until,end]=useState(after(data.day,7)),[next,date]=useState(after(data.day,1))
 const [request,reset]=useState(()=>crypto.randomUUID())
 const [reading,check]=useState(false)
 const {items,total,valid}=review(lines)
 const change=rows=>{edit(rows);check(false);reset(crypto.randomUUID())}
 const replace=rows=>{
  if(lines.some(l=>l.description||l.price)&&!confirm('Replace the items in this draft?'))return
  change(rows)
  say(t('Check every price and quantity below.','नीचे दाम और संख्या जाँचें।','Daam aur quantity check karein.'))
 }
 function patch(i,field,value){
  change(lines.map((l,j)=>i===j?{...l,[field]:value}:l))
 }
 function organize(){
  const rows=parseList(text)
  if(rows)replace(rows)
  else say('Use one line per item, like 2 x Design @ 750. Up to 12 lines.')
 }
 function assist(){
  if(!confirm('Send only this note to '+data.assistant.provider+' for 1 setup credit? Remove any customer details or private information first.'))return
  run(async()=>{
   const {data:result}=await api.post(path+'/assist',{text,approval:{...data.assistant,consent:true}},{expectedSession:session})
   replace(result.items)
  })
 }
 const full=data.used>=data.plans.find(p=>p.id===data.plan).max
 return <form className="qd-compose" onSubmit={e=>{
  e.preventDefault()
  if(!valid||busy)return
  if(!reading){check(true);return}
  if(!full)save({request,source,validUntil:until,nextDate:next,items,...(leadId?{leadId}:{})})
 }}>
 <h3>{reading?t('Review your quote','भाव देखें','Quote check karein'):t('New quote','नया भाव','Naya quote')}</h3>
 {!reading?<><details><summary>{t('Paste a list of items','सामान की सूची पेस्ट करें','List paste karein')}</summary>
 <p>One item per line. Leave out names, phone numbers and private details.</p>
 <textarea value={text} onChange={e=>write(e.target.value)} rows="3" maxLength={460} aria-label="Item list" placeholder="2 x Design @ 750"/>
 <div className="qd-row"><button type="button" onClick={organize}>Fill items · free</button>
 {data.assistant&&<button type="button" disabled={busy||text.trim().length<3} onClick={assist}><Sparkles size={15}/> Organize with AI · 1 credit</button>}</div>
 <p role="status">{notice}</p></details>
 {lines.map((line,i)=><div key={i} className="qd-item">
 <label>{t('Product or work','सामान या काम','Samaan ya kaam')} {i+1}
 <input required maxLength={90} value={line.description} onChange={e=>patch(i,'description',e.target.value)}/></label>
 <div className="qd-row"><label>{t('Qty','संख्या','Qty')}<input inputMode="numeric" required maxLength={4} value={line.quantity} onChange={e=>patch(i,'quantity',e.target.value)}/></label>
 <label>{t('Unit price','प्रति इकाई दाम','Ek ka daam')} ₹<input required inputMode="decimal" maxLength={14} value={line.price} onChange={e=>patch(i,'price',e.target.value)}/></label>
 {lines.length>1&&<button aria-label={'Remove item '+(i+1)} type="button" onClick={()=>change(lines.filter((_,j)=>i!==j))}><Trash2 size={17}/></button>}</div>
 </div>)}
 {lines.length<12&&<button type="button" onClick={()=>change([...lines,blank()])}><Plus size={16}/>{t('Add item','और जोड़ें','Aur jodein')}</button>}
 {!leadId&&<label>{t('Where did they find you?','ग्राहक कहाँ से आया?','Customer kahan se aaya?')}<select value={source} onChange={e=>{set(e.target.value);change(lines)}}>{['Offline','Referral','Website','WhatsApp','Instagram','Google Business Profile','Other'].map(x=><option key={x}>{x}</option>)}</select></label>}
 <div className="qd-dates"><label>{t('Valid until','कब तक मान्य','Valid till')}<input required type="date" min={data.day} max={after(data.day,90)} value={until} onChange={e=>{end(e.target.value);if(next>e.target.value)date(e.target.value);change(lines)}}/></label>
 <label>{t('Follow up','याद दिलाएँ','Follow up')}<input required type="date" min={data.day} max={until} value={next} onChange={e=>{date(e.target.value);change(lines)}}/></label></div>
 <small>{t('Up to ₹10 lakh per quote. Quantity 1–1,000. No private data.','अधिकतम ₹10 लाख। संख्या 1 से 1,000। निजी जानकारी न लिखें।','Max ₹10 lakh. Qty 1–1,000. Private details na likhein.')}</small></>:
 <>{items.map((i,j)=><p className="qd-between" key={j}><span>{i.description} · {i.quantity} × {money(i.unitMinor)}</span><b>{money(i.quantity*i.unitMinor)}</b></p>)}
 <p>{leadId?'CRM':source} · Valid until {until} · Follow up {next}</p>
 <p>{t('Private draft only. Nothing will be sent.','सिर्फ़ आपके लिए। ग्राहक को कुछ नहीं भेजा जाएगा।','Sirf aapke liye. Customer ko kuch nahi bheja jayega.')}</p></>}
 <div className="qd-between"><strong>{t('Total','कुल','Total')}</strong><h3>{money(total)}</h3></div>
 {full&&<p>All saved quotes used this month. You can still review a draft or manage existing quotes.</p>}
 <div className="qd-row">{reading&&<button type="button" onClick={()=>check(false)}>{t('Edit','बदलें','Edit')}</button>}
 {reading&&full?<button type="button" onClick={showPlans}>Compare plans</button>:<button className="qd-go" type="submit" disabled={busy||!valid}>{reading?t('Save quote','सेव करें','Save karein'):t('Review quote','भाव जाँचें','Review karein')}</button>}</div>
 </form>
}
