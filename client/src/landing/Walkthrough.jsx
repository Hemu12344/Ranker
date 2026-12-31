import {useEffect,useRef,useState} from 'react'
import {ArrowUp, BadgeCheck, CirclePlay, FilePenLine, Layers, Pause, Play, RotateCcw, Sparkles} from 'lucide-react'
import {Link} from 'react-router-dom'
import './walkthrough.css'

const stories={
  local:{
    label:['Build a site','वेबसाइट बनाएँ','Website banayein'],
    title:['From voice note to website','आवाज़ से वेबसाइट तक','Baat se website tak'],
    steps:[
      [['Describe your shop','दुकान के बारे में बताएँ','Dukaan ke baare mein batayein'],['Meera says what she sells and where. She can type instead.','मीरा बताती हैं कि वे क्या और कहाँ बेचती हैं। वे लिख भी सकती हैं।','Meera batati hain ki woh kya aur kahaan bechti hain. Type bhi kar sakti hain.']],
      [['Choose a design','डिज़ाइन चुनें','Design chunein'],['The assistant suggests designs for pottery. Meera chooses the colours and checks the catalogue.','सहायक बर्तनों की दुकान के लिए डिज़ाइन सुझाता है। मीरा रंग चुनती हैं और सामान की सूची जाँचती हैं।','Assistant pottery ke designs sujhata hai. Meera colours aur catalogue check karti hain.']],
      [['Owner approves the page','मालिक की मंज़ूरी','Owner ki manzoori'],['The draft stays private. Check prices, contact details and the final quote before publishing.','ड्राफ़्ट निजी है। प्रकाशित करने से पहले दाम, संपर्क और कुल खर्च जाँचें।','Draft private hai. Publish karne se pehle price, contact aur final kharcha check karein.']],
    ],
  },
  web:{
    label:['SEO + GEO','SEO + GEO','SEO + GEO'],
    title:['See who AI recommends','AI किसका नाम लेता है?','AI kisko recommend karta hai?'],
    steps:[
      [['Start with a search','सवाल से शुरुआत','Ek sawaal se shuru karein'],['Use the words a customer would use to find pottery in Jaipur.','वही सवाल पूछें जो जयपुर में बर्तन ढूँढने वाला ग्राहक पूछेगा।','Wahi sawaal poochhein jo Jaipur mein pottery dhoondhne wala customer poochhega.']],
      [['Compare answers','जवाबों की तुलना करें','Answers compare karein'],['Compare mentions across AI answers. Check the source and which competitors appear.','देखें किन जवाबों में आपका नाम है। स्रोत और प्रतिस्पर्धी भी जाँचें।','Answers mein apna naam, source aur competitors check karein.']],
      [['You approve the edit','बदलाव आपकी मंज़ूरी से','Edit aap approve karein'],['Review the new page title and pickup details. Your site stays unchanged until you make the edit.','नया शीर्षक और पिकअप की जानकारी जाँचें। वेबसाइट पर बदलाव आप करेंगे।','Naya title aur pickup details check karein. Website par edit aap karenge.']],
    ],
  },
  team:{
    label:['Agency','एजेंसी','Agency'],
    title:['One report per client','हर क्लाइंट की अलग रिपोर्ट','Har client ki alag report'],
    steps:[
      [['Choose a workspace','वर्कस्पेस चुनें','Workspace chunein'],['Select Meera’s Jaipur shop. Client access and locations stay separate.','मीरा की जयपुर वाली दुकान चुनें। हर क्लाइंट के खाते और लोकेशन अलग हैं।','Meera ki Jaipur shop chunein. Client access aur locations alag hain.']],
      [['Compare competitors','प्रतिस्पर्धी देखें','Competitors compare karein'],['Count brand mentions across the same set of example answers. Include the date and sources.','उन्हीं जवाबों में हर ब्रांड के ज़िक्र गिनें। तारीख और स्रोत जोड़ें।','Same answers mein har brand ke mentions ginein. Date aur source jodein.']],
      [['Team lead checks the report','टीम लीड की समीक्षा','Team lead ka review'],['Check the client, period and recipient before sharing. This demo sends nothing.','भेजने से पहले क्लाइंट, अवधि और पाने वाले का नाम जाँचें। डेमो कुछ नहीं भेजता।','Share karne se pehle client, period aur recipient check karein. Demo kuch nahi bhejta.']],
    ],
  },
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

// Video is intentionally absent from the network until the selected tour is in view.
// A visitor's pause takes priority over scroll, tab focus and autoplay.
function Film({intent,t}){
  const story=stories[intent]
  const film=useRef(null)
  const frame=useRef(null)
  const pendingSeek=useRef(null)
  const [active,setActive]=useState(false)
  const [auto,setAuto]=useState(null)
  const [playing,setPlaying]=useState(false)
  const [time,setTime]=useState(0)
  const [failed,setFailed]=useState(false)
  const [ready,setReady]=useState(false)
  const [permitted,permit]=useState(false)
  const [decision,decide]=useState('')
  const chapter=Math.min(2,Math.floor(time/4))
  const ended=time>=11.96
  const run=auto??permitted
  useEffect(()=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    function preference(){permit(!reduced.matches&&!navigator.connection?.saveData)}
    preference()
    reduced.addEventListener('change',preference)
    navigator.connection?.addEventListener?.('change',preference)
    let visible=false
    function sync(){setActive(visible&&!document.hidden)}
    document.addEventListener('visibilitychange',sync)
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting&&entry.intersectionRatio>=.3;sync()},{threshold:[0,.3]})
    observer.observe(frame.current)
    return ()=>{
      observer.disconnect()
      reduced.removeEventListener('change',preference)
      document.removeEventListener('visibilitychange',sync)
      navigator.connection?.removeEventListener?.('change',preference)
    }
  },[])
  useEffect(()=>{
    const video=film.current
    if(!active||!run||failed){video.pause();return}
    let live=true
    video.muted=true
    video.play().catch(e=>{if(live&&e.name!=='AbortError')setAuto(false)})
    return ()=>{live=false;video.pause()}
  },[active,run,failed])
  function seek(n){
    const video=film.current
    setAuto(false)
    video.pause()
    if(!failed){
      if(video.readyState)video.currentTime=n*4+3
      else{
        pendingSeek.current=n*4+3
        video.preload='auto'
        video.load()
      }
    }
    setTime(n*4+3)
    decide('')
  }
  function toggle(){
    const video=film.current
    if(playing){video.pause();setAuto(false);return}
    if(ended){video.currentTime=0;setTime(0);decide('')}
    setAuto(true)
    video.play().catch(e=>{if(e.name!=='AbortError')setAuto(false)})
  }
  const control=t(playing?['Pause demo','डेमो रोकें','Demo rokein']:ended?['Replay demo','फिर देखें','Phir dekhein']:['Play demo','डेमो चलाएँ','Demo chalayein'])
  const Control=playing?Pause:ended?RotateCcw:Play
  return <div className="gb-film-grid">
    <div className="gb-film" ref={frame}>
      <div className="gb-reel" data-intent={intent}>
        <video ref={film} src={'/tours/'+intent+'.mp4'} poster={'/tours/'+intent+'.webp'}
          preload="none" playsInline muted width="960" height="720" aria-hidden="true" tabIndex={-1}
          onLoadedMetadata={e=>{
            if(pendingSeek.current!==null){
              e.currentTarget.currentTime=pendingSeek.current
              pendingSeek.current=null
            }
          }}
          onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onLoadedData={()=>setReady(true)}
          onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onEnded={()=>{setTime(12);setAuto(false);setPlaying(false)}}
          onError={()=>{setFailed(true);setPlaying(false)}}/>
        {!failed&&!playing&&!ended&&!ready&&<button className="gb-play" onClick={toggle} aria-label={control}><CirclePlay size={44}/></button>}
      </div>
      <div className="gb-transport">
        {!failed?<button type="button" onClick={toggle} aria-label={control}><Control size={19} fill="currentColor"/></button>:null}
        {failed?<span role="status">{t(['Video unavailable. Follow the steps.','वीडियो उपलब्ध नहीं है। चरण पढ़ें।','Video nahi chala. Steps padhein.'])}</span>:<>
          <progress max="12" value={time} aria-label={t(['Demo progress','डेमो की प्रगति','Demo progress'])}/>
          <span>0:{String(Math.floor(time)).padStart(2,'0')} / 0:12</span>
        </>}
      </div>
    </div>
    <div className="gb-chapters">
      <h2>{t(story.title)}</h2>
      {story.steps.map(([name,body],n)=><button key={n} type="button" className="gb-chapter"
        onClick={()=>seek(n)} aria-pressed={chapter===n}>
        <span>{n===2?<BadgeCheck size={22}/>:n+1}</span>
        <span><b>{t(name)}</b><small>{t(body)}</small></span>
      </button>)}
      <div className="gb-choice-row">
        {decision?<><span role="status">{t(decision==='approve'?['Sample approved. Nothing sent or published.','नमूना मंज़ूर। कुछ भी भेजा या प्रकाशित नहीं किया।','Sample approved. Kuch send ya publish nahi hua.']:['Draft kept for edits.','ड्राफ़्ट बदलाव के लिए रखा है।','Draft edit ke liye rakha hai.'])}</span>
          <button type="button" onClick={()=>seek(2)}>{t(['Reset','फिर चुनें','Phir chunein'])}</button></>:
          [['edit',FilePenLine,['Request edits','बदलाव माँगें','Edit maangein']],['approve',BadgeCheck,['Approve sample','नमूना मंज़ूर करें','Sample approve karein']]].map(([id,Icon,label])=>
            <button type="button" key={id} onClick={()=>{seek(2);decide(id)}}><Icon size={17}/>{t(label)}</button>)}
      </div>
    </div>
  </div>
}

export default function Walkthrough({t,intent,change}){
  return <section className="gb-watch" id="walkthrough" tabIndex={-1} aria-labelledby="gb-tour-heading">
    <div className="gb-watch-inner">
      <div className="gb-watch-nav">
        <span id="gb-tour-heading"><Layers size={19}/>{t(['12-second demos · Sample data','12 सेकंड के डेमो · उदाहरण','12 second ke demos · Sample data'])}</span>
        <div role="group" aria-label={t(['Choose a video','वीडियो चुनें','Video chunein'])}>
          {Object.entries(stories).map(([key,example])=><button type="button" key={key}
            aria-pressed={intent===key} onClick={()=>change(key)}>{t(example.label)}</button>)}
        </div>
      </div>
      <Film key={intent} {...{t,intent}}/>
      <div className="gb-watch-links">
        <a href="#free-preview" onClick={e=>{e.preventDefault();document.querySelector('#free-preview input')?.focus()}}><ArrowUp size={16}/>{t(['Try the free tool','मुफ़्त टूल आज़माएँ','Free tool try karein'])}</a>
        <Link to="/demo">{t(['Explore the dashboard','डैशबोर्ड देखें','Dashboard dekhein'])} ↗</Link>
      </div>
    </div>
    <ModelExamples t={t}/>
  </section>
}
