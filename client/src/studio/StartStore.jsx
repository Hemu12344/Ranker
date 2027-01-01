import ShareCard from './ShareCard'
import {useEffect,useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,Check,ChevronDown,Sparkles,Store,X} from 'lucide-react'
import {useAuth} from '../src/context/authState'
import {useSite} from '../siteState'
import {previewOnly} from '../src/services/api'
import StoreDesk from './StoreDesk'
import {canManage} from './workspace.mjs'
import StoreThemes from '../landing/StoreThemes'
import {photo} from '../landing/storeThemes.mjs'
import {entryLink} from '../simple/entryDraft.mjs'
import {publicLabel} from '../landing/freeTools.mjs'
import {validWork} from '../simple/firstWebsite.mjs'
import {prepareRegistration,profileFor,peekStoreRequest,clearStoreRequest,storeFields} from './shopEntry.mjs'
import {words} from './planner.mjs'
import {studioLink} from './entry.mjs'
import './startStore.css'

export default function StartStore(){
 const [params]=useSearchParams()
 const {user,loading}=useAuth()
 const {content}=useSite()
 const language=['hi','hinglish'].includes(params.get('lang'))?params.get('lang'):'en'
 const t=options=>words(language,options)
 const [trial,preview]=useState(false)
 const [brief,write]=useState(()=>params.get('brief')==='1'?peekStoreRequest():'')
 const [original]=useState(()=>storeFields(brief))
 const [feedback,explain]=useState(null)
 const [name,brand]=useState(original?.name||'')
 const [city,place]=useState(original?.city||'')
 const [offer,list]=useState(original?.offer||'')
 useEffect(()=>{clearStoreRequest()},[])
 function fill(){
  const draft=storeFields(brief)
  explain(!!draft)
  if(draft){if(draft.name)brand(draft.name);place(draft.city);list(draft.offer);flag(false)}
 }
 const [editing,open]=useState(false)
 const [selection,review]=useState(null)
 const [invalid,flag]=useState(false)
 const navigate=useNavigate()
 const home='/?lang='+language
 const info=selection&&{name:selection.name,city,offer:selection.items.map(row=>row.title.trim()).join(', '),language,category:selection.category,theme:selection.theme}
 const valid=info&&profileFor(info)
 function finish(){
  if(!valid||loading||previewOnly||content.pauseSignup&&!user)return
  if(user)return navigate('/dashboard/presence')
  const ref=prepareRegistration(info)
  if(ref)navigate(entryLink('/login?mode=register','local',language),{state:{shopRef:ref}})
 }
 function submit(e){
  e.preventDefault()
  if(!publicLabel(name)||!publicLabel(city)||!validWork(offer))return flag(true)
  flag(false);open(true)
 }
 if(!trial&&!brief&&!previewOnly&&canManage(user))return <StoreDesk {...{home,t,language}} task={params.get('task')} browse={()=>preview(true)}/>
 return <main className="gf-store-start">
  {editing&&<div hidden={!!selection} className="gb-public gf-gallery">
   <StoreThemes name={name.trim()} work={offer.trim()} {...{language,t}} back={()=>open(false)} close={()=>navigate(home)} onContinue={review}/>
  </div>}
  {!editing&&<div className="gf-canvas">
   <div className="gf-visual"><img src="/store-themes/clay.webp" alt=""/><span>Growbhaya</span></div>
   <div className="gf-inner">
    <Link to={home}><ArrowLeft size={17}/> {t(['Back','वापस','Wapas'])}</Link>
    <form onSubmit={submit} autoComplete="off">
     <small><Store size={17}/> {t(['Online store','ऑनलाइन दुकान','Online store'])} · 1 / 3</small>
     <h1>{t(['Let’s set up your store','अपनी दुकान शुरू करें','Apni dukaan shuru karein'])}</h1>
     <details className="gf-agent" open={!!brief&&!original||undefined}>
      <summary><Sparkles size={16}/>Growbhaya Agent</summary>
      <label>{t(['Store name | City | Products','दुकान | शहर | सामान','Naam | Shehar | Products'])}
       <textarea maxLength={320} value={brief} onChange={e=>{write(e.target.value);explain(null)}} placeholder="Mitti Studio | Jaipur | Mugs, bowls, vases"/></label>
      <button type="button" onClick={fill}>{t(['Fill in details','जानकारी भरें','Details bharein'])}<ArrowRight size={15}/></button>
      {feedback===false&&<small role="alert">{t(['Use three parts separated by |','तीन हिस्सों को | से अलग करें','Teen parts ko | se alag karein'])}</small>}
     </details>
     {(feedback||original)&&<small>{t(['Check the suggested details before continuing.','आगे बढ़ने से पहले विवरण जाँचें।','Aage badhne se pehle details check karein.'])}</small>}
     <label>{t(['Store name','दुकान का नाम','Dukaan ka naam'])}<input value={name} maxLength={60} placeholder="Mitti Studio" onChange={e=>brand(e.target.value)}/></label>
     <label>{t(['City or service area','शहर या इलाका','Shehar ya area'])}<input value={city} maxLength={60} placeholder="Jaipur" onChange={e=>place(e.target.value)}/></label>
     <label>{t(['What do you sell?','आप क्या बेचते हैं?','Kya bechte hain?'])}
      <textarea maxLength={180} rows={2} placeholder={t(['Handmade mugs, plates, vases','हाथ से बने मग, प्लेट, फूलदान','Handmade mugs, plates, vases'])} value={offer} onChange={e=>list(e.target.value)}/>
     </label>
     {invalid&&<span role="alert">{t(['Enter a name, a city and products, without private details or links.','नाम, शहर और सामान लिखें। लिंक या निजी जानकारी हटाएँ।','Naam, shehar aur products likhein. Links ya personal details hataayein.'])}</span>}
     <button className="gf-next">{t(['Choose a theme','थीम चुनें','Theme chunein'])}<ArrowRight size={18}/></button>
    </form>
   </div>
  </div>}
  {selection&&<div className="gf-final">
    <div className="gf-lastnav"><button onClick={()=>review(null)}><ArrowLeft size={17}/>{t(['Edit','बदलें','Badlein'])}</button>
     <Link to={home} aria-label={t(['Close','बंद करें','Band karein'])}><X size={19}/></Link></div>
    <small><Check size={17}/>{t(['Store draft','दुकान का ड्राफ़्ट','Dukaan ka draft'])} · 3 / 3</small>
    <h1>{t(['Review your store','अपनी दुकान जाँचें','Apni dukaan check karein'])}</h1>
    <div className="gf-summary">
     <img src={photo(selection.cover)} alt=""/>
     <div><strong>{info.name}</strong><span>{city} · {info.theme}</span><p>{info.offer}</p></div>
    </div>
    <ShareCard shop={selection} t={t}/>
    <p>{user?t(['Open your workspace to manage your existing business. This sample will not replace it.','खाते में जाकर अपना काम सँभालें। मौजूदा जानकारी नहीं बदलेगी।','Workspace mein apna business manage karein. Purani details nahi badlengi.']):
      t(['Continue with your name, city, product list and style preference. Set photos, prices and payments in your account. You review before publishing.',
       'नाम, शहर, प्रोडक्ट सूची और पसंदीदा शैली के साथ आगे बढ़ें। खाते में फ़ोटो, कीमतें और भुगतान सेट करें। जाँचकर ही प्रकाशित करें।',
       'Naam, shehar, product list aur style ke saath aage badhein. Photos, prices aur payments account mein set karein. Publish karne se pehle review karein.'])}</p>
    {!valid&&<span role="alert">{t(['Keep the product list within 180 characters and remove private details.','सूची 180 अक्षर तक रखें और निजी जानकारी हटाएँ।','List 180 characters tak rakhein aur private details hataayein.'])}</span>}
    {previewOnly||content.pauseSignup&&!user?<p>{t(['Registration is paused in this preview.','यहाँ रजिस्ट्रेशन बंद है।','Yahan registration paused hai.'])}</p>:
     <button className="gf-next" disabled={!valid||loading} onClick={finish}>
      {user?t(['Open workspace','खाता खोलें','Workspace kholein']):t(['Continue to registration','रजिस्ट्रेशन करें','Account banayein'])}<ArrowRight size={18}/></button>}
    <Link target="_blank" rel="noopener" to="/pricing">{t(['Growth adds order tracking, inventory and offers','Growth में ऑर्डर ट्रैकिंग, स्टॉक और ऑफ़र','Growth mein order tracking, stock aur offers'])} ↗</Link>
    <details className="gf-upsell">
     <summary>{t(['Optional · Add a website','वैकल्पिक · वेबसाइट जोड़ें','Optional · Website bhi banayein'])}<ChevronDown size={16}/></summary>
     <p>{t(['Tell your brand story, answer questions about delivery and create pages people can find on Google. Link those visitors directly to your products.',
      'ब्रांड की कहानी बताएँ, डिलीवरी के सवालों के जवाब दें और Google पर खोजे जा सकने वाले पेज बनाएँ। उनसे ग्राहक सीधे प्रोडक्ट पर आ सकते हैं।',
      'Brand ki kahani dikhayein, delivery ke sawaal samjhayein aur aise pages banayein jo Google par mil sakein. Wahan se visitors ko products tak laayein.'])}</p>
     <Link to={studioLink(language,true)} target="_blank" rel="noopener noreferrer">{t(['Explore in Studio','स्टूडियो में देखें','Studio mein dekhein'])} ↗</Link>
    </details>
  </div>}
 </main>
}
