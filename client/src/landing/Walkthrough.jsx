import {useLayoutEffect, useRef, useState} from 'react'
import {ArrowUp, BadgeCheck, FilePenLine, Layers, Sparkles} from 'lucide-react'
import {Link} from 'react-router-dom'
import {ReviewLink} from './ReviewHeading'
import {ProductStories} from './ProductStories'
import './walkthrough.css'

const labels={
  local:['Build a site','वेबसाइट बनाएँ','Website banayein'],
  web:['SEO + GEO','SEO + GEO','SEO + GEO'],
  team:['Agency','एजेंसी','Agency'],
}
const review={
  local:['The owner checks prices and the final quote before publishing.','प्रकाशन से पहले मालिक दाम और कुल खर्च जाँचते हैं।','Publish se pehle owner price aur final kharcha check karte hain.'],
  web:['The owner checks facts before a page changes.','बदलाव से पहले मालिक जानकारी जाँचते हैं।','Page badalne se pehle owner details check karte hain.'],
  team:['The team lead checks the client and recipient before sharing.','रिपोर्ट भेजने से पहले टीम लीड क्लाइंट और पाने वाले का नाम जाँचते हैं।','Report share karne se pehle team lead client aur recipient check karte hain.'],
}

const models=[
  ['ChatGPT','#139476',['Draft a customer question about local availability.','स्थानीय उपलब्धता पर ग्राहक का सवाल बनाएँ।','Local availability par customer ka sawaal banayein.']],
  ['Gemini','#4385f4',['Try the same question in Hindi and check the place names.','वही सवाल हिंदी में पूछें और जगहों के नाम जाँचें।','Wahi sawaal Hindi mein poochhein aur jagah ke naam check karein.']],
  ['Claude','#d86d52',['Check the draft for unsupported claims before approval.','मंज़ूरी से पहले ड्राफ़्ट में बिना प्रमाण के दावे जाँचें।','Approval se pehle draft mein bina proof ke claims check karein.']],
  ['Perplexity','#008d91',['Open the cited sources and verify the business details.','दिए गए स्रोत खोलकर व्यवसाय की जानकारी जाँचें।','Sources kholkar business details verify karein.']],
  ['Google AI Overviews','#895ad6',['Check the links in the AI summary when Google shows one.','Google का AI सारांश दिखे तो उसके लिंक जाँचें।','Google ka AI summary dikhe toh uske links check karein.']],
]
function ModelExamples({t}){
  const [index,set]=useState(0)
  return <div className="gb-models">
    <div role="group" aria-label={t(['Example tools','उदाहरण टूल','Example tools'])}>
      {models.map(([name,color],i)=><button type="button" key={name} aria-pressed={index===i}
        onClick={()=>set(i)}><Sparkles size={17} color={color}/>{name}</button>)}
    </div>
    <p aria-live="polite"><b>{t(['Example','उदाहरण','Example'])} · {models[index][0]}</b> {t(models[index][2])}</p>
    <small>{t(['Illustrations only. No live model requests or scans.','ये उदाहरण हैं। कोई लाइव AI अनुरोध या स्कैन नहीं होता।','Sirf example hai. Koi live AI call ya scan nahi hota.'])}</small>
  </div>
}

function Review({intent,t}){
  const [decision,decide]=useState('')
  return <div className="gb-review">
    <div><BadgeCheck size={20}/>{t(review[intent])}</div>
      <div className="gb-choice-row">
        {decision?<><span role="status">{t(decision==='approve'?['Sample approved. Nothing sent or published.','नमूना मंज़ूर। कुछ भी भेजा या प्रकाशित नहीं किया।','Sample approved. Kuch send ya publish nahi hua.']:['Draft kept for edits.','ड्राफ़्ट बदलाव के लिए रखा है।','Draft edit ke liye rakha hai.'])}</span>
          <button type="button" onClick={()=>decide('')}>{t(['Reset','फिर चुनें','Phir chunein'])}</button></>:
          [['edit',FilePenLine,['Request edits','बदलाव माँगें','Edit maangein']],['approve',BadgeCheck,['Approve sample','नमूना मंज़ूर करें','Sample approve karein']]].map(([id,Icon,label])=>
            <button type="button" key={id} onClick={()=>decide(id)}><Icon size={17}/>{t(label)}</button>)}
      </div>
  </div>
}

export default function Walkthrough({t,intent,change,language,review:interactive}){
  // Changing audiences also swaps the hero above this section. Keep the
  // selected tour in view only for changes made from its own navigation.
  const section=useRef(null)
  const selectedHere=useRef(false)
  useLayoutEffect(()=>{
    if(!selectedHere.current)return
    selectedHere.current=false
    section.current.scrollIntoView({block:'start',behavior:'instant'})
  },[intent])
  function select(key){
    if(key===intent)return
    selectedHere.current=true
    change(key)
  }
  return <section ref={section} className="gb-watch" id="walkthrough" tabIndex={-1} aria-labelledby="gb-tour-heading">
    <div className="gb-watch-inner">
      <div className="gb-watch-nav">
        <span id="gb-tour-heading"><Layers size={19}/>{t(['4 demos · Sample data','4 डेमो · उदाहरण','4 demos · Sample data'])}</span>
        <div role="group" aria-label={t(['Choose a video','वीडियो चुनें','Video chunein'])}>
          {Object.entries(labels).map(([key,example])=><button type="button" key={key}
            aria-pressed={intent===key} onClick={()=>select(key)}>{t(example)}</button>)}
        </div>
      </div>
      <ProductStories key={intent} start={intent} language={language}>
        {interactive?<div className="gb-review">
          <div><BadgeCheck size={20}/>{t(review[intent])}</div>
          <ReviewLink t={t}/>
        </div>:<Review t={t} intent={intent}/>}
      </ProductStories>
      <div className="gb-watch-links">
        <a href="#free-preview" onClick={e=>{e.preventDefault();document.querySelector('#free-preview input')?.focus()}}><ArrowUp size={16}/>{t(['Try the free tool','मुफ़्त टूल आज़माएँ','Free tool try karein'])}</a>
        <Link to="/demo">{t(['Explore the dashboard','डैशबोर्ड देखें','Dashboard dekhein'])} ↗</Link>
      </div>
    </div>
    <ModelExamples t={t}/>
  </section>
}
