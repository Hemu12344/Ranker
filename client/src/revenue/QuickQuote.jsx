import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,ReceiptText,ChevronDown} from 'lucide-react'
import {money,review,translate} from './quote.mjs'
import {sensitive} from '../simple/entryDraft.mjs'
import './quick.css'

// No identity capture, storage, analytics or AI calls for a visitor's quote.
export default function QuickQuote({language,to}){
 const t=translate(language)
 const [item,edit]=useState({description:'',quantity:'1',price:''})
 const [notice,say]=useState('')
 const field=key=>({value:item[key],onChange:e=>{edit({...item,[key]:e.target.value});say('')}})
 const {valid,total,items}=review([item])
 const ready=valid&&!sensitive(item.description)
 const text=ready?[t('Estimate','अनुमान','Estimate'),items[0].description,
 items[0].quantity+' × '+money(items[0].unitMinor),t('Total','कुल','Total')+' '+money(total)].join('\n'):''
 async function copy(){
  try{
   await navigator.clipboard.writeText(text)
   say(t('Copied. You choose who gets it.','कॉपी हो गया। आप तय करें किसे भेजना है।','Copy ho gaya. Aap khud share karein.'))
  }catch{say(t('Select and copy the quote above.','ऊपर का भाव चुनकर कॉपी करें।','Upar ka quote select karke copy karein.'))}
 }
 return <details className="gq-free"><summary><ReceiptText size={23}/>
 <strong>{t('Make a free quote','मुफ़्त में भाव बनाएँ','Free mein quote banayein')}</strong>
 <span>{t('No sign-up','बिना साइनअप','Bina signup')}</span><ChevronDown size={18}/></summary>
 <div className="gq-work">
 <div><p>{t('Try your own prices. Leave out personal details. Nothing is saved.','अपना दाम आज़माएँ। निजी जानकारी न डालें। यह सेव नहीं होगा।','Apna daam daalein. Private details na likhein. Yeh save nahi hoga.')}</p>
 <label>{t('Product or service','सामान या सेवा','Samaan ya service')}<input {...field('description')} maxLength={90} autoComplete="off" /></label>
 <div><label>{t('Quantity','संख्या','Quantity')}<input {...field('quantity')} maxLength={4} inputMode="numeric"/></label>
 <label>{t('Unit price ₹','प्रति इकाई दाम ₹','Ek ka daam ₹')}<input {...field('price')} maxLength={14} inputMode="decimal"/></label></div>
 {!ready&&item.price&&<p>{t('Check the item, quantity (1–1,000) and total (up to ₹10 lakh).','सामान, संख्या (1–1,000) और कुल (₹10 लाख तक) जाँचें।','Item, quantity (1–1,000) aur total (₹10 lakh tak) dekhein.')}</p>}
 </div>
 <div className="gq-note"><pre aria-live="polite">{text||t('Your quote will appear here','आपका भाव यहाँ दिखेगा','Aapka quote yahan dikhega')}</pre>
 <button type="button" disabled={!ready} onClick={copy}>{t('Copy quote','भाव कॉपी करें','Quote copy karein')}</button>
 {notice&&<p role="status">{notice}</p>}
 <Link to={to}>{t('Explore follow-ups and payment tracking','बातचीत और भुगतान का हिसाब रखें','Follow-ups aur payments ka hisaab rakhein')} <ArrowRight size={17}/></Link>
 </div></div></details>
}
