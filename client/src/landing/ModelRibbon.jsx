import {useEffect,useRef,useState} from 'react'
import {BadgeCheck,Pause,Play,Sparkles} from 'lucide-react'

const tasks={
  local:[
    ['Read the brief','दुकान समझें','Brief samjhein'],
    ['Suggest a layout','डिज़ाइन सुझाएँ','Design sujhayein'],
    ['Draft product copy','विवरण लिखें','Product copy likhein'],
    ['Check sources','स्रोत देखें','Sources dekhein'],
    ['Check prices and approve','दाम जाँचें और मंज़ूरी दें','Price check aur approval'],
  ],
  web:[
    ['Draft buyer questions','सवाल तैयार करें','Sawaal banayein'],
    ['Compare answers','जवाबों की तुलना','Answers compare karein'],
    ['Suggest a page title','शीर्षक सुझाएँ','Title sujhayein'],
    ['Review citations','स्रोत जाँचें','Sources check karein'],
    ['Approve changes','बदलाव मंज़ूर करें','Badlaav approve karein'],
  ],
  team:[
    ['Group client questions','सवाल बाँटें','Sawaal group karein'],
    ['Compare locations','लोकेशन मिलाएँ','Locations compare karein'],
    ['Draft a client report','रिपोर्ट बनाएँ','Report banayein'],
    ['Check references','स्रोत जाँचें','Sources check karein'],
    ['Approve the report','रिपोर्ट मंज़ूर करें','Report approve karein'],
  ],
}
export default function ModelRibbon({intent,t}){
  const ref=useRef(null)
  const [paused,pause]=useState(null)
  const [index,step]=useState(0)
  const [reduced,set]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const still=paused??reduced
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>set(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  useEffect(()=>{
    if(still||!window.IntersectionObserver)return
    let timer
    const observer=new IntersectionObserver(([entry])=>{
      clearInterval(timer)
      if(entry.isIntersecting)timer=setInterval(()=>step(i=>(i+1)%5),3500)
    })
    observer.observe(ref.current)
    return ()=>{clearInterval(timer);observer.disconnect()}
  },[still])
  const Icon=index===4?BadgeCheck:Sparkles
  const Toggle=still?Play:Pause
  return <div className="gb-ribbon" ref={ref} data-manual={index===4}>
    <span>{t(['Demo','डेमो','Demo'])}</span>
    <strong key={index}><Icon size={16}/>{['Gemini','ChatGPT','Claude','Perplexity',t(['You','आप','Aap'])][index]}</strong>
    <span key={'task'+index}>{t(tasks[intent][index])}</span>
    <button type="button" aria-label={t(still?['Play example roles','उदाहरण चलाएँ','Example chalayein']:
      ['Pause example roles','उदाहरण रोकें','Example rokein'])} onClick={()=>pause(!still)}><Toggle size={14} fill="currentColor"/></button>
  </div>
}
