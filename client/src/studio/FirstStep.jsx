import {ArrowRight,ChevronDown,Globe2,ShoppingBag} from 'lucide-react'
import {Link,useSearchParams} from 'react-router-dom'
import HomeAgent from './HomeAgent'
import {studioLink} from './entry.mjs'
import './firstStep.css'

export default function FirstStep({language}){
 const [params,update]=useSearchParams()
 const lang=params.get('lang')
 const current=['en','hi','hinglish'].includes(lang)?lang:language
 const t=a=>a[current==='hi'?1:current==='hinglish'?2:0]
 return <section className="gf-first" lang={current==='hi'?'hi':'en'} aria-labelledby="gf-question">
  <div className="gf-heading">
   <label><Globe2 size={15}/>{current==='hi'?'हिन्दी':current==='en'?'English':'Hinglish'}<ChevronDown size={15}/>
    <select value={current} aria-label={t(['Choose language','भाषा चुनें','Language chunein'])} onChange={e=>{
     const next=new URLSearchParams(params);next.set('lang',e.target.value);update(next,{replace:true,preventScrollReset:true})
    }}><option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option></select>
   </label>
   <h2 id="gf-question">{t(['What would you like to','आप क्या','Aap kya'])} <em>{t(['build?','बनाना चाहेंगे?','banana chahte hain?'])}</em></h2>
  </div>
  <div className="gf-pair">
   <Link to={'/start-store?lang='+current} className="gf-store">
    <img src="/store-themes/fashion5.webp" alt="" fetchPriority="high"/>
    <div><ShoppingBag size={25}/><strong>{t(['Online store','ऑनलाइन दुकान','Online store'])}</strong>
    <span>{t(['List products and start selling.','प्रोडक्ट जोड़ें और बेचना शुरू करें।','Products jodein aur bechna shuru karein.'])}</span></div>
    <i><ArrowRight size={20}/></i>
   </Link>
   <Link to={studioLink(current,true)} className="gf-website">
    <img src="/studio/arch.webp" alt="" fetchPriority="high"/>
    <div><Globe2 size={25}/><strong>{t(['Website','वेबसाइट','Website'])}</strong>
    <span>{t(['Show your work and get enquiries.','अपना काम दिखाएँ और पूछताछ पाएँ।','Apna kaam dikhayein aur enquiries paayein.'])}</span></div>
    <i><ArrowRight size={20}/></i>
   </Link>
  </div>
  <HomeAgent t={t} language={current}/>
  <div className="gf-more">
   <Link onClick={()=>window.scrollTo({top:0,behavior:'instant'})} to={'/?start=web&lang='+current}>{t(['Grow an existing site','वेबसाइट की ग्रोथ','Website grow karein'])}<ArrowRight size={14}/></Link>
   <Link onClick={()=>window.scrollTo({top:0,behavior:'instant'})} to={'/?start=team&lang='+current}>{t(['Manage clients','क्लाइंट संभालें','Clients manage karein'])}<ArrowRight size={14}/></Link>
  </div>
 </section>
}
