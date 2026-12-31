import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight, ArrowUpRight, Building2, Check, ChevronLeft, ChevronRight, Globe2, Languages,
  LockKeyhole, MessageCircle, Search, Sparkles, Store, UsersRound} from 'lucide-react'
import {looks} from '../../simple/styles.mjs'
import BusinessPreview from './BusinessPreview'
import {entryLink} from '../../simple/entryDraft.mjs'
import {previewOnly} from '../services/api'
import './adaptiveHome.css'

const potteryStyles=looks('other')

function SampleDesign({translate}) {
  const [current,choose]=useState(potteryStyles[0])
  return <div className="gb-swatch-demo">
    <div data-palette={current.theme} data-design={current.design}>
      <svg viewBox="0 0 100 84" fill="currentColor" aria-hidden="true">
        <path d="M34 6h29v8C49 29 89 30 82 58Q80 69 69 79H27Q4 57 22 38C31 29 44 27 34 14Z"/>
        <path d="M20 47l12-8 15 9 15-9 16 8M21 56h57M39 14h20" fill="none" stroke="#fff" strokeWidth="3"/>
      </svg>
      <div>Meera Ceramics<small>{translate(['Handmade in Jaipur','जयपुर की हस्तकला','Jaipur ki kala'])}</small></div>
    </div>
    <div className="gb-design-options" role="group" aria-label="Sample design">
      {potteryStyles.map(style=><button key={style.theme} data-palette={style.theme}
        aria-pressed={style.theme===current.theme} onClick={()=>choose(style)}>
        <i/>{style.theme}
      </button>)}
    </div>
  </div>
}

// The illustrations use example metrics only. No scan, external logo, tracker
// or analytics request is needed to try these views.
function SampleWorkspace({intent,translate}) {
  if(intent==='local') return <img src="/growth/merchant.webp" fetchPriority="high" width="1100" height="733" alt=""/>
  if(intent==='web')return <div className="gb-world">
    <div><Search size={17}/><strong>{translate(['Pottery in Jaipur','जयपुर में मिट्टी के बर्तन','Jaipur mein pottery'])}</strong></div>
    <svg viewBox="0 0 370 108" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,92H370 M0,57H370 M0,22H370" stroke="#ffffff48" strokeDasharray="5 6"/>
      <path d="M0,95 Q26,91 52,68 T108,66 T166,51 T218,44 T284,38 T351,15" fill="none" stroke="#91f1d2" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="351" cy="15" r="7" stroke="#fafaff" strokeWidth="3" fill="#1bad92"/>
    </svg>
    <strong>12 / 20 <small>{translate(['AI answers mention Meera','AI जवाबों में मीरा का ज़िक्र','AI answers mein Meera ka zikr'])}</small></strong>
  </div>
  return <div className="gb-portfolio">
    {[[Store,'Meera Ceramics','Jaipur'],[Building2,'Asha Studio','Agra'],[UsersRound,'Pune Tutors','Pune']].map(([Mark,brand,city])=>
      <div key={brand}><Mark size={20}/><strong>{brand}</strong><small>{city}</small></div>)}
  </div>
}

const examples={
  local:{
    icon:Store, label:['My shop','मेरी दुकान','Meri dukaan'],
    heading:['Take your shop','अपनी दुकान को','Apni dukaan ko'],
    accent:['online.','ऑनलाइन लाएँ।','online laayein.'],
    intro:['Tell us what you sell in English, हिन्दी or Hinglish. Pick a design, approve your website and start taking enquiries.',
      'बताएँ आप क्या बेचते हैं। वेबसाइट चुनें, जाँचें और ग्राहकों से पूछताछ पाएँ।',
      'Bas batayein aap kya bechte hain. Website chunein, check karein aur customer enquiries lein.'],
    action:['Start my shop','दुकान शुरू करें','Dukaan shuru karein'],
    steps:[
      [MessageCircle,['Your words','आपके शब्द','Aapki baat'],['“I sell handmade pottery in Jaipur.”','“मैं जयपुर में हाथ से बने बर्तन बेचती हूँ।”','“Main Jaipur mein handmade pottery bechti hoon.”']],
      [Sparkles,['A private website draft','वेबसाइट का निजी ड्राफ़्ट','Website ka private draft'],null],
      [LockKeyhole,['You approve the page','आपकी मंज़ूरी','Aapki manzoori'],['Review the catalogue and prices. Publish only when you’re ready.','सामान और दाम जाँचें। तैयार होने पर ही पेज प्रकाशित करें।','Samaan aur daam check karein. Aapki haan ke baad hi publish hoga.']],
    ],
  },
  web:{
    icon:Globe2,label:['My website','मेरी वेबसाइट','Meri website'],
    heading:['Get found on','ग्राहक आपको खोजें','Customers aapko dhoondein'],
    accent:['Google and AI.','Google और AI पर।','Google aur AI par.'],
    intro:['Keep your website. See which searches mention you, compare competitors and follow up on enquiries.',
      'अपनी वेबसाइट रखें। खोज में अपनी जगह देखें, प्रतिस्पर्धियों से तुलना करें और ग्राहकों से संपर्क करें।',
      'Website wahi rakhein. Search mein apni jagah dekhein, competitors se compare karein aur enquiries par follow-up karein.'],
    action:['Start with my site','वेबसाइट जोड़ें','Website jodein'],
    steps:[
      [Globe2,['Your website','आपकी वेबसाइट','Aapki website'],['meera.example · Handmade pottery, Jaipur','meera.example · जयपुर के हाथ से बने बर्तन','meera.example · Jaipur ki handmade pottery']],
      [Search,['A customer asks','ग्राहक का सवाल','Customer ka sawaal'],['“Where can I buy blue pottery in Jaipur?”','“जयपुर में ब्लू पॉटरी कहाँ मिलेगी?”','“Jaipur mein blue pottery kahaan milegi?”']],
      [Sparkles,['A change to review','सुझाव जाँचें','Suggestion check karein'],['Add Jaipur to the collection title. Recheck visibility and enquiries after the change.','संग्रह के शीर्षक में जयपुर जोड़ें। फिर खोज और पूछताछ दोबारा जाँचें।','Collection ke title mein Jaipur jodein. Phir visibility aur enquiries check karein.']],
    ],
  },
  team:{
    icon:Building2,label:['My clients','मेरे क्लाइंट','Mere clients'],
    heading:['One team,','कई व्यवसाय,','Kai businesses,'],
    accent:['many businesses.','एक टीम।','ek team.'],
    intro:['Switch between client workspaces, give teammates the right access and share reports for each business.',
      'हर क्लाइंट के लिए अलग जगह रखें। टीम को ज़रूरी अनुमति दें और हर व्यवसाय की रिपोर्ट बाँटें।',
      'Client workspaces switch karein, team ko sahi access dein aur har business ki report share karein.'],
    action:['Set up my team','टीम बनाएँ','Team banayein'],
    steps:[
      [Building2,['Your first client','पहला क्लाइंट','Pehla client'],['Meera Ceramics · Jaipur showroom','मीरा सेरामिक्स · जयपुर शोरूम','Meera Ceramics · Jaipur showroom']],
      [UsersRound,['Team access','टीम की अनुमति','Team access'],['Choose who can manage the account and who can only view reports.','चुनें कौन काम संभाल सकता है और कौन सिर्फ़ रिपोर्ट देख सकता है।','Chunein kaun manage karega aur kaun sirf reports dekhega.']],
      [Check,['Review before sharing','भेजने से पहले जाँचें','Share se pehle check karein'],['Check the client and the reporting period before you share results.','रिपोर्ट साझा करने से पहले क्लाइंट और समयावधि जाँचें।','Report share karne se pehle client aur dates check karein.']],
    ],
  },
}

export default function AdaptiveHome({content,cta,customTitle,customDescription}) {
  const [intent,select]=useState('local')
  const [step,show]=useState(0)
  const [language,setLanguage]=useState(()=>/^hi\b/i.test(navigator.language)?'hi':'en')
  const translate=lines=>lines[['en','hi','hinglish'].indexOf(language)]
  const example=examples[intent]
  const [Icon,label,copy]=example.steps[step]
  const to=previewOnly?'/demo':cta.trial?entryLink(cta.link,intent,language):cta.link
  const defaultLabel=content.cta&&content.cta!=='Start free trial'?content.cta:translate(example.action)
  return <>
    <div className="gb-start" lang={language==='hi'?'hi':'en'}>
      <div className="gb-entry-tools">
        <div role="group" aria-label="Choose a starting point">
          {Object.entries(examples).map(([key,{icon:Symbol,label}])=>
            <button type="button" aria-pressed={intent===key} key={key} onClick={()=>{select(key);show(0)}}>
              <Symbol size={17}/>{translate(label)}
            </button>)}
        </div>
        <label><Languages size={17}/><select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)}>
          <option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
        </select></label>
      </div>
      <div className="gb-opening">
        <div className="gb-copy">
          <h1 className={customTitle?'gb-custom':''}>{customTitle?content.headline:
            <>{translate(example.heading)}<em>{translate(example.accent)}</em></>}</h1>
          <p>{customDescription?content.description:translate(example.intro)}</p>
          <div className="gb-buttons">
            <Link className="gb-primary" to={to}>{previewOnly?'Explore demo':cta.trial?defaultLabel:cta.label}<ArrowRight size={19}/></Link>
            {previewOnly?<Link className="gb-example-link" to="/solutions">Solutions <ArrowUpRight size={17}/></Link>:
              <Link className="gb-example-link" to="/demo">{translate(['See a demo','डेमो देखें','Demo dekhein'])}<ArrowUpRight size={17}/></Link>}
          </div>
          {cta.trial&&!previewOnly&&<div className="gb-trial"><Check size={15}/>{translate(['30 days free','30 दिन मुफ़्त','30 din free'])}<Check size={15}/>{translate(['No card required','कार्ड नहीं चाहिए','Card nahi chahiye'])}</div>}
        </div>
        <div className="gb-scene" data-intent={intent} aria-label="Sample business walkthrough" role="group">
          <span>{translate(['Example','उदाहरण','Example'])} · Meera Ceramics</span>
          <SampleWorkspace intent={intent} translate={translate}/>
          <article>
            <div aria-live="polite" key={intent+step}>
              <b><Icon size={18}/>{translate(label)}</b>
              {step===1&&intent==='local'?<SampleDesign translate={translate}/>:<p>{translate(copy)}</p>}
            </div>
            <footer>
              <span>{step+1} / 3</span>
              <button aria-label={translate(['Previous example step','पिछला चरण','Pichhla step'])} disabled={!step}
                onClick={()=>show(step-1)}><ChevronLeft size={18}/></button>
              <button onClick={()=>show((step+1)%3)}>{translate(step===2?['Replay','फिर देखें','Phir dekhein']:['Next','आगे','Aage'])}<ChevronRight size={17}/></button>
            </footer>
          </article>
        </div>
      </div>
    </div>
    <div className="gb-sample">
      <p><Sparkles size={16}/>Interactive demo · Sample data</p>
      <h2>Explore a day at Meera Ceramics</h2>
      <BusinessPreview key={intent} initial={intent==='web'?'AI visibility':intent==='team'?'Leads':'Overview'}/>
    </div>
  </>
}
